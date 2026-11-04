# Physical relief background

Made with Natural Earth: **Natural Earth II with Shaded Relief and Water**, 1:50m, version 3.2.0.

- [Dataset description](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/)
- [Source archive](https://naciscdn.org/naturalearth/50m/raster/NE2_50M_SR_W.zip)
- [Terms: public domain](https://www.naturalearthdata.com/about/terms-of-use/)
- Primary Natural Earth authors: Tom Patterson and Nathaniel Vaughn Kelso, with contributors.

`terrain-relief.jpg` is a regional reprojection of the source GeoTIFF. `terrain-night.jpg` adds a display palette for the dark atlas. No geographic features were generated with AI. The JPEGs use the same Albers projection as the map vectors. Their world-coordinate frame is **x −500, y −350, width 2100, height 1350**, with 3360 × 2160 pixels.

The source is an idealized physical backdrop. It does not model historical shoreline changes, land-cover changes or a particular ancient year. Political boundaries and settlement histories are separate temporal vector layers.

Source hash, projection and processing metadata are in [terrain-metadata.json](terrain-metadata.json). Rebuild using `scripts/build-history-terrain.mjs` and a local Sharp installation. The original GeoTIFF and world file belong under `test-results/history/terrain-source/extracted/NE2_50M_SR_W/`; source archives and extracted originals are development caches and are not runtime dependencies.
