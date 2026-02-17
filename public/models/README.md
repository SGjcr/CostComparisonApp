# 3D models

Place GLB/GLTF files here. Paths are set in `constants.ts` (`modelPath` on each treatment part). If a file is missing or `modelPath` is unset, the app falls back to placeholder geometry.

**Current mapping:**

| Part (tab)   | Model file                 |
|--------------|----------------------------|
| Clarifier    | `futuristic_building.glb`  |
| Aeration     | `asia_building.glb`        |
| UV           | *(placeholder)*            |
| Scrubber     | *(placeholder)*            |

To use different files, edit `modelPath` in `constants.ts` for each part.
