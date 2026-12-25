"""One recent-track feed shared by both iPods and the in-scene terminal."""

import asyncio
import logging
from time import monotonic

import httpx
from fastapi import HTTPException


logger = logging.getLogger(__name__)
LASTFM = "https://ws.audioscrobbler.com/2.0/"
HEADERS = {"User-Agent": "braelyn.ai iPod/1.0 (+https://braelyn.ai/)"}


def _text(value):
    if isinstance(value, dict):
        value = value.get("#text") or value.get("name")
    return value.strip() if isinstance(value, str) else ""


def _parse_track(item):
    if not isinstance(item, dict):
        raise ValueError("Invalid track")
    artist, title = _text(item.get("artist")), _text(item.get("name"))
    if not artist or not title:
        raise ValueError("Missing artist or title")
    attr = item.get("@attr")
    images = item.get("image")
    urls = [_text(image) for image in images] if isinstance(images, list) else []
    return {
        "artist": artist,
        "track": title,
        "album": _text(item.get("album")),
        "now_playing": isinstance(attr, dict) and attr.get("nowplaying") in ("true", True),
        "url": _text(item.get("url")),
        "image": next((url for url in reversed(urls) if url), None),
    }


class LastFm:
    def __init__(self, username: str, api_key: str):
        self.username = username.strip()
        self.api_key = api_key.strip()
        self._lock = asyncio.Lock()
        self._refresh_at = 0
        self._track = None
        self._unavailable = False

    async def _read(self, client: httpx.AsyncClient):
        response = await client.get(LASTFM, params={
            "method": "user.getrecenttracks", "user": self.username,
            "api_key": self.api_key, "format": "json", "limit": 1,
        })
        if response.status_code == 403:
            error = response.json()
            code = error.get("error") if isinstance(error, dict) else None
            if code == 17:  # Listening history is private.
                return None
            if code == 33:
                logger.warning("Last.fm error 33 (Pro required for the API key owner)")
        response.raise_for_status()
        data = response.json()
        recent = data.get("recenttracks") if isinstance(data, dict) else None
        tracks = recent.get("track") if isinstance(recent, dict) else None
        if not isinstance(tracks, list):
            raise ValueError("Missing recent tracks")
        return _parse_track(tracks[0]) if tracks else None

    async def current(self):
        if not self.api_key or not self.username:
            raise HTTPException(503, "Last.fm is not configured")
        # A burst of visitors should cost one read, even during an outage.
        async with self._lock:
            if monotonic() >= self._refresh_at:
                ttl = 20
                try:
                    async with httpx.AsyncClient(timeout=3, headers=HEADERS) as client:
                        self._track = await asyncio.wait_for(self._read(client), timeout=7)
                    self._unavailable = False
                except (httpx.HTTPError, asyncio.TimeoutError, ValueError) as error:
                    # httpx exceptions include the full URL with the API key.
                    status = error.response.status_code if isinstance(error, httpx.HTTPStatusError) else None
                    logger.warning("Last.fm feed unavailable (%s, HTTP %s)", type(error).__name__, status)
                    self._track = None
                    self._unavailable = True
                    ttl = 60 if status == 429 else 10
                self._refresh_at = monotonic() + ttl

            if self._unavailable:
                raise HTTPException(502, "Failed to fetch from Last.fm")
            if self._track is None:
                raise HTTPException(404, "No recent tracks found")
            return self._track
