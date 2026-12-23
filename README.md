# braelyn.ai

[braelyn.ai](https://braelyn.ai/) opens at a desk above a Berlin techno club. Press Space to stand, turn around and take the stairs down to the floor. The door beside the booth leads to a daylit warehouse with an RX-7 on a lift, bikes and a loft.

[The original desk](https://braelyn.ai/old/) is still playable. [/dev/](https://braelyn.ai/dev/) opens the same club as the homepage.

See [The Making of Braelyn.ai](https://blog.braelyn.ai/posts/the-making-of-braelyn-ai.html) for the story and [the club guide](desk/dev/CLUB.md) for controls, asset builds and tests.

## The experience

Three.js renders four moving heads through the haze. The dancers follow the record’s playhead. Their steps, lead foot and energy vary across the floor. Sixteen outfits share a skeleton, with lighter meshes for the far side of the hall. The music opens up as you leave the desk, and a second record comes into earshot as you enter the warehouse.

## Architecture

```
personal-site/
├── frontend/    # Separate Angular frontend
├── desk/        # Club, original desk and admin dashboard
├── blog/        # Static HTML blog
└── api/         # FastAPI backend
```

### Desk — 3D Interactive Experience

The heart of the project. A Three.js scene with raycasting interactions, dynamic canvas textures, custom GLSL shaders, spatial audio with reverb/filters, multiple light shows, and a backrooms easter egg.

**The terminal** connects to a sandboxed Linux shell.
- **xterm.js** renders a terminal emulator in the browser
- **E2B Sandbox** spins up isolated Linux containers on-demand
- **WebSocket PTY** provides real-time bidirectional communication with true pseudo-terminal support
- The xterm output is rendered to a canvas, which becomes a Three.js texture mapped onto the 3D monitor in real-time

Click the screen, get a sandboxed Linux session. Full shell access — command history, vim, python.

**The Notepad** fetches blog posts from the blog API, renders them onto a canvas texture with hand-drawn styling, ruled paper lines, and a cursive title font. UV raycasting enables interactive links on the paper surface.

**State Machine** — a central AppState object manages camera focus states, animation timestamps, audio states, object references, and horror game state (yes, there's a horror game easter egg). The animation loop runs at 60fps with easing functions for smooth transitions.

### Frontend — Angular Website

A separate Angular 18 application featuring sidebar navigation, work history, blog integration, and interactive components.

### Blog — Static HTML

Essays live in `blog/posts/`. After editing `posts.json` or `projects.json`, run `python3 generate_feed.py` from `blog/` to refresh the indexes, RSS feed and sitemap.

### API — FastAPI Backend

Python backend handling:
- E2B terminal session management (starting/stopping sandboxed terminals)
- WebSocket routing for real-time terminal I/O
- Last.fm API integration for the "now playing" iPod feature
- Asset proxying from S3-compatible storage with aggressive caching
- Analytics event tracking

Deployed on Railway with PostgreSQL for session state and Alembic for database migrations.

## Tech Stack

| Project | Technologies |
|---------|-------------|
| Desk | Three.js, TypeScript, Vite, GLSL Shaders, xterm.js, Web Audio API |
| Frontend | Angular 18, TypeScript, RxJS |
| Blog | Vanilla HTML, CSS, JavaScript |
| API | FastAPI, PostgreSQL, Alembic, E2B, WebSockets |

## Performance

A 3D web experience needs to run on everything from gaming PCs to phones:
- **Meshopt compression** — models are 60-80% smaller than uncompressed glTF
- **Texture atlasing** — fewer draw calls by combining textures
- **Aggressive caching** — 1 year cache headers on static assets
- **Lazy loading** — terminal session only initializes on click

## Quick Start

```bash
# Start the API (required for terminal features)
cd api
uv sync
uv run python main.py &

# Start the desk experience
cd ../desk
bun install
bun dev

# Or start the Angular frontend
cd ../frontend
bun install
bun start
```

## License

MIT
