/* Astrology O'Clock: the caller for the Swiss Ephemeris chart worker.
   Copyright (C) 2026 Astrology O'Clock. Free software under the GNU Affero General Public License, version 3 or later
   (https://www.gnu.org/licenses/agpl-3.0.html). No warranty. Source: see the "Source code" link in the site footer.

   AOC.swiss.positions({ utcMs, lat, lon, system, known }) starts the worker on first use (it downloads Swiss Ephemeris,
   about 5 MB, once) and resolves with the worker's plain numbers. Nothing is loaded until a visitor chooses it. */
(function () {
  const A = window.AOC = window.AOC || {};
  let worker = null, seq = 0; const waiting = new Map();
  function start() {
    if (worker) return worker;
    worker = new Worker('/js/swiss-worker.mjs?v=1', { type: 'module' });
    worker.onmessage = e => { const w = waiting.get(e.data.id); if (!w) return; waiting.delete(e.data.id); clearTimeout(w.timer); e.data.ok ? w.resolve(e.data) : w.reject(new Error(e.data.error)); };
    worker.onerror = e => { waiting.forEach(w => { clearTimeout(w.timer); w.reject(new Error(e.message || 'Swiss Ephemeris could not load')); }); waiting.clear(); worker = null; };
    return worker;
  }
  A.swiss = {
    positions(req) {
      return new Promise((resolve, reject) => {
        let w; try { w = start(); } catch (e) { return reject(e); }
        const id = ++seq, timer = setTimeout(() => { waiting.delete(id); reject(new Error('Swiss Ephemeris took too long to load')); }, 60000);
        waiting.set(id, { resolve, reject, timer });
        w.postMessage(Object.assign({ id }, req));
      });
    },
  };
})();
