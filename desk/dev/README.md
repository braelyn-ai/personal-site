# The mezzanine

## Reading the original

[The Making of Braelyn.ai](../../blog/posts/the-making-of-braelyn-ai.html) connects Berlin's acceptance of difference with the freedom to start over. The building matters because of what happened inside it. The site should feel like finding someone's workbench upstairs at a club while they're downstairs dancing. Visitors should recognize a builder, a writer and a techno obsessive before reading a biography.

I read the [project overview](../../README.md), [desk notes](../IDEAS.md), [controls](../README.md), the existing interactions and the social preview. The notes about Zork, the PTY and the bagel show how far to take a tiny joke. The repository history contains session references but no corresponding chat transcripts. Decisions in 355ccb5, b9aab61, 956c181, 87266d0 and 4176404 cover idle work, blackout recovery, touch accuracy, audio failures and the scare.

## Rebuild requirements

- Open directly on a lived-in industrial space. Frame the analog computer, music and handwritten work together. Keep the red light, green phosphor, gritty surfaces, high ceilings and sense of a private world behind a threshold. Give the visitor a way to find the original personal essay.
- Use the room as navigation. Approach physical objects smoothly, return with Escape or touch, expose equivalent keyboard controls and keep external links reachable even if WebGL fails. Preserve social links, source, live posts, real on-demand sandbox shell, last played track, oscilloscope, private jokes and an emergency exit into an uncanny second space.
- Put the club below the desk. Use positional techno, wall filtering, room reflections, beat response and changing light. Make sound opt-in with a visible mute and retry path. A failed track must leave the room usable.
- Build a new scene, camera choreography and renderer. Use Three.js for camera, geometry, GPU resources and picking. Solve multiple diffuse bounces in C++, shade materials with a GLSL BRDF, accumulate linear HDR, integrate moving light in haze and finish with bloom, film response, grain and restrained CRT artifacts.
- Support desktop and phone layouts, reduced motion and a range of GPU speeds. Avoid a blocking asset download, continuous hidden-tab work and expensive unneeded updates. Test actual frames and interactions, including failure and return paths.
- Ship the trial at /dev with isolated assets. Keep the original root, admin, blog and API intact. Moving the old site to /old and promoting this build are future release decisions.

## Build and verification

Run `bun install --frozen-lockfile` and `bun dev` from desk, then open `/dev/`. The site uses the existing Vite API and bucket environment variables. Production CORS rules on the music and photo hosts may prevent those requests from localhost. The production build runs a second Vite entry with its own asset namespace and no copy of public/. The two nginx locations cover /dev and /dev/.

To rebake after changing the major geometry in room.txt, run this from desk/dev with a C++17 compiler.

```sh
g++ -std=c++17 -O3 bake.cpp -o /tmp/mezzanine-bake
/tmp/mezzanine-bake
```

The room file specifies center, dimensions and linear diffuse reflectance for each box. The baker uses 96 spherical directions per probe and four transport iterations. The checked-in volume uses square-root encoding. Only indirect light from the static proxy geometry is baked. Small props use direct shading, local contact shadows and the lamp depth map. The shader reads the probe grid in world space. HDR targets use half-floats where available, with lower dynamic range on unsupported devices.

Check the live page in portrait, landscape and with reduced motion. Verify the three hanging photos, terminal prompt, live notebook, Last.fm success or failure state, mute, scope modes, stop sequence and Escape. Compare the root HTML and its JS asset to the pre-deployment versions. A 200 on /dev alone can be the legacy SPA fallback.

When the terminal has focus, Escape returns to the desk. Use Shift+Escape to pass Escape through to an application. Click the player wheel for the club mix. The oscilloscope switches between red, blue and storm lighting.
