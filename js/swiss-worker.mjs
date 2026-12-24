/* Astrology O'Clock: Swiss Ephemeris chart worker.
   Copyright (C) 2026 Astrology O'Clock. This file is free software: you can redistribute it and/or modify it
   under the terms of the GNU Affero General Public License, version 3 or later (https://www.gnu.org/licenses/agpl-3.0.html).
   It comes with no warranty. Source: see the "Source code" link in the site footer.

   It runs Swiss Ephemeris (swe3wasm, by Astrodienst AG; see /vendor/swe3-3.2.0/LICENSE) in a web worker of its own.
   A message in:  { id, utcMs, lat, lon, system, known }   (utcMs: the birth instant; lon east positive)
   A message out: { id, ok, planets: [{ name, lon, speed }], asc, mc, cusps: [12], system, moonAround: [lon, lon], version }
   or             { id, ok: false, error }
   Only numbers go in and only numbers come out. */
import initSwe3 from '/vendor/swe3-3.2.0/swe3wasm.mjs';

const ready = initSwe3();
const NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const HSYS = { placidus: 'P', whole: 'W', equal: 'E', regiomontanus: 'R' };
const jd = ms => ms / 86400000 + 2440587.5;   // Julian day in Universal Time

self.onmessage = async e => {
  const { id, utcMs, lat, lon, system, known } = e.data || {};
  try {
    const swe = await ready, t = jd(utcMs);
    const bodies = [swe.SE_SUN, swe.SE_MOON, swe.SE_MERCURY, swe.SE_VENUS, swe.SE_MARS, swe.SE_JUPITER, swe.SE_SATURN, swe.SE_URANUS, swe.SE_NEPTUNE, swe.SE_PLUTO];
    const at = (tjd, ipl) => { const r = swe.calc_ut(tjd, ipl); if (r.retflag === swe.ERR) throw new Error(r.serr || 'calculation failed'); return r.xx; };
    const planets = bodies.map((ipl, i) => { const xx = at(t, ipl); return { name: NAMES[i], lon: xx[0], speed: xx[3] }; });
    const out = { id, ok: true, planets, version: typeof swe.version === 'function' ? swe.version() : '' };
    if (known && lat != null && lon != null) {
      let sys = HSYS[system] ? system : 'placidus';
      let h = swe.houses(t, lat, lon, HSYS[sys]);
      if (h.retflag === swe.ERR) { sys = 'whole'; h = swe.houses(t, lat, lon, 'W'); }   // Placidus fails near the poles: whole sign, as the site does
      out.asc = h.ascmc[swe.SE_ASC]; out.mc = h.ascmc[swe.SE_MC]; out.system = sys;
      out.cusps = Array.from({ length: 12 }, (_, i) => h.cusps[i + 1]);
    } else {
      out.moonAround = [at(t - 0.5, swe.SE_MOON)[0], at(t + 0.5, swe.SE_MOON)[0]];   // did the Moon change sign that day?
    }
    self.postMessage(out);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
};
