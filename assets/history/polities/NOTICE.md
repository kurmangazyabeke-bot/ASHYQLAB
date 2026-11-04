# Historical regional geodata

Derived from **André Ourednik / historical-basemaps**, revision 4b5039e50d8d2464b065bd76ad6086cd4597108d.

Upstream: https://github.com/aourednik/historical-basemaps

License: GNU General Public License v3.0; full text in LICENSE. These adapted geodata remain under GPL-3.0. The independent application code is not copied from upstream.

Changes by AshyqLab, November 2026: extract longitude 44–90° E / latitude 37–58° N; clip polygon rings to this regional rectangle; round coordinates to five decimal places; retain polity name, authority and border-precision metadata. The reproducible transformation is scripts/build-historical-boundaries.mjs. Original pinned URLs are recorded in every file and index.json.

These are discrete historical reconstructions for world/continental scales, not surveyed annual borders. The app shows the actual snapshot year and never interpolates invented borders. Named and unnamed regions are preserved; absence of a named state is not evidence of absence of settlement.
