---
name: threejs-headless-render-test
description: Render a three.js scene (JSON scene data and glTF) in headless Chromium on a CPU-only machine with WebGL2 or WebGPU on SwiftShader, screenshot the canvas, and gate it with a deterministic golden-image diff. Use for web 3D render regression tests and asset smoke tests; not for performance numbers or for judging how a real GPU will look.
---

# three.js headless render test

> Verified on 2026-11-27 (America/Los_Angeles) on a CPU-only Linux machine (Debian 13, 8 vCPU, no GPU) with three.js r187 and Playwright Chromium 159.0.8154.6 (headless):
> - WebGL2 worked in every flag set tried, on ANGLE over SwiftShader Vulkan.
> - WebGPU got an adapter and a device only with the WebGPU flags below. three.js `WebGPURenderer` then ran on its real `WebGPUBackend`; without the flags it silently fell back to `WebGLBackend`.
> - A 960x600 render took about 25 ms (about 250 ms for the whole page). Re-renders were pixel-identical on both backends.
> - Removing one small object failed the golden diff.
> - A Blender-exported GLB loaded through `GLTFLoader` and rendered deterministically.
>
> Not verified: real-GPU output, cross-machine or cross-driver determinism, anti-aliased output, animation, and frame rate.

## Steps
1. **Vendor three.js.** Copy from the pinned `three` npm package into the served folder: `build/three.module.js` and `build/three.core.js` (the module imports the core). For WebGPU, also copy `three.webgpu.js` and `three.tsl.js`. For loaders, copy `examples/jsm` and map it with an import map: `{"imports":{"three":"./three.module.js","three/addons/":"./addons/"}}`.
2. **Make the page deterministic.**
   - Use a fixed canvas size, `setPixelRatio(1)`, `antialias:false` and, for WebGL, `preserveDrawingBuffer:true`.
   - Don't run an animation loop and don't use time-based values.
   - Load the scene from JSON. Render once (`render()`, or `await renderAsync()` for WebGPU, after `await renderer.init()`), then set `document.title` to a sentinel.
   - Expose the info you need on `window`: the three.js revision, the backend (`renderer.backend.isWebGPUBackend`), render time, and the glTF mesh and triangle counts.
3. **Serve the files locally, and check the port first.**
   - Pick a port nothing else is listening on (`ss -ltn`) and bind to 127.0.0.1.
   - Poll the server with `curl` until it answers before you launch the browser.
   - Keep the server's stderr in a log. If you send it to /dev/null, a failed bind looks like a browser error: the browser reaches whatever process already owns the port and you get `net::ERR_EMPTY_RESPONSE`.
   - Kill only the server PID you started.
4. **Probe before you trust anything.** Use a page that reports `getContext('webgl2')`, the renderer string from `WEBGL_debug_renderer_info`, and `navigator.gpu.requestAdapter()` and `requestDevice()`. Flag sets for a machine without a GPU:
   - default: often already WebGL2 on SwiftShader
   - `--use-angle=swiftshader --enable-unsafe-swiftshader`
   - WebGPU: add `--enable-unsafe-webgpu --enable-features=Vulkan,WebGPU --use-vulkan=swiftshader`

   `navigator.gpu` existing is not enough: check that you get an adapter and a device, and check the renderer's backend.
5. **Golden image.**
   - Screenshot the canvas element and store one image as the golden.
   - Compare each new render against it with a per-channel tolerance and a changed-pixel budget, for example 8 per channel and 0.02% of pixels.
   - Prove the gate in both directions: a re-render passes with 0 changed pixels, and a deliberate change (remove one small object) fails.
   - Regenerate the golden only on purpose, and review the image when you do.
6. **glTF smoke test.** Load a GLB with `GLTFLoader.loadAsync`, count meshes and triangles, render, and diff the result the same way. Compare the counts with what the exporter reported.
7. **On a shared machine,** run browser jobs one at a time behind whatever lock or wait script the environment provides.

## Proof of work
Record:
- the browser version, renderer string, flags and backend
- the three.js revision
- render and page times
- PNG paths
- the rerun diff and the deliberate-revert diff, with exit codes
- the glTF mesh and triangle counts

## Limits
SwiftShader is a CPU rasteriser. Use it for correctness and regression checks, not for frame-rate claims, and expect different pixels on a real GPU or a different driver. Hosting the page is a deploy and needs the project owner's approval.

See [sources](references/sources.md).
