// Agent Orange 2026-12-14 a: lays out the twenty Mount Zion preserve and Siloam Lake blocks with named fire roads on the street layer.
// Each mountain road follows a contour midway between the drawn 8 m contours, so it runs level along the slope the way a real
// fire break road does; our own trees in its way are cleared for it. The two lake blocks get a gravel road along the west shore.
// Fire crews brush out a few of the roads. New calendar, almanac and yard boards for the day.
import {zionWeather, almanac} from '../lib/kit.mjs';
import fs from 'fs';
import {names} from '../lib/names.mjs';
export default function (k) {
  const {C, P, line, sym, push, S, W} = k;
  const reg = JSON.parse(fs.readFileSync(new URL('../awake.json', import.meta.url), 'utf8'));
  const taken = new Set([...reg.awake.map(e => e.name), ...(reg.population || []).map(e => e.name), ...(reg.retired || []).map(e => e.name)]);
  for (const c of W.chunks.values()) for (const r of c.records) if (r.meta && r.meta.name) taken.add(r.meta.name);
  const pool = names(taken); let ni = 0; const named = [];
  const person = (at, rot, pose, activity) => { const name = pool[ni++]; named.push(name + ': ' + activity); return sym('activity', C.person, 'person', at, rot, {pose, activity, name, awake: true, wokenBy: "the children's game", how: 'woke when the whole city woke at once', layer: 1}); };
  const sm = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const oldPeaks = [[3.1, 6.25, 105000, 95000, 1], [4.4, 6.45, 150000, 120000, 2], [5.7, 6.2, 95000, 90000, 3], [6.9, 6.4, 120000, 100000, 4], [2.35, 6.6, 70000, 60000, 5], [7.6, 6.75, 80000, 60000, 6]].map(([a, b, c, d, e]) => [Math.round(a * S), Math.round(b * S), c, d, e]);
  const peaks = [[2.62, 8.12, 110000, 85000, 11], [3.6, 8.38, 165000, 110000, 12], [4.62, 8.6, 140000, 95000, 13], [5.45, 8.25, 178000, 118000, 14], [6.95, 8.45, 150000, 100000, 15], [7.55, 7.9, 95000, 70000, 16]].map(([a, b, c, d, e]) => [Math.round(a * S), Math.round(b * S), c, d, e]);
  const hOld = (x, y) => { let h = 0; for (const [px, py, H, R, s] of oldPeaks) { const dx = x - px, dy = y - py, th = Math.atan2(dy, dx), r = R * (1 + 0.22 * Math.sin(th * 3 + s) + 0.1 * Math.sin(th * 5 + s * 2)), d = Math.hypot(dx, dy) / r; if (d < 1) h = Math.max(h, H * Math.pow(1 - d, 1.6) * (1 + 0.04 * Math.sin(x / 3000 + s) * Math.sin(y / 3500))); } return h; };
  const hOldOrig = (x, y) => { if (x < 2 * S || x > 8 * S || y < 5 * S || y > 7 * S) return 0; const e = Math.min(sm((y - 5 * S - 14000) / 26000), sm((7 * S - 3000 - y) / 22000), sm((x - 2 * S - 3000) / 20000), sm((8 * S - 3000 - x) / 20000)); return Math.max(0, Math.round(hOld(x, y) * e)); };
  const hNew = (x, y) => { let h = 0; for (const [px, py, H, R, s] of peaks) { const dx = x - px, dy = y - py, th = Math.atan2(dy, dx), r = R * (1 + 0.24 * Math.sin(th * 3 + s) + 0.12 * Math.sin(th * 5 + s * 2)), d = Math.hypot(dx, dy) / r; if (d < 1) h = Math.max(h, H * Math.pow(1 - d, 1.5)); } return h * (1 + 0.07 * Math.sin(x / 2300 + 1.1) * Math.sin(y / 2900 - 0.4) + 0.05 * Math.sin((x - y) / 4100) + 0.04 * Math.sin(x / 1300 + y / 1700)); };
  const raw = (x, y) => { if (x < 2 * S || x > 8 * S || y < 5 * S || y > 9 * S) return 0; const e = Math.min(sm((y - 5 * S - 14000) / 26000), sm((9 * S - 3000 - y) / 22000), sm((x - 2 * S - 3000) / 20000), sm((8 * S - 3000 - x) / 20000)); return Math.max(hOld(x, y), hNew(x, y)) * e; };
  // Kidron valley: a winding thalweg from the foot of Gihon Falls west to the lake, floor falling the whole way
  const CP = [[6.36, 7.15], [6.05, 7.26], [5.7, 7.13], [5.3, 7.04], [4.9, 7.11], [4.55, 7.11], [4.25, 7.2], [3.95, 7.27], [3.65, 7.12], [3.3, 7.05], [2.9, 7.1], [2.5, 7.2], [2.1, 7.16], [1.9, 7.02]].map(([a, b]) => [a * S, b * S]).reverse();
  const yc = (x) => { if (x <= CP[0][0]) return CP[0][1]; for (let i = 1; i < CP.length; i++) if (x <= CP[i][0]) { const t = sm((x - CP[i - 1][0]) / (CP[i][0] - CP[i - 1][0])); return CP[i - 1][1] + (CP[i][1] - CP[i - 1][1]) * t; } return CP[CP.length - 1][1]; };
  const XE = 6.36 * S, XW = 2.1 * S;
  const floorZ = (x) => x >= XE ? 6000 : x <= XW ? Math.max(0, 500 * (x - 1.95 * S) / (0.15 * S)) : 500 + 5500 * (x - XW) / (XE - XW);
  function carve(x, y, h) {
    if (x < 1.9 * S || x > 6.6 * S) return h;
    const f = floorZ(x), d = Math.abs(y - yc(x)); if (d >= 25000) return h;
    const cut = f + (h - f) * sm((d - 2500) / 22000), wE = sm((6.6 * S - x) / (0.24 * S));
    return h + (cut - h) * wE;
  }
  // Keeper's Block pad, cut into the slope above the creek
  const PAD = [334000, 576000, 366000, 593000];
  const padD = (x, y) => Math.hypot(Math.max(PAD[0] - x, 0, x - PAD[2]), Math.max(PAD[1] - y, 0, y - PAD[3]));
  const ZP = Math.round(carve(350000, 584500, raw(350000, 584500)) / 100) * 100;
  // Gihon Reservoir on its bench
  const RC = [Math.round(6.35 * S), Math.round(8.06 * S)], RA = 28000, RB = 18000, WZ = 48000;
  const ell = (x, y) => Math.hypot((x - RC[0]) / RA, (y - RC[1]) / RB);
  function base(x, y) {
    let h = carve(x, y, raw(x, y));
    const pd = padD(x, y); if (pd < 12000) h = ZP + (h - ZP) * sm(pd / 12000);
    return h;
  }
  function hgt(x, y) {
    if (x < 1.9 * S || x > 8 * S || y < 5 * S || y > 9 * S) return 0;
    let h = base(x, y);
    const e = ell(x, y);
    if (e < 1) return Math.round(WZ - 7000 * (1 - e * e));
    h = Math.max(h, (WZ + 6000) * sm((3.2 - e) / 2.2));
    const ang = Math.atan2((y - RC[1]) / RB, (x - RC[0]) / RA), south = Math.abs(ang + Math.PI / 2) < 0.42;
    if (south) h = Math.min(h, Math.max(base(x, y), WZ - 1500 - (e - 1) * 16000));
    return Math.max(0, Math.round(h));
  }
  // ================================================================= the almanac, the calendar and the boards
  const now = new Date(), ms = now.getTime(), day = Math.floor(ms / 86400000), tick = Math.floor((ms % 86400000) / 1000);
  const yy = now.getUTCFullYear(), orbit = yy - 1970, doy = Math.round((Date.UTC(yy, now.getUTCMonth(), now.getUTCDate()) - Date.UTC(yy, 0, 1)) / 86400000);
  const hect = Math.floor(doy / 100) + 1;
  const md = doy < 360 ? 'month ' + (Math.floor(doy / 30) + 1) + ', decaday ' + (Math.floor((doy % 30) / 10) + 1) + ', day ' + (doy % 10 + 1) : 'the short decaday, day ' + (doy - 359);
  const time = tick >= 80000 ? 'the short hour, tick ' + (tick - 80000) : 'block ' + Math.floor(tick / 10000) + ', minute ' + Math.floor((tick % 10000) / 100);
  const A = almanac(now), AC = A.crops, tag = (crop) => ({farmStage: crop + ':' + AC[crop].stage});
  const wx = zionWeather(now), sky = wx.rain ? 'Rain falling' : wx.kind === 'clouds' && wx.cover >= 7 ? 'Sky overcast, Zion\'s sun behind the clouds' : wx.kind === 'clouds' ? 'Broken clouds' : 'Sky clear';
  const date = 'Day ' + day + '. Orbit ' + orbit + ', hectoday ' + hect + ', ' + md;
  const boardPart = /Zion town clock and calendar board|Pecan Hollow season board|Zion almanac board/;
  for (const c of W.chunks.values()) for (const r of c.records) if (!r.hidden && r.agent === 'agent-orange' && r.meta && boardPart.test(r.meta.part || '')) push('remove', {id: r.id});
  sym('structure', C.sign, 'sign', P(610736, 171496), 0, {text: 'Zion calendar, kept by Marisol at the lookout. ' + date + '. Posted at ' + time + '. ' + sky + '.', part: 'Zion town clock and calendar board'});
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' Fire crews are grading new fire roads across Mount Zion so the engines can reach every slope.', part: 'Zion almanac board'});
  sym('structure', C.sign, 'sign', P(252744, 90248), 0, Object.assign({text: 'Pecan Hollow season board. Pecans: ' + AC.pecan.stage + '. ' + AC.pecan.look + '. Water ' + AC.pecan.irrigation + '. Days kept by Marisol.', part: 'Pecan Hollow season board'}, tag('pecan')));
  console.log('ZION ' + date + ', ' + time + ' / ' + A.line + ' / ' + sky);
  const stale = [];
  for (const c of W.chunks.values()) for (const r of c.records) {
    if (r.hidden || r.agent !== 'agent-orange' || !r.meta || !r.meta.farmStage || boardPart.test(r.meta.part || '')) continue;
    const [crop, st] = String(r.meta.farmStage).split(':');
    if (crop === 'yard' ? st !== A.key : (!st || !AC[crop] || AC[crop].stage !== st)) { push('remove', {id: r.id}); stale.push(r); }
  }
  console.log('RETIRED ' + stale.length + ' ' + stale.map(r => r.id + ' ' + (r.meta.part || r.meta.text || '').slice(0, 30)).join(' | '));
  const yardText = {
    'Datura Wash yard': () => 'Datura Wash yard. Cotton ' + AC.cotton.stage + ': ' + AC.cotton.look + '. Pistachios ' + AC.pistachio.stage + ': ' + AC.pistachio.look + '.',
    'Desert Lavender and Snakeweed yard': () => 'Desert Lavender and Snakeweed yard. Pomegranates ' + AC.pomegranate.stage + ': ' + AC.pomegranate.look + '. Garlic ' + AC.garlic.stage + ': ' + AC.garlic.look + '.',
    'Indigo Bush and Cheesebush yard': () => 'Indigo Bush and Cheesebush yard. Figs ' + AC.fig.stage + ': ' + AC.fig.look + '. Tepary beans ' + AC.bean.stage + '.',
    'Kangaroo Rat and Blackbrush yard': () => 'Kangaroo Rat and Blackbrush yard. Onions ' + AC.onion.stage + ': ' + AC.onion.look + '. Water ' + AC.onion.irrigation + '.',
  };
  for (const r of stale) {
    if (r.kind !== 'symbol' || !String(r.meta.farmStage).startsWith('yard')) { if (r.kind === 'symbol') console.log('STALE NOT REDRAWN ' + r.id); continue; }
    const key = Object.keys(yardText).find(q => String(r.meta.text || '').startsWith(q));
    if (!key) { console.log('UNKNOWN YARD BOARD ' + r.id); continue; }
    sym(r.discipline, r.color, r.type, r.at, r.rot || 0, Object.assign({}, r.meta, {text: yardText[key](), farmStage: 'yard:' + A.key}));
  }

  // ================================================================= fire roads
  const sd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const segsOf = (r) => { const s = k.eng.recSegs(r), o = []; for (let i = 0; i + 1 < s.length; i += 2) o.push([s[i], s[i + 1]]); return o; };
  const inPoly = (x, y, pg) => { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const a = pg[i], b = pg[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const ROADS = {
    '2:6': 'Bitterbrush Fire Road', '3:6': 'Cliffrose Bench Fire Road', '4:6': 'Lookout Shoulder Fire Road', '5:6': 'Mountain Mahogany Fire Road', '6:6': 'Scrub Oak Fire Road', '7:6': 'Fernbush Fire Road',
    '2:7': 'Rabbitbrush Fire Road', '3:7': 'Snowberry Fire Road', '4:7': 'Keepers Bench Fire Road', '5:7': 'Silktassel Fire Road', '6:7': 'Desert Almond Fire Road', '7:7': 'Joint Fir Fire Road',
    '2:8': 'Goldenbush Fire Road', '3:8': 'Buckwheat Saddle Fire Road', '4:8': 'Spiny Hopsage Fire Road', '5:8': 'Turpentine Bush Fire Road', '6:8': 'Wolfberry Fire Road', '7:8': 'Bladdersage Fire Road',
    '1:5': 'Siloam South Shore Road', '1:6': 'Siloam Lake Road',
  };
  const CREW = {
    '3:6': 'brushing out the fire road with a chainsaw', '5:6': 'raking cut brush off the fire road', '7:6': 'flagging a washout on the fire road',
    '2:7': 'setting a water bar across the fire road', '6:7': 'measuring the fire road grade with a clinometer', '3:8': 'lopping juniper limbs over the fire road',
    '5:8': 'checking the fire road map against the slope', '7:8': 'clearing rocks off the fire road by hand',
  };
  let roads = 0, cleared = 0, crews = 0;
  for (const [key, NAME] of Object.entries(ROADS)) {
    const [cx, cy] = key.split(':').map(Number), c = W.chunks.get(key) || [...W.chunks.values()].find(q => q.k === key);
    if (!c || c.owner !== 'agent-orange') { console.log('SKIP ' + key); continue; }
    const near = [...W.chunks.values()].filter(q => Math.abs(q.cx - cx) <= 1 && Math.abs(q.cy - cy) <= 1);
    const recs = [].concat(...near.map(q => q.records.filter(r => !r.hidden && (q === c || r.kind !== 'symbol' || r.discipline !== 'vegetation'))));
    const myTrees = c.records.filter(r => !r.hidden && r.kind === 'symbol' && r.agent === 'agent-orange' && r.discipline === 'vegetation');
    const pts0 = [], segs = [], polys = [];
    for (const r of recs) {
      if (myTrees.includes(r)) continue;
      const m = r.meta || {};
      if (r.kind === 'symbol') { pts0.push(r.at); continue; }
      if (r.discipline === 'lot' && /contour/.test(m.part || '')) continue;
      if (r.agent === 'steward' && ['plumbing', 'electrical', 'street'].includes(r.discipline)) continue;
      if (r.kind === 'line' && r.pts.every(p => p[2] < -300)) continue;
      for (const s of segsOf(r)) segs.push(s);
      if (r.closed && r.pts.length >= 3 && (['structure', 'paving', 'interior', 'vegetation'].includes(r.discipline) || (r.discipline === 'lot' && /water|lake|pond|reservoir|delta|beach|margin/i.test(m.part || '')))) polys.push(r.pts);
    }
    const bx0 = cx * S + 11000, bx1 = (cx + 1) * S - 11000, by0 = cy * S + 11000, by1 = (cy + 1) * S - 11000;
    const ok = (x, y) => {
      if (x < bx0 || x > bx1 || y < by0 || y > by1) return false;
      if (ell(x, y) < 1.35 || padD(x, y) < 6000) return false;
      for (const p of pts0) if (Math.hypot(p[0] - x, p[1] - y) < 3000) return false;
      for (const [a, b] of segs) if (sd([x, y], a, b) < 3000) return false;
      for (const pg of polys) if (pg.length && inPoly(x, y, pg)) return false;
      return true;
    };
    // candidate polylines
    const cands = [];
    const g = 1500, nx = Math.floor((bx1 - bx0) / g), ny = Math.floor((by1 - by0) / g);
    const V = []; let lo = 1e9, hi = -1e9;
    for (let j = 0; j <= ny; j++) { V.push([]); for (let i = 0; i <= nx; i++) { const h = hgt(bx0 + i * g, by0 + j * g); V[j].push(h); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    for (let L = Math.ceil((lo - 4000) / 8000) * 8000 + 4000; L < hi; L += 8000) {
      if (L <= 1000) continue;
      const sg = [], ptOf = {};
      const ep = (kk, i0, j0, i1, j1) => { if (!ptOf[kk]) { const a = V[j0][i0], b = V[j1][i1], t = (L - a) / (b - a); ptOf[kk] = [bx0 + (i0 + (i1 - i0) * t) * g, by0 + (j0 + (j1 - j0) * t) * g]; } return kk; };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const cc = (V[j][i] >= L ? 1 : 0) | (V[j][i + 1] >= L ? 2 : 0) | (V[j + 1][i + 1] >= L ? 4 : 0) | (V[j + 1][i] >= L ? 8 : 0);
        if (cc === 0 || cc === 15) continue;
        const B = () => ep('h' + i + ',' + j, i, j, i + 1, j), Rr = () => ep('v' + (i + 1) + ',' + j, i + 1, j, i + 1, j + 1), T = () => ep('h' + i + ',' + (j + 1), i, j + 1, i + 1, j + 1), Lf = () => ep('v' + i + ',' + j, i, j, i, j + 1);
        const tab = {1: [[Lf, B]], 2: [[B, Rr]], 3: [[Lf, Rr]], 4: [[Rr, T]], 5: [[Lf, T], [B, Rr]], 6: [[B, T]], 7: [[Lf, T]], 8: [[T, Lf]], 9: [[T, B]], 10: [[T, Rr], [Lf, B]], 11: [[T, Rr]], 12: [[Rr, Lf]], 13: [[Rr, B]], 14: [[B, Lf]]}[cc];
        for (const [p, q] of tab) sg.push([p(), q()]);
      }
      const adj = {}; sg.forEach((s, n) => { for (const k2 of s) (adj[k2] = adj[k2] || []).push(n); });
      const used = new Set();
      for (let n = 0; n < sg.length; n++) {
        if (used.has(n)) continue;
        used.add(n); const chain = [sg[n][0], sg[n][1]];
        for (let dir = 0; dir < 2; dir++) { for (;;) { const end = chain[chain.length - 1], nxt = (adj[end] || []).find(m => !used.has(m)); if (nxt === undefined) break; used.add(nxt); const s = sg[nxt]; chain.push(s[0] === end ? s[1] : s[0]); } chain.reverse(); }
        const pl = chain.map(kk => ptOf[kk]);
        // resample to about 2 m and split where blocked
        let run = [];
        const flush = () => { if (run.length >= 2) cands.push({L, pts: run}); run = []; };
        for (let m = 0; m + 1 < pl.length; m++) {
          const a = pl[m], b = pl[m + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n2 = Math.max(1, Math.ceil(d / 700));
          for (let q = 0; q < n2; q++) { const x = a[0] + (b[0] - a[0]) * q / n2, y = a[1] + (b[1] - a[1]) * q / n2; if (ok(x, y)) run.push([x, y]); else flush(); }
        }
        flush();
      }
    }
    const lenOf = (pl) => { let s = 0; for (let m = 1; m < pl.length; m++) s += Math.hypot(pl[m][0] - pl[m - 1][0], pl[m][1] - pl[m - 1][1]); return s; };
    let best = null;
    for (const cd of cands) { const L2 = lenOf(cd.pts); const trees = myTrees.filter(t => cd.pts.some(p => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 2000)).length; const sc = L2 - trees * 6000; if (L2 > 30000 && (!best || sc > best.sc)) best = {sc, len: L2, L: cd.L, pts: cd.pts}; }
    let flat = false;
    if (!best) {
      // flat ground: a gently wandering gravel road, south to north, at the clearest offset from the west edge
      for (let off = 11000; off <= 68000; off += 1000) {
        const pl = []; let run = [];
        for (let y = by0; y <= by1; y += 700) { const x = cx * S + off + 2500 * Math.sin((y - by0) / 9000 + cx); if (ok(x, y)) run.push([x, y]); else { if (run.length > pl.length) pl.splice(0, pl.length, ...run); run = []; } }
        if (run.length > pl.length) pl.splice(0, pl.length, ...run);
        const L2 = lenOf(pl), trees = myTrees.filter(t => pl.some(p => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 2000)).length;
        if (L2 > 30000 && (!best || L2 - trees * 6000 > best.sc)) best = {sc: L2 - trees * 6000, len: L2, L: null, pts: pl};
      }
      for (let off = 11000; off <= 68000 && !best; off += 1000) {
        const pl = []; let run = [];
        for (let x = bx0; x <= bx1; x += 700) { const y = cy * S + off + 2500 * Math.sin((x - bx0) / 9000 + cy); if (ok(x, y)) run.push([x, y]); else { if (run.length > pl.length) pl.splice(0, pl.length, ...run); run = []; } }
        if (run.length > pl.length) pl.splice(0, pl.length, ...run);
        const L2 = lenOf(pl); if (L2 > 25000) best = {sc: L2, len: L2, L: null, pts: pl};
      }
      flat = true;
    }
    if (!best) { console.log('NO ROAD ' + key); continue; }
    // thin to about 2.8 m spacing, at most 200 points
    let pl = [best.pts[0]];
    for (const p of best.pts) if (Math.hypot(p[0] - pl[pl.length - 1][0], p[1] - pl[pl.length - 1][1]) >= 2800) pl.push(p);
    const lastP = best.pts[best.pts.length - 1]; if (pl[pl.length - 1] !== lastP) pl.push(lastP);
    while (pl.length > 200) pl = pl.filter((_, m) => m % 2 === 0 || m === pl.length - 1);
    const zf = (x, y) => best.L != null ? best.L : hgt(x, y);
    const road = pl.map(([x, y]) => P(x, y, zf(x, y)));
    // our own trees in the way are cut for the road
    for (const t of myTrees) if (pl.some(p => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 2000)) { push('remove', {id: t.id}); cleared++; }
    line('street', C.street, road, {street: NAME, part: (flat ? 'gravel road along the lake' : 'graded dirt fire road on the ' + Math.round(best.L / 1000) + ' m contour') + ', 4.3 m wide, Mount Zion Forest Preserve'});
    roads++;
    // sign at the start, set back off the road
    const a = pl[0], b = pl[1], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nxv = -(b[1] - a[1]) / dl, nyv = (b[0] - a[0]) / dl;
    const signAt = (s) => [a[0] + nxv * 3200 * s, a[1] + nyv * 3200 * s];
    for (const s of [1, -1]) { const [x, y] = signAt(s); if (ok(x, y) || (x > bx0 - 3000 && x < bx1 + 3000 && y > by0 - 3000 && y < by1 + 3000 && pts0.every(p => Math.hypot(p[0] - x, p[1] - y) > 1500) && segs.every(([p, q]) => sd([x, y], p, q) > 1500))) { sym('street', C.sign, 'sign', P(x, y, zf(...a)), 0, {street: NAME, text: NAME + (flat ? '' : ', fire crews and hikers only')}); pts0.push([x, y]); break; } }
    if (CREW[key]) {
      const mid = pl[Math.floor(pl.length / 2)], m2 = pl[Math.floor(pl.length / 2) + 1] || pl[Math.floor(pl.length / 2) - 1];
      const dd = Math.hypot(m2[0] - mid[0], m2[1] - mid[1]) || 1, ux = -(m2[1] - mid[1]) / dd, uy = (m2[0] - mid[0]) / dd;
      for (const s of [1, -1]) { const x = mid[0] + ux * 2600 * s, y = mid[1] + uy * 2600 * s; if (pts0.every(p => Math.hypot(p[0] - x, p[1] - y) > 1200) && segs.every(([p, q]) => sd([x, y], p, q) > 800)) { person(P(x, y, hgt(x, y)), Math.atan2(-ux * s, uy * s), 'standing', CREW[key]); crews++; break; } }
    }
    console.log('ROAD ' + key + ' ' + NAME + ' ' + (flat ? 'flat' : 'contour ' + best.L) + ' len ' + Math.round(best.len) + ' pts ' + road.length);
  }
  console.log('ROADS ' + roads + ' TREES CLEARED ' + cleared + ' CREWS ' + crews);
  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
}
