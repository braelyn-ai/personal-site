"""Anonymous club visits. Only counters, durations, distances and half-metre bins cross the wire."""

from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Literal, Optional, Tuple

from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, StrictInt, UUID4, ValidationError, model_validator
from sqlalchemy import delete, select, union_all
from sqlalchemy.dialects.postgresql import insert

from database import SessionLocal
from models import ClubDaily, ClubVisit
import ua


ZONES = set("""
    entry desk gallery stairs floor podium booth washroom passage lounge hi_fi
    garage workshop bikes supermotos kitchen landing cabin visuals backrooms
""".split())
ACTIONS = set("""
    enter social stand sit stairs podium hands dance dance_podium booth poster
    terminal notebook article github bagel ipod r1 rx7 powder scope button emergency
    lift lights cabin rebuild bedroom fridge ellie mt10 duke exc500 fe501 blue orange
    todo plugs hood install start_rx7
    vinyl moon_palace cold_earth local_record temple give_temple mix_temple photo_driver photo_hood
    xt5 mju a7 gr3 fe
""".split())
EGGS = set("""
    r1 rx7 backrooms octocat bagel notepad ipod powder terminal zork zork_completed rmrf
    cabin ellie podium mix cheese collection contact_sheet
""".split())
# Layout v1. The club (including the passage) is 43 × 31 bins. The loft
# and ground floor each use a second coordinate system, 38 × 37 bins.
GRIDS = ((0, 43 * 31), (2000, 38 * 37), (4000, 38 * 37))
DURATION_CUTS = (10, 30, 60, 180, 600, 1800)
POST_LIMIT = 48 * 1024
router = APIRouter()


class Snapshot(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    visit: UUID4
    device: Literal["desktop", "touch"]
    sequence: int = Field(ge=1, le=100_000)
    visible_ms: int = Field(ge=0, le=86_400_000)
    active_ms: int = Field(ge=0)
    # Older clients have total time but no first-stand reading.
    after_stand_ms: Optional[StrictInt] = Field(default=None, ge=0)
    walk_cm: int = Field(ge=0)
    zones: Dict[str, StrictInt]
    actions: Dict[str, StrictInt]
    eggs: List[str]
    moves: Dict[str, StrictInt]
    cells: List[Tuple[StrictInt, StrictInt, StrictInt]] = Field(max_length=2400)

    @model_validator(mode="after")
    def bounds(self):
        if self.active_ms > self.visible_ms or self.walk_cm > self.active_ms * .5 + 300:
            raise ValueError("Invalid elapsed time or distance")
        if self.after_stand_ms is not None and ("stand" not in self.actions or self.after_stand_ms > self.active_ms):
            raise ValueError("Invalid active time after standing")
        if not self.zones.keys() <= ZONES or not self.actions.keys() <= ACTIONS:
            raise ValueError("Unknown zone or action")
        if len(set(self.eggs)) != len(self.eggs) or not set(self.eggs) <= EGGS:
            raise ValueError("Invalid discoveries")
        for key in self.moves:
            a, _, b = key.partition(">")
            if a == b or a not in ZONES or b not in ZONES:
                raise ValueError("Invalid route")
        if any(not 1 <= count <= 100_000 for d in (self.actions, self.moves) for count in d.values()):
            raise ValueError("Invalid count")
        if any(t < 0 for t in self.zones.values()) or abs(sum(self.zones.values()) - self.active_ms) > len(ZONES):
            raise ValueError("Invalid dwell time")
        seen = set()
        spent = 0
        for cell, ms, entries in self.cells:
            if cell in seen or not any(base <= cell < base + size for base, size in GRIDS):
                raise ValueError("Invalid cell")
            if ms < 0 or entries < 1 or entries > 100_000:
                raise ValueError("Invalid cell totals")
            spent += ms
            seen.add(cell)
        if spent > self.active_ms + len(seen):
            raise ValueError("Map time exceeds active time")
        return self


def utc_today():
    return datetime.now(timezone.utc).date()


def save(snapshot: Snapshot):
    # A slow update can arrive after a pagehide beacon. The highest sequence
    # replaces the whole visit atomically, making repeats and retries harmless.
    payload = snapshot.model_dump(mode="json", exclude={"visit", "device", "sequence"})
    stmt = insert(ClubVisit).values(
        visit=snapshot.visit, device=snapshot.device, day=utc_today(),
        sequence=snapshot.sequence, snapshot=payload,
    )
    stmt = stmt.on_conflict_do_update(
        index_elements=[ClubVisit.visit],
        set_={"sequence": stmt.excluded.sequence, "snapshot": stmt.excluded.snapshot},
        where=(ClubVisit.sequence < stmt.excluded.sequence) & (ClubVisit.device == stmt.excluded.device),
    )
    with SessionLocal.begin() as db:
        db.execute(stmt)


# A short, bounded burst budget per network source. Keys never enter the database.
_minute = -1
_receipts = Counter()


def check_rate(request):
    global _minute
    import time
    minute = int(time.monotonic() // 60)
    if minute != _minute:
        _minute = minute
        _receipts.clear()
    source = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    key = hash(source or (request.client.host if request.client else ""))
    if (len(_receipts) >= 8192 and key not in _receipts) or _receipts[key] >= 180:
        raise HTTPException(429, "Slow down")
    _receipts[key] += 1


@router.post("/api/club/visit", status_code=204)
async def record_visit(request: Request):
    headers = request.headers
    if headers.get("sec-gpc") == "1" or headers.get("dnt") == "1" or ua.parse(headers.get("user-agent"))["is_bot"]:
        return Response(status_code=204)
    if headers.get("origin") not in {"https://braelyn.ai", "https://www.braelyn.ai", "http://localhost:5173"}:
        raise HTTPException(403, "Unknown origin")
    check_rate(request)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > POST_LIMIT:
            raise HTTPException(413, "Report too large")
        body.extend(chunk)
    try:
        snapshot = Snapshot.model_validate_json(body)
    except ValidationError:
        raise HTTPException(422, "Invalid visit") from None
    await run_in_threadpool(save, snapshot)
    return Response(status_code=204)


def empty():
    return {
        "visits": 0, "visible_ms": 0, "active_ms": 0, "walk_cm": 0,
        "interactions": 0, "interacted": 0, "explorers": 0, "finders": 0,
        "durations": [0] * (len(DURATION_CUTS) + 1),
        "explorer_active_ms": 0, "explorer_visible_ms": 0, "explorer_away_ms": 0,
        "explorer_seconds": {}, "explorer_durations": [0] * (len(DURATION_CUTS) + 1),
        "after_stand_ms": 0, "after_stand_visits": 0,
        "zones": {}, "actions": {}, "moves": {}, "eggs": {}, "cells": {},
    }


def add_count(bucket, key, *values):
    totals = bucket.setdefault(key, [0] * len(values))
    for i, value in enumerate(values):
        totals[i] += value


def include(total, visit):
    total["visits"] += 1
    total["visible_ms"] += visit["visible_ms"]
    total["active_ms"] += visit["active_ms"]
    total["walk_cm"] += visit["walk_cm"]
    total["interactions"] += sum(visit["actions"].values())
    total["interacted"] += bool(visit["actions"])
    total["finders"] += bool(visit["eggs"])
    bucket = sum(visit["active_ms"] >= t * 1000 for t in DURATION_CUTS)
    total["durations"][bucket] += 1
    if "stand" in visit["actions"]:
        total["explorers"] += 1
        total["explorer_active_ms"] += visit["active_ms"]
        total["explorer_visible_ms"] += visit["visible_ms"]
        total["explorer_durations"][bucket] += 1
        # A desk visit can include the intro, visuals or Backrooms without
        # walking anywhere. Count only the rest of the mapped areas here.
        total["explorer_away_ms"] += sum(
            ms for zone, ms in visit["zones"].items() if zone not in ("entry", "desk", "visuals", "backrooms"))
        # Merge counts at one-second resolution across days and devices.
        # Taking the median of daily medians would bias short or quiet days.
        add_count(total["explorer_seconds"], str((visit["active_ms"] + 500) // 1000), 1)
        if visit.get("after_stand_ms") is not None:
            total["after_stand_ms"] += visit["after_stand_ms"]
            total["after_stand_visits"] += 1
    # The final count in every row is reach. A hundred loops on one visit
    # should add exactly one to the number of visits that used the lift.
    for field in ("actions", "zones", "moves"):
        for key, value in visit[field].items():
            add_count(total[field], key, value, 1)
    for egg in visit["eggs"]:
        add_count(total["eggs"], egg, 1)
    for cell, ms, passes in visit["cells"]:
        add_count(total["cells"], str(cell), ms, passes, 1)


def combine(total, daily):
    for key, value in daily.items():
        if isinstance(value, dict):
            for name, row in value.items():
                add_count(total[key], name, *row)
        elif key in ("durations", "explorer_durations"):
            for i, n in enumerate(value):
                total[key][i] += n
        else:
            total[key] += value


def median_ms(seconds):
    """Median of the merged whole-second counts, averaging the two middle ranks."""
    n = sum(row[0] for row in seconds.values())
    if not n:
        return None
    seen = 0
    low = None
    for value, (count,) in sorted(seconds.items(), key=lambda item: int(item[0])):
        seen += count
        if low is None and seen > (n - 1) // 2:
            low = int(value)
        if seen > n // 2:
            return (low + int(value)) * 500


def compact():
    """Fold a bounded batch of finished visits into anonymous day/device counts."""
    with SessionLocal.begin() as db:
        cutoff = utc_today() - timedelta(days=2)
        key = db.execute(select(ClubVisit.day, ClubVisit.device).where(
            ClubVisit.day < cutoff).order_by(ClubVisit.day).limit(1)).first()
        if not key:
            return
        day, device = key
        db.execute(insert(ClubDaily).values(day=day, device=device, totals=empty()).on_conflict_do_nothing())
        daily = db.get(ClubDaily, (day, device), with_for_update=True)
        batch = db.execute(select(ClubVisit.visit, ClubVisit.snapshot).where(
            ClubVisit.day == day, ClubVisit.device == device).limit(500).with_for_update()).all()
        total = empty()
        combine(total, daily.totals)
        for _, visit in batch:
            include(total, visit)
        daily.totals = total
        db.execute(delete(ClubVisit).where(ClubVisit.visit.in_([key for key, _ in batch])))


def report(response: Response, days: int = Query(30, ge=0, le=3650),
           device: Literal["all", "desktop", "touch"] = "all"):
    """Read both sources in a single transaction snapshot, including during compaction."""
    response.headers["Cache-Control"] = "private, no-store"
    today = utc_today()

    def filtered(table, data, rolled):
        from sqlalchemy import literal
        query = select(table.day, data, literal(rolled))
        if days:
            query = query.where(table.day >= today - timedelta(days=days - 1))
        if device != "all":
            query = query.where(table.device == device)
        return query

    query = union_all(filtered(ClubDaily, ClubDaily.totals, True),
                      filtered(ClubVisit, ClubVisit.snapshot, False))
    total = empty()
    trend = {}
    with SessionLocal() as db:
        for day, data, rolled in db.execute(query.execution_options(yield_per=100)):
            if rolled:
                combine(total, data)
            else:
                include(total, data)
            add_count(trend, str(day), data["visits"] if rolled else 1, data["active_ms"])
    # Older daily totals contain the number who stood, but no timings.
    # Exclude those visits from the time denominators instead of counting zeros.
    total["explorer_median_ms"] = median_ms(total.pop("explorer_seconds"))
    return {
        **total, "today": str(today), "daily": trend, "duration_cuts": DURATION_CUTS,
        "device": device, "days": days,
    }
