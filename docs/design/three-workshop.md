# Three.js workshop, second iteration

The November 2026 revision restores a real Three.js scene while carrying forward the approved 2D room's warm timber, tool wall, shelf detail, foliage and lighting. It intentionally combines architectural surface textures with modeled objects. The original conceptual artwork is not a photograph of Nick's real workshop.

## Composition and assets

- The five stations remain Watchpoint, Somethings, Recollect AI, Better Saunum and Guitar Rudiments. Real product captures, their aspect ratios and full-image links are retained. Recollect and Saunum retain the approved interactive sample illustrations, including 78°F with the heater off.
- The original `nicks-workshop.webp` supplies two UV crops containing only environmental details: the shelf and the tools above the devices. No project screen is baked into those architectural surfaces. Geometry supplies the bench, cabinets, lower storage, stool, rug, window, lamp, plants, selected foreground tools, devices, guitar, strings and fan.
- Timber uses Poly Haven **Wood Table Worn**, by Dimitrios Savva and Rico Cilliers. Source: https://polyhaven.com/a/wood_table_worn. License: CC0, https://polyhaven.com/license. The 1K diffuse, OpenGL normal and roughness JPGs are stored locally as `client/public/images/workshop/materials/worn-*.jpg`; no runtime third-party fetch is required. The renderer assigns world-scale UVs to prevent grain stretching on long beams.
- Product provenance remains in `workshop-product-assets.md`. No new product screenshots were generated.

## Interaction and rendering

Native document scrolling drives a perspective camera with six stops. Ray picking and projected, keyboard-accessible labels select the same stations. A slight pointer-driven camera offset reveals spatial depth on desktop. A stationary HTML panel preserves readable copy and interaction controls; mobile and short landscape measure a separate available canvas area.

The scene is loaded as a separate bundle. The image-based room remains a loading and WebGL failure fallback. Rendering stops when the scene is offscreen or the document is hidden. Pause/reduced motion changes camera poses instantly, stops parallax, steam, fan and string animation, and leaves every control usable. Audio remains an explicit action.

Static environmental geometry is batched by material; DPR is limited and shadows use one cached shadow map. Textures, geometries, materials, listeners and animation frames are released on unmount or context loss. Assets and shaders complete before the ready scene replaces the fallback.

## Verification

Desktop and 390×844 phone views were inspected. Somethings image switching, Recollect flipping, fan on/off, explicit guitar strum, and motion pause were exercised. Compact 320×568 uses a scrollable story panel. The 844×390 landscape layout keeps the scene left and story right. Project hotspots and the native project-list exit were checked. Required repository checks: TypeScript, the existing test suite and production build.

## December landing-page audit

The three highest-impact changes keep the existing room and five stations:

1. The first screen names Nick’s roles at Collect Software and Somethings, with an explicit “Explore the workbench” action. The project-list exit remains visible.
2. Phones use a labelled native selector listing every station, with previous/next controls and a final exit to all projects. Desktop keeps the named station strip; the room labels use simpler framing. Keyboard focus follows the visible navigation across station changes and responsive breakpoints.
3. Compact mobile project panels give the scene more room. Project titles link to the product or story, screenshot links remain available, and demo controls stay beside concise descriptions. The measured introduction and console sizes reserve scene space; short screens retain overflow scrolling when needed.

Verified the shared HTML controls and image fallback at desktop, 390×844, 320×568 and 844×390. Checked primary-action keyboard activation, responsive focus transfer, project-list exit, fan toggle, flashcard flip, and pause behavior. Chrome reported WebGL disabled during this audit, so the unchanged Three.js renderer could not be visually reverified in this session. TypeScript, the 12-test suite and production build pass.
