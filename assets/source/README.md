# Supplied image source

`roadtrip-suv.jpg` is the user-supplied 736 × 920 photo. It is retained as a source asset and is **not** associated with any vehicle in the mock fleet. `pnpm images:build` emits AVIF and WebP variants at 640 px and the native 736 px width; larger requested widths are skipped rather than upscaled. Derived files and a small blur-data URL are written to `public/images/roadtrip-suv/`.
