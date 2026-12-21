# Lighting and capture

The [club preview](CLUB.md) runs at `/dev` and `/dev/` with its own Vite build. It keeps the original capture route for the desk baker. [The Making of Braelyn.ai](../../blog/posts/the-making-of-braelyn-ai.html) and the [desk notes](../IDEAS.md) explain the Berlin inspiration, the sound below the desk and the small discoveries around the room.

## What stays in the scene

Keep the steel door, links, pulsing enter label, knock, muffled mix, 800 ms glitch, 1.5 second pause, 2.5 second swing and eased crossing. Entry waits for the room and audio, with a timeout for blocked playback. The desktop desk camera, scale and placement are the reference. Portrait moves the camera back on the same gallery.

The original screen carries xterm and the ringbound page carries a blog canvas. Check the text on those meshes with the CRT pass enabled. Compare the same camera and cue before and after a lighting change. Inspect the player, scope, arm, miniatures, food, hidden effects, emergency sequence and Backrooms as well.

## Rendering

The C++ baker traces 96 directions per probe through a 112 × 48 × 64 voxel capture of the desk. It approximates reflectance with three material classes and computes four diffuse bounces for a static pose. Moving objects sample this field. The hall gets separate contact shading from the Blender export.

The scene target uses half floats when supported and falls back to 8-bit colour. Depth drives contacts and haze. The volume pass uses 24 steps at one third width and height on desktop, 16 steps at one quarter on mobile. Fifteen moving beams share the light cue and audio kick with the stage. Bloom, highlight compression, scanlines and grain complete the frame. Close-ups lower the bloom and colour separation so text remains legible.

The drawing buffer starts at up to about 2.1 megapixels. Sustained frame times above 36 ms lower the internal resolution in steps. Five consecutive fast sampling windows below 20 ms restore a step. Text views keep their own resolution budget. The task shadow refreshes at most once per 75 ms during normal motion when the desk is in view. The entrance hides the room until the hinge moves. A small offscreen draw prepares the desk before entry.

## Refreshing the desk light field

After a desk geometry change, run `VITE_CAPTURE=true bun dev` from `desk/` and visit `/dev/` on desktop. The browser downloads `desk.vox` from the staged meshes before the hall is added. Replace the checked-in capture, then run these commands from `desk/dev/`.

```sh
g++ -std=c++17 -O3 bake.cpp -o /tmp/desk-bake
/tmp/desk-bake
```

Check for four decreasing bounce energies. Rebuild without the capture flag. Hall-only changes use the [Blender export](../README.md#edit-the-room).

## Checking a change

Run `bun test tests` and `bun run build` from `desk/`. Walk through both entrances, check every blog row and the archive, type and scroll in a sandbox, and try a phone rotation with the keyboard open. Take both stairs, switch decks, return to the desk, and verify that the emergency sequence hides the entire club.

For a reproducible GPU submission count, set `renderer.info.autoReset = false` and reset the counters immediately before each complete composer frame. Measure the closed door after shadow initialization, the red desk cue including the key shadow update, the gallery facing the stage and the floor facing the booth. Record cold entry separately since drivers may defer work until the first draw. Measure actual frame rates on the device.
