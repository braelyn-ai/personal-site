# The original room at /dev

[The Making of Braelyn.ai](../../blog/posts/the-making-of-braelyn-ai.html) describes finding the freedom to start over in Berlin. The door makes the visitor wait outside long enough to hear the room before they see it. Inside, the working Linux terminal, writing and music let people discover who lives here. The [desk notes](../IDEAS.md), [controls](../README.md) and original development sessions also explain why small jokes deserve the same care as the main interaction.

## Requirements for a faithful rebuild

- Match the homepage camera, scale, silhouettes, object placement, link destinations and original steel door. Keep the pulsing enter label, knock, muffled mix, 800 ms glitch, 1.5 second pause, 2.5 second hinge swing and eased crossing. Wait for the room and audio gate.
- Share the original models, animations and hit targets. Keep the green terminal and on-demand shell, blog notepad, music player, working scope, arm, miniatures, food, hidden effects, emergency button, Backrooms and lunge from the left. Escape returns from close-ups.
- Preserve the original light choreography, blackouts, CRT frame and pixel character. Improve detail in the keys, metal, paper and wall while keeping bright screens readable. Compare identical camera and lighting cues against the homepage.
- Preserve the desktop-only message on phones. Skip the hidden desk model downloads there.
- Keep the trial isolated at /dev and /dev/. Leave promotion and /old for a later release.

## Rendering

The preview entry imports the original scene and interaction modules from src. Three.js manages camera, picking, glTF materials and GPU resources. The closed door hides the entire desk group. Wall projectors skip shadow passes, redundant area fills are culled, and the task shadow refreshes at most once per 75 ms during normal motion.

The C++ baker traces 96 directions per probe through a 112 × 48 × 64 voxel capture of the desk. It approximates reflectance with three material classes and computes four diffuse bounces for a static pose. Moving objects sample this field. Direct lighting, GGX reflections, contact shading and haze respond at runtime. The half-float scene target supplies depth for both contacts and a 20-step volume pass at one third width and height. Bloom, highlight compression, scanlines and grain complete the frame.

## Build and verify

Run `bun install --frozen-lockfile` and `bun run build` from desk with the same Vite API, bucket and blog variables as the homepage. Serve dist with the existing nginx configuration. Local development with `bun dev` and /dev/ needs local model assets or a bucket that allows the test origin.

After a geometry change, build with `VITE_CAPTURE=true` and load /dev/ on desktop to download desk.vox from the staged meshes. Replace the checked-in capture, then run these commands from desk/dev and rebuild without the capture flag.

```sh
g++ -std=c++17 -O3 bake.cpp -o /tmp/desk-bake
/tmp/desk-bake
```

Check the four decreasing bounce energies. Compare the root HTML and JS with the prior production build. Walk through the actual entrance, focus the screen, notebook and player, press Escape between clicks and check the phone prompt. For rendering comparisons, disable renderer.info.autoReset and reset once per complete composer frame. Measure the closed door after shadow initialization and the red desk cue including the key shadow update. Draw counts measure GPU submissions, not device frame rates.
