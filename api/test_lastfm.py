"""Exercise Last.fm without a network connection or a real API key."""
import asyncio

import httpx
import pytest
from fastapi.testclient import TestClient

import lastfm
import main

TRACK = {
    "name": "First track",
    "artist": {"#text": "Test artist"},
    "album": {"#text": "Test record"},
    "url": "https://www.last.fm/music/Example",
    "image": [{"#text": "small"}, {"#text": "large"}, {"#text": ""}],
    "@attr": {"nowplaying": "true"},
}
LIVE = {"recenttracks": {"track": [TRACK, {"name": "Previous"}]}}
PRO_REQUIRED = (403, {"error": 33})
PATH = "/api/lastfm/now-playing"


@pytest.fixture
def feed(monkeypatch):
    requests, responses = [], []
    now = [1000]

    async def get(client, url, **kwargs):
        request = client.build_request("GET", url, **kwargs)
        requests.append(request)
        await asyncio.sleep(0)
        reply = responses.pop(0)
        if isinstance(reply, Exception):
            raise reply
        status, data = reply
        return httpx.Response(status, json=data, request=request)

    monkeypatch.setattr(lastfm, "monotonic", lambda: now[0])
    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    monkeypatch.setattr(main, "lastfm", lastfm.LastFm("test-user", "secret-for-tests"))
    return TestClient(main.app), requests, responses, now


def test_direct_artist_and_current_track(feed):
    client, requests, responses, now = feed
    responses.extend([(200, LIVE), (200, {"recenttracks": {"track": [
        {"name": "Old track", "artist": {"name": "Another artist"}}
    ]}})])
    result = client.get(PATH)
    assert result.json() == {
        "artist": "Test artist", "track": "First track", "album": "Test record",
        "url": TRACK["url"], "image": "large", "now_playing": True,
    }
    assert requests[0].url.params["user"] == "test-user"
    assert requests[0].url.params["api_key"] == "secret-for-tests"
    assert client.get(PATH).json() == result.json()
    assert len(requests) == 1
    now[0] += 21
    assert client.get(PATH).json() == {
        "artist": "Another artist", "track": "Old track", "album": "",
        "url": "", "image": None, "now_playing": False,
    }


def test_pro_required_falls_back_to_public_username_then_rechecks_key(feed):
    client, requests, responses, now = feed
    responses.extend([PRO_REQUIRED, (200, {"track": TRACK}),
                      (200, {"track": dict(TRACK, name="Second track")}), (200, LIVE)])
    response = client.get(PATH, headers={"Authorization": "Bearer browser-user", "Origin": "https://braelyn.ai"})
    assert response.headers["access-control-allow-origin"] == "https://braelyn.ai"
    assert response.json()["now_playing"]
    assert str(requests[1].url) == lastfm.WIDGET + "/test-user/latest-song"
    assert not ({"authorization", "cookie", "origin", "referer"} & set(requests[1].headers))
    assert "secret-for-tests" not in repr(requests[1].headers)
    now[0] += 30
    assert client.get(PATH).json()["track"] == "Second track"
    assert requests[2].url == requests[1].url
    now[0] += 300
    assert client.get(PATH).json()["track"] == TRACK["name"]
    assert requests[3].url == requests[0].url
    assert len(requests) == 4


@pytest.mark.asyncio
async def test_concurrent_visits_share_the_load(feed):
    _, requests, responses, _ = feed
    responses.append((200, LIVE))
    results = await asyncio.gather(*(main.lastfm.current() for _ in range(10)))
    assert all(r["now_playing"] for r in results)
    assert len(requests) == 1


@pytest.mark.parametrize("reply", [
    (403, {"error": 17, "message": "private"}), (403, {"error": 10}),
    (429, {"error": 29}), (503, {"error": 11}), (200, {"error": 6}),
    (200, {"recenttracks": {"track": [{}]}}), (200, []),
    httpx.TimeoutException("secret-for-tests"),
])
def test_failures_do_not_switch_provider_leak_keys_or_stick(feed, reply, caplog):
    client, requests, responses, now = feed
    responses.extend([reply, (200, LIVE)])
    first = client.get(PATH)
    assert first.is_error
    assert client.get(PATH).status_code == first.status_code
    assert len(requests) == 1
    assert "secret-for-tests" not in caplog.text + first.text
    now[0] += 61
    assert client.get(PATH).json()["artist"] == "Test artist"
    assert requests[0].url == requests[1].url


def test_empty_history_from_both_providers(feed):
    client, requests, responses, now = feed
    responses.extend([(200, {"recenttracks": {"track": []}}), PRO_REQUIRED, (200, {"message": "NO_TRACKS_FOUND"})])
    assert client.get(PATH).status_code == 404
    now[0] += 30
    assert client.get(PATH).status_code == 404
    assert len(requests) == 3


def test_widget_outage_recovers_without_another_blocked_call(feed):
    client, requests, responses, now = feed
    responses.extend([PRO_REQUIRED, (503, {}), (200, {"track": TRACK})])
    assert client.get(PATH).status_code == 502
    now[0] += 11
    assert client.get(PATH).json()["artist"] == "Test artist"
    assert requests[1].url == requests[2].url


def test_missing_key_makes_no_request(feed, monkeypatch):
    client, requests, _, _ = feed
    monkeypatch.setattr(main, "lastfm", lastfm.LastFm("user", ""))
    assert client.get(PATH).status_code == 503
    assert not requests
