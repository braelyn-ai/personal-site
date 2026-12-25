# Personal Site API

A simple FastAPI service for the personal site.

## Setup

1. Install dependencies with uv:
   ```bash
   uv sync
   ```

2. Run the server:
   ```bash
   uv run python main.py
   ```

   Or with uvicorn directly:
   ```bash
   uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

## Development

For development with additional dev dependencies:
```bash
uv sync --dev
```

## Railway Deployment

This API is configured to deploy on Railway:

1. Connect your GitHub repository to Railway
2. Railway will automatically detect the Python project and use uv for dependency management
3. The service will be available at the Railway-provided URL

### Railway Configuration

- **railway.toml**: Contains Railway-specific configuration including health checks
- **Procfile**: Defines the web process command
- **pyproject.toml**: Contains project scripts and dependencies

The API will automatically start with:
```bash
uv run uvicorn main:app --host 0.0.0.0 --port $PORT
```

## Endpoints

- `GET /` - Root endpoint
- `GET /health` - Health check
- `GET /api/lastfm/now-playing` - Current or last played track for the iPod and `nowplaying.sh`

### Last.fm

Set `LAST_FM_USERNAME` and `LAST_FM_API_KEY` on the API service. Track reads
use the [Last.fm API](https://www.last.fm/api/show/user.getRecentTracks).
If Last.fm returns [error 33](https://support.last.fm/t/api-keys-will-require-pro-from-1st-december/121030),
the server looks up the public username through the
[Last.fm Last Played Songs widget](https://github.com/biancarosa/lastfm-last-played).
The key stays on the direct connection to Last.fm. After five minutes the
next refresh tries the direct API again. A private profile, invalid key or
rate limit never triggers the fallback.

Results are cached for 20 seconds per process. The iPod refreshes while
open and distinguishes a live track from the last scrobble. To check the
integration offline, run `uv run pytest -q test_lastfm.py`.

## Development

The API runs on `http://localhost:8000` by default.

Interactive API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Database and Migrations

This project uses PostgreSQL and Alembic for database migrations.

1.  **Environment Setup**:
    Create a `.env` file in the `api` directory based on `.env.example`:
    ```bash
    cp .env.example .env
    ```
    Update `DATABASE_URL` in `.env` with your PostgreSQL credentials.
    Set `ADMIN_TOKEN` to a long random string. The `/api/admin/*` endpoints (and the
    `/admin` dashboard) require it as `Authorization: Bearer <token>`, and stay closed if it's unset.

    Visitor locations come from the free [DB-IP City Lite](https://db-ip.com/db/download/ip-to-city-lite)
    database (CC BY 4.0), downloaded to `GEO_DIR` (default `/tmp/geo`) on startup.

2.  **Run Migrations**:
    Apply migrations to set up the database schema:
    ```bash
    uv run alembic upgrade head
    ```

3.  **create new migration**:
    To create a new migration after modifying `models.py`:
    ```bash
    uv run alembic revision --autogenerate -m "description of changes"
    ```

## Club analytics

Run the Alembic migrations with the same database configuration as the API. The existing admin token unlocks the Club tab at `/admin#club`. The report starts with visits collected after deployment.

- `POST /api/club/visit` accepts a JSON snapshot of one visit. Plain text bodies work with the page-hide beacon. The client sends an initial snapshot, cumulative updates and a final report when possible. A random page key and increasing sequence number let the server ignore repeats and out-of-order reports.
- `GET /api/admin/club?days=30&device=all` returns the combined totals by UTC day, map cell, area, action and discovery. Use 0 for all days. The other device choices are `desktop` and `touch`. The endpoint requires the same bearer token as the existing dashboard.
- The dashboard counts each visit with a `stand` action once. Whole-visit averages and the median use the visits in `explorer_durations`. Older daily totals may have only the count. Active time away from the desk excludes the entrance, desk, visual sequences and Backrooms. `after_stand_ms` measures active time from the first stand, including any later return to the desk. Only visits reporting that timer contribute to `after_stand_visits`. The median combines whole-second counts across the selected days and devices.
- The club tables contain half-metre cell totals, counter names from a fixed list and time and distance totals. They exclude IPs, browser strings, terminal input, files and account identifiers. The collector ignores bot traffic, GPC and DNT. The older page-view and terminal systems have separate storage.
- The maintenance loop combines visits older than two full UTC days into day and device totals in batches of 500 and deletes the source rows in the same transaction. The admin endpoint reads pending visits and combined totals together. Map IDs and action names must agree with `desk/dev/src/club/places.ts`.

For local testing run the frontend at `http://localhost:5173/dev/` and the API on port 8000. Set `CLUB_TEST_DATABASE_URL` to an isolated PostgreSQL test database to include the persistence, rollup and legacy overview checks when running `uv run --with pytest --with httpx pytest -q test_club.py`. The database tests use temporary tables.
