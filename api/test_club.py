"""Run with python -m pytest. Database tests require a disposable CLUB_TEST_DATABASE_URL."""

import json
import os
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import club
import main
from models import ClubDaily, ClubVisit, Event


def sample(**changes):
    return {
        "visit": str(uuid4()), "sequence": 1, "device": "desktop",
        "visible_ms": 130_000, "active_ms": 61_000, "walk_cm": 400,
        "zones": {"floor": 60_000, "podium": 1000}, "actions": {"hands": 4, "stand": 1},
        "eggs": ["podium"], "moves": {"floor>podium": 2},
        "cells": [[404, 60_000, 3], [500, 1000, 1]], **changes,
    }


@pytest.mark.parametrize("changes", [
    {"after_stand_ms": 1, "actions": {"enter": 1}}, {"after_stand_ms": -1},
    {"after_stand_ms": 61_001}, {"after_stand_ms": True}, {"after_stand_ms": 0.1},
    {"visit": "tracking-id"}, {"user": "name"}, {"sequence": True},
    {"walk_cm": -1}, {"zones": {"floor": -1}}, {"visible_ms": 21},
    {"actions": {"unknown": 1}}, {"actions": {"lift": -1}}, {"eggs": ["mix", "mix"]},
    {"moves": {"floor>arbitrary": 1}}, {"cells": [[1420, 1, 1]]},
    {"cells": [[4, 60000, 1], [4, 1000, 1]]}, {"cells": [[3, 78000, 0]]},
    {"cells": [[4000, 32000, 1], [2000, 32000, 2]]}, {"cells": [[1.1, 1, 1]]},
])
def test_bad_visit(changes):
    with pytest.raises(ValidationError):
        club.Snapshot.model_validate_json(json.dumps(sample(**changes)))


def test_rollup_adds_reach_once_per_visit():
    first = club.empty()
    club.include(first, sample())
    total = club.empty()
    club.combine(total, json.loads(json.dumps(first)))
    club.include(total, sample(eggs=[]))
    assert total["cells"]["404"] == [120_000, 6, 2]
    assert total["actions"]["hands"] == [8, 2]
    assert total["moves"]["floor>podium"] == [4, 2]
    assert total["eggs"]["podium"] == [1]
    assert total["finders"] == 1
    assert total["durations"] == [0, 0, 0, 2, 0, 0, 0]
    assert first["cells"]["404"] == [60_000, 3, 1]


@pytest.mark.parametrize("actions", [
    {"temple": 1, "give_temple": 1, "mix_temple": 1, "moon_palace": 2},
    {"xt5": 2, "mju": 1, "a7": 1, "gr3": 3, "fe": 1, "rebuild": 2},
    {"todo": 2, "plugs": 1, "hood": 3, "install": 1, "cabin": 2, "start_rx7": 1},
])
def test_scene_actions_are_counted_separately(actions):
    visit = club.Snapshot.model_validate_json(json.dumps(sample(actions=actions)))
    total = club.empty()
    club.include(total, visit.model_dump())
    assert total["actions"] == {key: [count, 1] for key, count in actions.items()}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-token")
    return TestClient(main.app, headers={"origin": "https://braelyn.ai", "user-agent": "Mozilla/5.0"})


POST = "/api/club/visit"
ADMIN = "/api/admin/club"
AUTH = {"authorization": "Bearer test-token"}


def test_public_api_limits(client, monkeypatch):
    received = []
    monkeypatch.setattr(club, "save", received.append)
    data = json.dumps(sample())
    assert client.post(POST, content=data, headers={"content-type": "text/plain"}).status_code == 204
    assert client.post(POST, content=data, headers={"origin": "https://example.com"}).status_code == 403
    for headers in ({"sec-gpc": "1"}, {"dnt": "1"}, {"user-agent": "somebot"}):
        assert client.post(POST, json=sample(), headers=headers).status_code == 204
    assert len(received) == 1
    assert client.post(POST, content="x" * 50_000).status_code == 413
    assert client.post(POST, content="oops").status_code == 422
    assert client.get(ADMIN).status_code == 401
    assert client.get(ADMIN, headers={"authorization": "Bearer incorrect"}).status_code == 401
    assert client.get(ADMIN + "?days=-5", headers=AUTH).status_code == 422
    assert client.get(ADMIN + "?device=other", headers=AUTH).status_code == 422
    monkeypatch.delenv("ADMIN_TOKEN")
    assert client.get(ADMIN, headers=AUTH).status_code == 503


@pytest.fixture
def sessions(monkeypatch):
    url = os.getenv("CLUB_TEST_DATABASE_URL")
    if not url:
        pytest.skip("Set CLUB_TEST_DATABASE_URL to use a migrated scratch PostgreSQL database")
    engine = create_engine(url)
    with engine.connect() as conn:
        tx = conn.begin()
        try:
            # Isolate test records in temp tables, including on a reused test DB.
            for table in (ClubVisit, ClubDaily, Event):
                name = table.__tablename__
                conn.exec_driver_sql(f"CREATE TEMP TABLE {name} (LIKE public.{name} INCLUDING ALL) ON COMMIT DROP")
            session = sessionmaker(bind=conn, join_transaction_mode="create_savepoint")
            monkeypatch.setattr(club, "SessionLocal", session)
            monkeypatch.setattr(main, "SessionLocal", session)
            yield session
        finally:
            tx.rollback()
    engine.dispose()


def test_reports_survive_late_packets_and_compaction(sessions, client):
    def get(query=""):
        r = client.get(ADMIN + query, headers=AUTH)
        assert r.status_code == 200 and "no-store" in r.headers["cache-control"]
        assert "snapshot" not in r.text and "sequence" not in r.text
        return r.json()

    assert get()["visits"] == 0
    p = sample()
    for seq in [1, 3, 2, 2]:
        body = {**p, "sequence": seq, "actions": {"hands": seq}}
        assert client.post(POST, json=body).status_code == 204
    old = club.utc_today() - timedelta(days=8)
    with sessions.begin() as db:
        db.query(ClubVisit).update({"day": old})
    client.post(POST, json=sample(device="touch"))
    before = get()
    assert before["visits"] == 2 and before["actions"]["hands"] == [7, 2]
    assert before["daily"][str(old)] == [1, 61000]
    assert get("?days=7")["visits"] == 1
    assert get("?days=0&device=desktop")["visits"] == 1
    assert get("?device=touch")["actions"]["hands"] == [4, 1]
    club.compact()
    club.compact()
    assert get() == before
    assert get("?days=7&device=desktop")["visits"] == 0
    with sessions() as db:
        assert db.query(ClubVisit).count() == db.query(ClubDaily).count() == 1


def test_explorer_times_follow_the_latest_visit_and_survive_compaction(sessions, client):
    def get(query=""):
        r = client.get(ADMIN + query, headers=AUTH)
        assert r.status_code == 200 and "explorer_seconds" not in r.text
        return r.json()

    assert get()["explorer_median_ms"] is None
    first = sample(actions={"stand": 2, "sit": 1}, after_stand_ms=0)
    # The same page can sit, stand again and resend a late snapshot.
    second = {**first, "sequence": 2, "after_stand_ms": 41_000,
              "zones": {"entry": 4000, "desk": 9000, "visuals": 8000, "backrooms": 5000, "stairs": 35_000}}
    for visit in [first, second, first, sample(actions={"enter": 1})]:
        assert client.post(POST, json=visit).status_code == 204
    old = club.utc_today() - timedelta(days=4)
    with sessions.begin() as db:
        db.query(ClubVisit).update({"day": old})
    # One old client has no first-stand timer. Zero on a new client is meaningful.
    for ms, timing in [(20_000, {}), (121_000, {"after_stand_ms": 0}), (180_000, {"after_stand_ms": 160_000})]:
        p = sample(device="touch", visible_ms=ms, active_ms=ms, zones={"gallery": ms}, cells=[], **timing)
        assert client.post(POST, json=p).status_code == 204
    before = get()
    assert before["visits"] == 5 and before["explorers"] == 4
    assert before["explorer_durations"] == [0, 1, 0, 2, 1, 0, 0]
    assert before["explorer_active_ms"] == 382_000
    assert before["explorer_visible_ms"] == 451_000
    assert before["explorer_away_ms"] == 356_000
    assert before["explorer_median_ms"] == 91_000
    assert before["after_stand_visits"] == 3 and before["after_stand_ms"] == 201_000
    club.compact()
    assert get() == before
    mobile = get("?device=touch")
    assert mobile["explorer_median_ms"] == 121_000 and mobile["after_stand_visits"] == 2
    assert get("?days=1")["explorer_active_ms"] == 321_000
    assert get("?device=desktop")["explorer_median_ms"] == 61_000
    assert get("?days=1&device=desktop")["explorer_median_ms"] is None


def test_preexisting_daily_counts_do_not_lower_explorer_averages(sessions, client):
    old = club.empty()
    club.include(old, sample())
    old = {k: v for k, v in old.items() if not k.startswith(("explorer_", "after_stand_"))}
    with sessions.begin() as db:
        db.add(ClubDaily(day=club.utc_today() - timedelta(days=7), device="desktop", totals=old))
    assert client.post(POST, json=sample()).status_code == 204
    data = client.get(ADMIN, headers=AUTH).json()
    assert data["explorers"] == 2 and sum(data["explorer_durations"]) == 1
    assert data["explorer_active_ms"] == data["explorer_median_ms"] == 61_000
    assert data["after_stand_visits"] == data["after_stand_ms"] == 0


def test_legacy_overview_counts_one_cumulative_leave_per_page(sessions, client):
    with sessions.begin() as db:
        db.add(Event(event_type="pageview", path="/dev/", id=1))
        for i, (view, seconds) in enumerate([("view:a", 5), ("view:a", 45), ("view:a", 22),
                                             (None, 10), (None, 20)], start=2):
            db.add(Event(id=i, event_type="page_leave", event_data=view, path="/dev/", duration_s=seconds))
    r = client.get("/api/admin/traffic", headers=AUTH)
    assert r.status_code == 200 and r.json()["totals"]["avg_seconds"] == 25
    assert r.json()["pages"][0]["avg_seconds"] == 25
