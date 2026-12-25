# The desk and the club

As the steel door opens, the empty chair swivels toward you. You slide into the seat and turn to face Braelyn’s desk. With reduced motion enabled, the view cuts directly from the doorway to the desk. Press Space and turn around to see where the music comes from. The desk sits on a gallery above a two-storey turbine hall. Stairs on both sides lead down to a packed dance floor between two [Funktion-One Dance Stacks](https://funktion-one.com/ranges/dance-stack/). Four moving heads sweep through the haze. A stereo feed covers the floor, with a quiet directional return on the stairs and either side of the stacks. The steelwork and the flyers draw on the photos and story in [The Making of Braelyn.ai](../../blog/posts/the-making-of-braelyn-ai.html).

The green monitor and red task light illuminate the desk. As you step away from the chair, the view softens. Cool light catches the windows above the red floor lights, and the moving heads pick out fine smoke as they sweep past. Focus sharpens for the mixer and daylight returns as you cross the warehouse threshold.

## Run locally

From `desk/` with [Bun](https://bun.sh/) and a WebGL 2 browser, run

```sh
bun install --frozen-lockfile
bun dev
```

Open [the club](http://localhost:5173/) or [the original desk](http://localhost:5173/old/). To try it from a phone on your own network, use `bun dev --host` and visit the network URL Vite prints. The computer and iPod need a reachable [API](../../api/README.md) for a live shell and Last.fm. A development server on the phone’s `localhost` points back to the phone.

A checkout with Git LFS files uses the originals in `public/`. When only pointer files are present, Vite proxies media and blog requests to the public hosts during development and preview. Run the website with the checked-in Blender exports. Blender is only needed to change them.

| Optional environment variable | Use |
| --- | --- |
| `VITE_API_URL` | FastAPI origin for terminal sessions, Last.fm and analytics. Defaults to `http://localhost:8000`. |
| `VITE_BLOG_API_URL` | Origin serving `posts.json`. Defaults to the public blog. |
| `VITE_BUCKET_URL` | URL of the original media directory, including its `/desk` prefix. The bucket must allow the site origin and byte-range requests for music. |
| `VITE_CAPTURE` | Set to `true` for a desktop desk lighting capture at `/dev/`. See [lighting notes](README.md). |

## Explore

- Click or tap **enter**, or press Enter. Music starts on entry. The system’s reduced motion setting holds the lights and dancers still, skips guided travel and shortens the hidden sequence to a gentle dissolve.
- Approaching the chair seats you facing the desk. You can turn up to 80° either way. Use the purple cursor to click objects and drag to turn. Press Space to stand.
- On foot, move the mouse to look. When the dot turns into a pointing hand, click or press E. Escape releases the mouse. Click to resume. Use WASD to walk, left and right arrows to turn, and up and down arrows to move forward and back. Hold Shift to run outside the dance floor. Keep it held to resume running when you leave the crowd.
- On touchscreens, tap **stand** in place of the left stick. Move with that stick while looking with the other thumb. Tap objects to interact.
- Walk down either flight or tap the steps or railing to follow it. Move or drag to take over. **desk** returns home. Leave a close-up by tapping outside the object, swiping down or pressing Escape. On the monitor, start the swipe at the top so you can still scroll through terminal history.
- Look down anywhere to see your outfit, boots, tattoo and jewellery. Stop anywhere on the dance floor or on the rear platform to dance. In the front centre or on the platform, tap empty space or press Space to raise both hands. Walk to stop dancing. The platform is also tappable from the floor.
- The stereo mix stays clear across the dance floor. Walk from the speakers to the rear platform to hear the room reflections change slightly. The stairwells, WC and warehouse each sound different.
- Watch the dancers behind the people leaning on the balcony rails. Look through the factory windows at either landing. To find the unisex WC, follow a side aisle past the sound system, then go around the end of the tiled screen.
- Face the DJ and turn right. Walk through the amber **Warehouse** doorway. Both sliding doors open as you approach. Walk back through **Club** to return.
- Click the yellow **find spark plugs** note on the side of the monitor facing the robot arm. The note lifts off the casing so you can read the smaller handwriting. Click again or press Escape to put it back. Space puts it back and stands you up. The RX-7 dashboard note starts the same quest. Head down either side of the DJ booth to the WC and look beside the middle tap. Take the four spark plugs, open the RX-7’s hood and select the 13B to fit them. Select the driver’s door to get in and start the car. Until the plugs are in, the engine stays silent and the tach stays at zero. Finding the plugs first also counts. The quest starts over on a full page reload.
- Opening the hood lowers the lift. The windshield and open side windows also let you into the car. Move the mouse or swipe to look around. Select the dashboard note to read it, tap elsewhere or press Escape to get out. Tap a headlight to raise or lower both lights together. Tap the controls or a bare section of either post to move the lift.
- Watch the voltage come up as the 13B catches, followed by the oil pressure. Hold W (the rev button on touchscreens). Listen for the piezo at 8,000 rpm and the ignition cut at 9,000. The idle pulses speed up as the revs climb. Lift off in that range for a short pause and a louder crack from the exhaust. Leaving the car or switching tabs releases the throttle quietly.
- On the post opposite the controls, the photos face the nose of the car. Walk up and keep both prints in view for a moment to find **Contact Sheet**. Tapping the prints has no effect.
- The odometer reads 227,802 miles, the reading when the engine came out for its rebuild. Find the open 13B on the red stand beside the workbench. Select it, drag sideways to turn the eccentric shaft and tap again to step back.
- Find the KTM 500 EXC-F and Husqvarna FE 501s on 17-inch supermoto wheels beside the tyre rack. The Snap-on cabinet and floor jack sit on opposite sides of the RX-7, behind the lift posts. Follow the open aisle around the lift to the spare apex seals under the rotors. The Yamaha MT-10 SP, KTM 1290 Super Duke and helmets are under the far windows. Select a bike or helmet, drag to turn and click or tap again to step back.
- Walk under the raised shutter to reach the kitchen. Look for the [Discovery drawing](https://www.nasa.gov/space-shuttle-recordation/recordation-drawings/) and tap the fridge to see the cheese. The floating stairs lead to a gallery outside the bedroom. Try the locked door or walk along the windows to see the pastel red walls, red bulb inside a cast iron lantern, sheer black drapes, makeup vanity and industrial goth wardrobe beside the bathroom.
- Follow the drum and bass to the record player. Tap the platter or the coral [Cold Earth EP](https://integralrecords.bandcamp.com/album/int043-cold-earth-ep) sleeve to pause or continue [“Spiralled” by Mohican Sun](https://integralrecords.bandcamp.com/track/spiralled). “Daybreak” is the fallback record.
- Tap the DJ or booth to start the vinyl quest. Pick up **Temple (Ø [Phase] Remix)** by Len Faki from the stack beside the warehouse turntable. You can also pick it up before visiting the booth. The download starts on pickup and the spark plug quest can run alongside it. Walk to the front of the booth and tap the DJ or the decks. He takes the record, lowers it onto the free turntable, drops the needle and mixes it in over sixteen beats. Both styluses travel inward with their records. The master meters follow the left and right channels. Close-ups keep just the objective titles and progress bars in the corner. When Temple ends, the next resident record starts and the platter brakes in place. If playback stalls, the deck tries the same position once. If that fails, the resident resumes and you can tap the DJ again.
- The exposed stack lets you play a local audio file in the warehouse. The file stays in your browser. Tap the coral sleeve to switch back to “Spiralled.”
- Walk up to the couch and Ellie glances up once, then goes back to typing. Walk around to see the different tattoos on her arms. Select her or the MacBook to open [ellie.wtf](https://ellie.wtf).
- Look under the two prints by the orange sofa for the Fujifilm X-T5, Olympus Stylus Epic, Minolta α-7, green Ricoh GR III ING Edition and Nikon FE. Click or tap a camera to pick it up. Drag to turn it, then click or tap again to put it back.
- Tap objects to inspect them. Drag the bike and car to turn them. The notebook opens the five latest posts and the archive. Tab reaches the door links, desk, blog rows and DJ booth.
- The monitor opens xterm and a sandbox on demand. Scroll or swipe for history. Mobile keys send Tab, Esc, arrow keys and Ctrl+C. A physical Escape leaves the monitor.
- Tap the booth to lean over the Xone:96 and two [Audio-Technica AT-LP140XP decks](https://docs.audio-technica.com/eu/AT-LP140XP_UM_162501390_V1_EN_web_190413.pdf#page=5). Tap again to leave. The oscilloscope on the desk selects the next light show for 30 seconds. The Berlin prints on the gallery and the shutter say **WHY THIS**. Both open [The Making of Braelyn.ai](https://blog.braelyn.ai/posts/the-making-of-braelyn-ai.html).
- The powder by the keyboard leads through the monitor. You can still walk and look around at a slower pace. Steer through the visuals with the same controls. Light trails and haze follow the tunnel and figure, with a fresh exposure at each cut. Each blink brings the floor or podium into view for eight beats. Tap the picture or press Escape to return early.
- Ctrl+P toggles the development orbit camera and raw render. Ctrl+L changes the light show outside the shell.

## Visits and discoveries

Open [the Club tab](https://braelyn.ai/admin#club) with the existing admin token. Choose a UTC reporting period and a device type, then select the club, warehouse or upstairs plan. Switch between active time, passes and visits. A pass counts each entry into a square. A visit counts once in that square, however often the visitor returns. Use Grid to see the raw 0.5 m squares. Select a square to pin its totals or move with the arrow keys. The export contains the filtered aggregates.

The **Visits where someone stood up** panel in `/admin#club` counts a visit once, even after several trips back to the chair. It shows average and median active time across those visits, average visible time and active time spent exploring. The first-stand timer measures all subsequent active time and has its own sample count. Choose **Stood up** under **Active time per visit** to see how those visits break down by length.

Each loaded page starts a visit. Visible time pauses on a hidden tab. Active time also pauses after a minute without input or movement. The map follows the visitor’s feet, so leaning in to see the decks does not leave a trail over the mixer. The visit report contains cell totals, area transitions, named actions and discoveries. The club skips analytics when Global Privacy Control or Do Not Track is active. See [the API notes](../../api/README.md#club-analytics) for storage and testing.

The original twelve eggs are shared with the homepage. Seven more belong to the club. The new discoveries include starting the RX-7, visiting Ellie, dancing a full bar on the podium, opening the fridge, inspecting all four bikes, spotting the two lift photos together and visiting both the DJ booth and home turntable. Combinations can be completed in either order during one visit. Discoveries stay in local storage when available. The spark plug quest starts fresh on every page load. Both work with analytics turned off.

## Edit the room

[Blender](https://www.blender.org/) builds the hall. Three.js renders the exported geometry, lights, interactive surfaces, audio and effects. The homepage and `/dev/` load `dev/src/main.ts`. The original desk at `/old/` loads `src/main.ts`. Both reuse the original desk loaders, lights, scope and shaders. All paths in this table start at `desk/`.

| File | Responsibility |
| --- | --- |
| `dev/src/club/arrival.ts`, `dev/src/objects/seatSwivel.ts` | Entrance timing, camera, seated pose and rotation around the chair column |
| `scripts/club/hall.py`, `console.py`, `turntable.py`, `dev/src/club/decks.ts` | Architecture, podium, articulated fixtures, speaker stacks, turntables and mixer, with contact shadows baked into vertex colours |
| `scripts/club/alley.py`, `washroom.py` | Service streets, fire escapes, stalls, plumbing and stainless steel fixtures |
| `scripts/club/crowd.py`, `clubwear.py`, `hands.py`, `outfit.py`, `resident.py`, `monitors.py` | Sixteen rigged outfits with lighter distant versions, the DJ’s headphones and coiled lead, keys, first-person arms, jewellery, harness and boots |
| `dev/src/club/templeQuest.ts`, `handoff.ts`, `templeDeck.ts`, `transport.ts`, `templeMedia.ts`, `guestMix.ts` | Record delivery, wrist and tonearm motion, vinyl, cueing and bass swap |
| `dev/src/club/hall.ts`, `rig.ts`, `beams.glsl`, `surface.frag`, `meters.ts` | Room materials, moving heads, shutters, prisms, reflections and mixer meters |
| `dev/src/club/city.frag`, `glass.frag`, `washroom.frag`, `flyposting.ts`, `sightlines.ts` | Street and washroom light, decals, dirty windows and visibility through doors |
| `dev/src/club/steps.ts` | Individual dance repertoires, wrist paths, footwork and cues from each record |
| `dev/src/club/crowd.ts`, `choreography.ts`, `sidestep.ts`, `shadows.ts` | Dancer spacing, joint animation, sidesteps, foot contact and moving shadows |
| `dev/src/club/guests.ts` | Positions, gestures and clearance around the pillars, railings and washroom |
| `dev/src/club/markings.ts`, `visitor.frag`, `dancer.vert` | Tattoos, freckling, metal highlights and finger motion |
| `dev/src/animations/exposure.ts`, `afterimage.ts`, `dream.frag`, `particles.ts`, `tunnel.ts` | White pixelation, the original striped GIF, particle choreography and two glimpses of the club |
| `dev/src/club/path.ts`, `walk.ts` | Walkable floor plan, stair heights, collision and guided route |
| `scripts/club/warehouse.py`, `scripts/club/home/` | Workshop architecture, fixtures, greenery, vehicles, printed surfaces, baked occlusion and music |
| `scripts/club/home/parts.py`, `dev/src/home/graphics.ts` | KTM filters, Yamaha sprocket, Motorex oil and Idemitsu rotary premix beside the Mazdatrix cartons |
| `scripts/club/home/cameras.py`, `dev/src/home/cameraArt.ts`, `mechanisms.ts` | Camera bodies and lenses modelled in millimetres, dial markings, film boxes and pickup controls |
| `scripts/club/home/bedroom.py`, `bedroom_art.py`, `wardrobe.py` | Upstairs furniture, plants, wall art, drapes, clothes rail and hanging garments |
| `scripts/club/home/exhaust.py` | The Yamaha’s Austin Racing GP2 and the KTM’s Akrapovič Evolution |
| `scripts/club/rotary.py`, `dev/src/home/rotary.ts`, `details.ts` | Two-rotor exhaust synthesis, cabin playback and the orange-lit gauge cluster |
| `scripts/club/home/rebuild.py`, `dev/src/home/mechanisms.ts` | Open 13B housing, rotor profile and hand-turned eccentric shaft |
| `scripts/club/home/enginebay.py`, `fc.py` | RX-7 engine, removable leads, hood pressing and telescoping supports |
| `dev/src/club/sparkQuest.ts`, `questDisplay.ts`, `dev/src/meshes/StickyNote.ts`, `SparkPlugs.ts` | Quest progress, objectives, handwritten notes and rotary plugs |
| `dev/src/home/room.ts`, `daylight.frag`, `graphics.ts` | On-demand loading, sun shadows, surface finishes, decals and the print by the stairs |
| `dev/src/home/plan.ts`, `mechanisms.ts`, `instruments.ts`, `mirror.ts` | Routes, sliding doors, record player, lift, headlights, vehicle views, fridge, bedroom lock and vanity reflection |
| `scripts/club/home/ellie.py`, `dev/src/home/ellie.ts`, `ellieArt.ts`, `ellieInk.ts` | Ellie’s model, gaze, typing, MacBook and wrapped tattoo artwork |
| `dev/src/home/record.ts`, `sleeve.ts` | Stereo vinyl, player controls and local file playback |
| `dev/src/animations/cameraAnimation.ts` | Door crossing, camera framing and inspection angles |
| `dev/src/club/controls.ts`, `mouseLook.ts`, `dev/src/interaction.ts` | Touch controls, mouse capture, centre-dot targeting and CRT distortion correction |
| `dev/src/club/posters.ts` | Flyer captions, links, photographs and placement |
| `dev/src/meshes/pageLayout.ts`, `Notepad.ts` | Original sheet UV transform and shared coordinates for drawing and picking |
| `dev/src/meshes/Terminal.ts`, `dev/src/terminalSession.ts` | Canvas layers on the glass, keyboard, viewport fit and WebSocket PTY |
| `dev/src/sound.ts`, `dev/src/club/records.ts`, `rhythm.ts`, `acoustics.ts` | Full-track playback, tempo, delay, room acoustics, direct feeds at the front and rear and bass behind the stage |
| `dev/lighting.js`, `dev/*.frag` | Indirect light, depth, beam scatter, lens diffusion, colour, bloom, CRT and reading mode |

The seated camera sits at `(0.5, 3.04, 5.54)` with a 75° vertical field of view on a widescreen desktop. On narrow screens the lens widens to keep the desk controls visible. Looking only rotates the camera. Positive Z leads to the club. The gallery floor is at Y = −9, the dance floor at Y = −27 and the top of the podium at Y = −22. The Blender scripts convert Three.js coordinates to `(x, -z, y)`. Keep `path.ts` in sync when changing rail, stair and column positions.

The warehouse uses metres. Its door maps to `(-74, -27, 79)` in club coordinates. The room extends along negative X with eight scene units per metre. The two leaves of each sliding door close before the other pair opens. At either end, walking into the edge of the opening slides your shoulder clear of the frame. You can turn back while the warehouse loads. The inner door opens as soon as the geometry is ready, even if the artwork or floor shadows are still downloading.

To regenerate models, install Blender 4.5 LTS on the command path and use a fully populated media folder. The script prints the temporary directory containing the editable hall, the dancer lineup, the warehouse and the intermediate exports.

```sh
bash scripts/club/build.sh public
# Or supply a separate unpacked copy of desk/public
# bash scripts/club/build.sh /path/to/desk-media
node scripts/club/prints.mjs
```

The print script reads four photos under `../blog/assets/` using Sharp. It also refreshes `recentPosts.json` from the blog. This local sheet keeps five links available while the live feed loads or if the request fails. The build script keeps the monitor screen and hinge geometry intact, simplifies the original scope around its live UVs, and optimizes the wall and desk miniatures. For the RX-7, `miniature.mjs` protects the RedSuns letters and the body panels underneath during simplification. The build also runs `textures.mjs` to cap static texture sizes on phones. These copies mirror the source paths inside `dev/src/club/assets/mobile/`. The live CRT and notebook keep their full canvas textures.

Run `python scripts/club/rotary.py` from `desk/` with NumPy, SciPy and FFmpeg to regenerate `rotary.mp3` and `rotary.json` together. The sound and the 25 Hz tachometer samples share one ignition timeline. The starter runs once per entry. After 14.4 seconds the audio loops back to 2.4 seconds. The playhead pauses while the tab is hidden.

The throttle uses the same audio clock. `dev/src/club/assets/redline.wav` is a mono 24 kHz bank edited from three Sound effects. The 13B and piezo loops occupy 0.05–2.15 s and 2.25–2.85 s, with 50 ms guards on each end. Two exhaust pops start at 2.90 s and 3.40 s. Keep the loop boundaries in `dev/src/home/rotary.ts` aligned with these cuts.

The crowd build reads `scripts/club/anatomy.npz` locally. This is the fitted subset of the CC0 MakeHuman mesh from Am Wriezener Bahnhof, including sparse eyelid displacements. `scripts/club/fit.py` documents the original import. The ordinary build needs no simulator checkout. The visitor’s markings are drawn in code.

Keep the order of `clubwear.looks` and the sleeve radii in `choreography.ts` in sync. The `_FABRIC` attribute holds a finish per vertex. The shader adds dye variation, mesh stockings and highlights to both detail levels. A pass at load time separates repeated silhouettes without changing the walking routes.

`hair.py` fits locks and brows to each head. For hair, `_DETAIL` carries a cross section coordinate and an octahedrally encoded tangent for moving highlights. The same three channels hold a blink displacement on eyelid vertices. Each dancer blinks on a separate clock. The gaze weight travels with the hand and hair gestures in one instance buffer.

The floor and balcony dancers change steps every three to six bars. The eight dancers with space at the edges change every two bars. Each person follows a sequence with a different starting point, lead foot and energy. Upper body targets blend over the final two beats before the inverse kinematics solve. Each planted boot keeps the position and angle of its landing until it lifts again.

On the floor, both guided and manual walking slow with local crowd density and yield to anyone crossing the next stride. Steering intent stays live while the visitor waits. An occasional dancer already facing the approach gives a brief sideways glance. Only dancers in the path step aside, landing the first boot before lifting the second. They keep the gap open while the visitor stands there, then step back onto the marks for an upcoming kick. The steps run on elapsed time so a fixed beat or a turn of the camera won’t freeze someone mid-stride.

The current record’s playhead drives the kick and the crowd’s response to breaks. If you replace a record, update the pairs of beat numbers in `breaks` in `steps.ts`. Each pair marks where the bass drops out and where it returns. A record without cues still runs the normal steps.

The workshop model stores surface identifiers and ambient visibility in its UV channels. Keep the 64 slots in `mesh.py` aligned with `daylight.frag`. Printed meshes use one of two 2048 × 2048 sheets. Match `placard` rectangles to `graphics.ts` for prints and `details.ts` for decals. The Blender export bakes the downstairs floor shadows in the red channel of `footprint.png` and the bedroom floor and wall shadows in green. The browser updates the directional shadow when the lift or headlights move.

The Golden Gate piece uses the transparent `golden-gate.webp` texture on the foyer brick in `daylight.frag`. The paint shares the mortar, weathering and window shadows. The aerosol kit, bag and boots in `home/mural.py` fit inside the bench footprint in `plan.ts`. The cover and spine of *Red Mars* use the patch below the club sign in `graphics.ts`. The tag on the stair pier and the washroom tiles share a hand-traced alpha mask in `flyposting.ts`.

The bundled “Daybreak” track uses synthesized drums, keys, bass and surface noise. To regenerate it, install NumPy, SciPy, SoundFile and pyloudnorm in a Python environment, then run

```sh
python3 scripts/club/home/daybreak.py /tmp/daybreak.wav
ffmpeg -i /tmp/daybreak.wav -codec:a libmp3lame -b:a 160k -metadata title=Daybreak -metadata album=Afterhours -metadata genre='Drum and Bass' dev/src/club/assets/daybreak.mp3
```

The derivatives in `dev/src/club/assets/` are versioned directly and emitted with hashed URLs by Vite. [Credits](../public/dev/credits.txt) are also served at `/dev/credits.txt`.

An open tab may reach the dance floor after a deployment. If the requested warehouse model or shadow map has rotated out, nginx uses the private links in `/srv/warehouse` to serve the current file with `Cache-Control: no-store`. Keep the model names, material slots and coordinate system compatible with the previous client when updating these two assets.

## Verify and build

```sh
bun test tests
bun run build
bun run preview
```

Run `bun run test:browser --temple` or `bun run test:browser --temple --webkit` to check the local record with networking disabled after pickup. The test measures actual audio output around 3:46, where a WebKit blob URL could deliver the outro while its playback clock kept advancing.

Install the Playwright browsers once with `bunx playwright install chromium webkit`. Run `bun run test:browser` for Chromium and `bun run test:browser --webkit` for WebKit. Add `--dev` to check the alias, `--headed` to see the browser or `--desktop` to check standing, mouse look, E and the seated cursor. The desktop test interrupts the warehouse download and withholds the floor shadows, then checks that the door opens on retry. The touch test starts a local Vite server, taps the actual page rows, rotates the terminal and checks each deck. It substitutes local responses for analytics, blog, Last.fm and terminal traffic. It uses the regular media path for models and music.

Vite builds the club, its `/dev/` alias, the original desk and admin together. All entries use hashed files under `/assets/`. nginx also serves these files under `/dev/assets/` for open tabs from the earlier deployment. Both `/dev` and `/old` accept a trailing slash. The Docker context omits original media. Set the bucket URL for production. The build defaults to the public bucket inside Docker. For an independent static deployment from an LFS pointer checkout, set the bucket and blog URLs explicitly when building. The Vite preview proxy only runs locally.

The tests cover camera poses, walks from both sides of the gallery, collisions, the mobile keyboard, all notebook rows, the exported meshes and adaptive resolution. Check the real entrance and readable surfaces on portrait and landscape screens as well. See [lighting and performance](README.md) for the comparison procedure.
