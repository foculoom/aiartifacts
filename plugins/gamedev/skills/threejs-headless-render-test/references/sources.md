# Sources

Checked on 2026-11-30 (America/Los_Angeles). All links returned HTTP 200 that day.
Versions current that day: `three` 0.187.0 (r187) and `playwright` 1.65.1 on npm.
Re-checked 2026-12-07: `three` is still 0.187.0; `playwright` 1.65.2 is a patch whose release notes list only dependency bumps for advisories; the method is unchanged.

- three.js documentation (renderers, `WebGLRenderer` options such as `preserveDrawingBuffer` and `antialias`): https://threejs.org/docs/
- three.js manual, WebGPURenderer (backends and the WebGL fallback): https://threejs.org/manual/#en/webgpurenderer
- three.js `GLTFLoader`: https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- three.js releases (revision numbers): https://github.com/mrdoob/three.js/releases
- Import maps (MDN): https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap
- Playwright `page.screenshot` and element screenshots: https://playwright.dev/docs/api/class-page#page-screenshot
- Chromium SwiftShader notes (software GPU, `--use-angle=swiftshader`, `--enable-unsafe-swiftshader`): https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md
- SwiftShader project: https://github.com/google/swiftshader
- Chrome WebGPU troubleshooting (flags, adapter checks): https://developer.chrome.com/docs/web-platform/webgpu/troubleshooting-tips
- `GPU.requestAdapter()` (MDN): https://developer.mozilla.org/en-US/docs/Web/API/GPU/requestAdapter
- `WEBGL_debug_renderer_info` (Khronos registry): https://registry.khronos.org/webgl/extensions/WEBGL_debug_renderer_info/
- pixelmatch, a small per-pixel image diff with a threshold, one option for the golden-image gate: https://github.com/mapbox/pixelmatch
