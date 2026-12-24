# Astrology O'Clock: Swiss Ephemeris chart worker

This is the part of [astrologyoclock.com](https://astrologyoclock.com) that uses Swiss Ephemeris. Visitors to the birth chart calculator can choose "Swiss Ephemeris" under "Calculated with", and this code works out the positions in their browser. Nothing is sent to a server.

## What's here

| File | What it does |
|---|---|
| `js/swiss-worker.mjs` | A web worker. Takes a birth instant, a place and a house system; returns planet longitudes and speeds, the Ascendant, the Midheaven and twelve house cusps. |
| `js/swiss.js` | Starts the worker the first time it's needed and passes messages to and from it. |
| `vendor/swe3-3.2.0/` | [swe3wasm](https://github.com/aloistr/swe3wasm) 3.2.0, unmodified: Swiss Ephemeris 3.02 compiled to WebAssembly by Astrodienst AG. |

## Message format

In: `{ id, utcMs, lat, lon, system, known }`. `utcMs` is the birth instant in milliseconds since 1970 UTC, `lon` is positive east, `system` is `placidus`, `whole`, `equal` or `regiomontanus`, and `known` says whether the birth time is known.

Out: `{ id, ok, planets: [{ name, lon, speed }], asc, mc, cusps, system, version }`. Without a birth time there are no houses; `moonAround` gives the Moon's longitude twelve hours either side instead. Near the poles, where Placidus fails, the worker returns whole sign houses and says so in `system`.

## Running it

Serve the folder over HTTP (module workers and WebAssembly don't load from `file://`), keep the `js/` and `vendor/` paths at the site root, and call:

```js
const r = await AOC.swiss.positions({ utcMs: Date.UTC(1990, 2, 20, 14, 30), lat: 51.5, lon: -0.13, system: 'placidus', known: true });
```

## Licence

The files in `js/` are free software under the GNU Affero General Public License, version 3 or later. See `LICENSE`.

Swiss Ephemeris is used under the AGPL option of its dual licence. Its copyright and licence notice is in `vendor/swe3-3.2.0/LICENSE` and must stay with every copy.

There is no warranty. Astrology is for reflection and fun.
