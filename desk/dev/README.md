# Lighting and capture

The [club preview](CLUB.md) runs at `/dev` and `/dev/` with its own Vite build. It keeps the original capture route for the desk baker. [The Making of Braelyn.ai](../../blog/posts/the-making-of-braelyn-ai.html) and the [desk notes](../IDEAS.md) explain the Berlin inspiration, the sound below the desk and the small discoveries around the room.

## What stays in the scene

Keep the steel door, links, pulsing enter label, knock, muffled mix, 800 ms glitch, 1.5 second pause, 2.5 second swing and eased crossing. Entry waits for the room and audio, with a timeout for blocked playback. The desktop desk camera, scale and placement are the reference. Portrait moves the camera back on the same gallery.

The original screen carries xterm and the ringbound page carries a blog canvas. Check the text on those meshes with the CRT pass enabled. Compare the same camera and cue before and after a lighting change. Inspect the player, scope, arm, miniatures, food, hidden effects, emergency sequence and Backrooms as well.

## Rendering

The C++ baker traces 96 directions per probe through a 112 × 48 × 64 voxel capture of the desk. It approximates reflectance with three material classes and computes four diffuse bounces for a static pose. Moving objects sample this field. The hall gets separate contact shading from the Blender export.

The scene target uses half floats when supported and falls back to 8-bit colour. Depth drives contacts and haze. The volume pass uses 24 steps at one third width and height on desktop, 16 steps at one quarter on mobile. The resolve pass uses the nearest silhouettes to keep haze from leaking across their edges. Bloom, highlight compression, scanlines and grain complete the frame. Close-ups lower the bloom and colour separation so text remains legible.

The four moving heads use the position, direction and shutter of each physical lens for both surface light and scattering. Each four-bar phrase changes the geometry of the beams. A 72 × 72 RGBA texture holds one shadow depth per head in each pixel. The browser projects simplified volumes along the same bones that pose the dancers. Test shadows from the stairs and the podium, and check a beam crossing someone’s hands from the floor.

The hidden passage samples the desk on first use. For 28 beats the image goes blue and resolves into larger pixels. Walking and looking slow to 34% of their usual rate. Inside the CRT, the controls steer the tunnel and orbit while the gallery position stays put. The pass reuses the dancer rig to draw the solo and its echoes.

The visual clock advances through two eight-beat glimpses of the real room, first on the floor and then on the podium. Each has its own walkable starting point. The eyelids mask the cut after bloom. Only render the room when it contributes to the frame, and clear the light trails between shots. Check the view, music filter and terminal after a full run and after skipping from either floor.

The drawing buffer starts at up to about 2.1 megapixels. Sustained frame times above 36 ms lower the internal resolution in steps. Five consecutive fast sampling windows below 20 ms restore a step. Text views keep their own resolution budget. The task shadow refreshes at most once per 75 ms during normal motion when the desk is in view. The entrance hides the room until the hinge moves. A small offscreen draw prepares the desk before entry.

## Listening checks

The original stereo mix (128 BPM) alternates with the complete stereo version of [“Sphinx” by Dax J](https://monnomblack.bandcamp.com/track/sphinx) (142 BPM). Each file has its own media element. Its playhead drives the choreography. An interrupted download resumes the same record. Check both lengths in `records.ts` when replacing the files, since a truncated stream can also fire an end event. The next visit starts on the other record when storage is available. If Web Audio stays blocked, a plain media element can play the same sequence without room processing.

Check the muffled knock and swing over the podium, then follow a side aisle into the WC. The high end should disappear and a metallic rattle should follow the bass. Try both doorways. Stand on the rear podium and again in the centre five feet from the DJ. Turn a full circle and raise your hands. Both spots bypass the panner, low-pass filter, echo and reverb. The visitor’s feet determine the mix while dancing. The browser test checks the two channels independently and measures rejection of the high tones behind the wall.

Walk through the doorway to the right of the stage. The first sliding doors mute the club as the record on the other side comes into focus. Check both directions, including reversing halfway through. The loudest part of the room is the listening area near the speakers. Pausing the turntable should hold the record in its groove. The coral sleeve also controls “Spiralled.” Opening the orange sleeve brings up a separate credited player. Playback of the local record resumes if the player fails or closes. Select a file there and check that clicking the coral sleeve returns to “Spiralled.”

## Refreshing the desk light field

After a desk geometry change, run `VITE_CAPTURE=true bun dev` from `desk/` and visit `/dev/` on desktop. The browser downloads `desk.vox` from the staged meshes before the hall is added. Replace the checked-in capture, then run these commands from `desk/dev/`.

```sh
g++ -std=c++17 -O3 bake.cpp -o /tmp/desk-bake
/tmp/desk-bake
```

Check for four decreasing bounce energies. Rebuild without the capture flag. Hall-only changes use the [Blender export](CLUB.md#edit-the-room).

## Checking a change

Run `bun test tests` and `bun run build` from `desk/`. Walk through both entrances, check every blog row and the archive, type and scroll in a sandbox, and try a phone rotation with the keyboard open. Take both stairs, switch decks, return to the desk, and verify that the emergency sequence hides the entire club.

For a reproducible GPU submission count, set `renderer.info.autoReset = false` and reset the counters immediately before each complete composer frame. Measure the closed door after shadow initialization, the red desk cue including the key shadow update, the gallery facing the stage and the floor facing the booth. Record cold entry separately since drivers may defer work until the first draw. Measure actual frame rates on the device.
