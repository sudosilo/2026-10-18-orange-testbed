// Agent Orange 2026-12-28 a: highway stage 1 onto 18,7 and stage 2 materials there (Sunrise Pass Highway Asphalt Plant: cold feed bins, drum mixer,
// baghouse, binder tanks, hot mix silos, truck scale). Stage 5 on 15,5: culvert 2 joints 4 to 6 set. Deepens 17,7 and 16,6.
import {zionWeather, almanac} from '../lib/kit.mjs';
import fs from 'fs';
import {names} from '../lib/names.mjs';
export default function (k) {

  const {C, P, line, sym, hatch, rect, circ, arc, vface, eng, W} = k;
  const reg = JSON.parse(fs.readFileSync(new URL('../awake.json', import.meta.url), 'utf8'));
  const taken = new Set([...reg.awake.map(e => e.name), ...(reg.population || []).map(e => e.name), ...(reg.retired || []).map(e => e.name)]);
  const pool = names(taken); let ni = 0; const named = [];
  const person = (at, rot, pose, activity, anim) => { const name = pool[ni++]; named.push(name + ': ' + activity); return sym('activity', C.person, 'person', at, rot, Object.assign({pose, activity, name, awake: true, wokenBy: "the children's game", how: 'woke when the whole city woke at once', layer: 1}, anim ? {anim} : {})); };
  const closed = {closed: true};

  // ---------------------------------------------------------------- live city index
  const recsIn = (ck) => { const c = [...W.chunks.values()].find(c => c.k === ck); return c ? c.records.filter(r => !r.hidden) : []; };
  const segsOf = (r) => { const s = eng.recSegs(r), o = []; for (let i = 0; i + 1 < s.length; i += 2) o.push([s[i], s[i + 1]]); return o; };
  const sd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  let seed = 2812; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const siteCache = {};
  function site(ck) {
    if (siteCache[ck]) return siteCache[ck];
    const recs = recsIn(ck);
    const ppl = [], low = [], doors = [], all = [], polys = [];
    for (const r of recs) {
      if (r.kind === 'symbol') { all.push({segs: [[r.at, r.at]], z0: r.at[2], z1: r.at[2] + 300}); if (r.at[2] > -100 && r.at[2] < 600 && !(r.meta && r.meta.anim && r.meta.anim.type === 'path')) ppl.push(r.at); continue; }
      if (r.kind !== 'line') continue;
      const zs = r.pts.map(p => p[2]), sg = segsOf(r);
      all.push({segs: sg, z0: Math.min(...zs), z1: Math.max(...zs)});
      const m = r.meta || {};
      if (r.discipline === 'structure' && (m.door || /door/.test(m.part || ''))) doors.push(sg);
      if (['structure', 'paving', 'interior', 'lot'].includes(r.discipline) && Math.min(...zs) < 2200) { low.push(sg); if (r.closed && r.pts.length >= 3 && !m.wall && Math.max(...zs) > 40) polys.push(r.pts); }
    }
    const placed = [], wallUsed = [], ceilUsed = [];
    const nearLow = (x, y, m) => { for (const sg of low) for (const [a, b] of sg) if (sd([x, y], a, b) < m) return true; return false; };
    const inPoly = (x, y) => { for (const pg of polys) { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const a = pg[i], b = pg[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } if (c) return true; } return false; };
    const nearDoor = (x, y) => { for (const sg of doors) for (const [a, b] of sg) if (sd([x, y], a, b) < 1300) return true; return false; };
    function floor(room, hw, hd, isPerson) {
      const [x0, y0, x1, y1] = room, cells = [];
      for (let y = y0 + 600 + hd; y <= y1 - 600 - hd; y += 300) for (let x = x0 + 600 + hw; x <= x1 - 600 - hw; x += 300) cells.push([x, y]);
      for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      for (const [x, y] of cells) {
        if (nearDoor(x, y)) continue;
        if (inPoly(x, y) || (!isPerson && (inPoly(x - hw, y - hd) || inPoly(x + hw, y - hd) || inPoly(x + hw, y + hd) || inPoly(x - hw, y + hd)))) continue;
        let bad = false;
        for (const p of ppl) if (Math.hypot(p[0] - x, p[1] - y) < 900 + Math.max(hw, hd)) { bad = true; break; }
        if (bad) continue;
        for (const p of placed) if (Math.abs(p[0] - x) < p[2] + hw + 500 && Math.abs(p[1] - y) < p[3] + hd + 500) { bad = true; break; }
        if (bad) continue;
        const m = isPerson ? 380 : 300;
        if (nearLow(x, y, m + Math.max(hw, hd) * 0.2)) continue;
        if (!isPerson && (nearLow(x - hw, y - hd, m) || nearLow(x + hw, y - hd, m) || nearLow(x + hw, y + hd, m) || nearLow(x - hw, y + hd, m))) continue;
        if (!isPerson) {
          let thru = false; for (const sg of low) { for (const [a, b] of sg) { for (let t = 0; t <= 1; t += 0.1) { const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; if (Math.abs(px - x) < hw + 250 && Math.abs(py - y) < hd + 250) { thru = true; break; } } if (thru) break; } if (thru) break; }
          if (thru) continue;
        }
        placed.push([x, y, hw, hd]);
        if (!isPerson) polys.push([[x - hw, y - hd], [x + hw, y - hd], [x + hw, y + hd], [x - hw, y + hd]]);
        if (isPerson) ppl.push([x, y, 0]); else low.push([[[x - hw, y - hd, 0], [x + hw, y - hd, 0]], [[x + hw, y - hd, 0], [x + hw, y + hd, 0]], [[x + hw, y + hd, 0], [x - hw, y + hd, 0]], [[x - hw, y + hd, 0], [x - hw, y - hd, 0]]]);
        return [x, y];
      }
      return null;
    }
    function wallSlot(room, sides, w, z0, z1) {
      const [x0, y0, x1, y1] = room, off = 120;
      for (const s of sides) {
        const horiz = s === 'n' || s === 's', fixed = s === 'n' ? y1 - off : s === 's' ? y0 + off : s === 'e' ? x1 - off : x0 + off;
        const lo = (horiz ? x0 : y0) + 400, hi = (horiz ? x1 : y1) - 400 - w;
        const starts = []; for (let t = lo; t <= hi; t += 250) starts.push(t);
        for (let i = starts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [starts[i], starts[j]] = [starts[j], starts[i]]; }
        for (const t of starts) {
          const A = horiz ? [t, fixed] : [fixed, t], B = horiz ? [t + w, fixed] : [fixed, t + w];
          let bad = false;
          for (const u of wallUsed) if (u.s === s && u.room === room && u.t0 < t + w + 300 && t < u.t1 + 300 && u.z0 < z1 + 200 && z0 < u.z1 + 200) { bad = true; break; }
          if (bad) continue;
          for (const e of all) { if (e.z0 > z1 + 150 || e.z1 < z0 - 150) continue; for (const [a, b] of e.segs) { for (let q = 0; q <= 1.0001; q += 0.2) { const px = A[0] + (B[0] - A[0]) * q, py = A[1] + (B[1] - A[1]) * q; if (sd([px, py], a, b) < 260) { bad = true; break; } } if (bad) break; } if (bad) break; }
          if (bad) continue;
          wallUsed.push({s, room, t0: t, t1: t + w, z0, z1});
          return [A[0], A[1], B[0], B[1]];
        }
      }
      return null;
    }
    function ceilSlot(room, z) {
      const [x0, y0, x1, y1] = room, cells = [];
      for (let y = y0 + 900; y <= y1 - 900; y += 400) for (let x = x0 + 900; x <= x1 - 900; x += 400) cells.push([x, y]);
      for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      for (const [x, y] of cells) {
        let bad = false;
        for (const u of ceilUsed) if (Math.hypot(u[0] - x, u[1] - y) < 1600) { bad = true; break; }
        if (bad) continue;
        for (const e of all) { if (e.z1 < z - 500) continue; if (e.z0 > z + 300 && e.z1 > z + 300) continue; for (const [a, b] of e.segs) if (sd([x, y], a, b) < 700) { bad = true; break; } if (bad) break; }
        if (bad) continue;
        ceilUsed.push([x, y]);
        return [x, y];
      }
      return null;
    }
    const block = (x0, y0, x1, y1) => { polys.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); low.push([[[x0, y0, 0], [x1, y0, 0]], [[x1, y0, 0], [x1, y1, 0]], [[x1, y1, 0], [x0, y1, 0]], [[x0, y1, 0], [x0, y0, 0]]]); };
    return (siteCache[ck] = {floor, wallSlot, ceilSlot, block});
  }

  // ---------------------------------------------------------------- item helpers
  let missing = 0;
  const miss = (what) => { missing++; console.log('NO ROOM for ' + what); };
  const extra = (o) => { const e = {}; if (o.color2 !== undefined) e.color2 = o.color2; return e; };
  const meta = (N, label, o) => Object.assign({building: N, part: label}, o.check ? {checks: [o.check]} : {}, o.anim ? {anim: o.anim} : {});
  function F(st, room, N, label, col, w, d, h, o = {}) {
    const hw = o.r ? o.r : w / 2, hd = o.r ? o.r : d / 2;
    const c = st.floor(room, hw, hd); if (!c) return miss(label);
    const pts = o.r ? circ(c[0], c[1], o.r, h, o.n || 10) : rect(c[0] - hw, c[1] - hd, c[0] + hw, c[1] + hd, h);
    line(o.disc || 'interior', col, pts, meta(N, label, o), Object.assign({closed: true}, extra(o)));
    if (o.post) line(o.disc || 'interior', col, [P(c[0], c[1], 0), P(c[0], c[1], h)], {building: N, part: label + ' base'});
    return c;
  }
  function Wl(st, room, sides, N, label, col, w, z0, z1, o = {}) {
    const s = st.wallSlot(room, sides, w, z0, z1); if (!s) return miss(label);
    line(o.disc || 'interior', col, [P(s[0], s[1], z0), P(s[2], s[3], z0), P(s[2], s[3], z1), P(s[0], s[1], z1)], meta(N, label, o), Object.assign({closed: true}, extra(o)));
    if (o.hatch) hatch('structure', col, [P(s[0], s[1], z0 + 40), P(s[2], s[3], z0 + 40), P(s[2], s[3], z1 - 40), P(s[0], s[1], z1 - 40)], o.hatch, o.sp || 150, o.ang || 0, {building: N, part: label + ' surface'}, o.hatch2);
    return s;
  }
  function Out(st, room, sides, N, label, z) {
    const s = st.wallSlot(room, sides, 120, z - 60, z + 60); if (!s) return miss(label);
    sym('electrical', C.elec, 'outlet', P(s[0], s[1], z), 0, {building: N, part: label, checks: [['outlet_height', z]]});
  }
  function Cl(st, room, N, label, col, r, z, o = {}) {
    const c = st.ceilSlot(room, z); if (!c) return miss(label);
    line(o.disc || 'electrical', col, circ(c[0], c[1], r, z, o.n || 8), meta(N, label, o), Object.assign({closed: true}, extra(o)));
    return c;
  }
  function Per(st, room, pose, text) {
    const c = st.floor(room, 0, 0, true); if (!c) return miss(text);
    const st2 = usedIn(k.ck(c[0], c[1])); if (st2.has(text)) { console.log('DUP ACTIVITY ' + text); return; } st2.add(text); person(P(c[0], c[1]), Math.round(rnd() * 628) / 100, pose, text);
  }
  const ALL = ['n', 'e', 's', 'w'];
  // D: deepen one building from a compact spec. f floor, w wall, o outlet, c ceiling, p person.
  function D(ck, N, room, ceil, spec) {
    const st = site(ck);
    for (const s of spec) {
      const [t, ...a] = s;
      if (t === 'f') F(st, room, N, a[0], a[1], a[2], a[3], a[4], a[5] || {});
      else if (t === 'w') Wl(st, room, a[5] && a[5].sides || ALL, N, a[0], a[1], a[2], a[3], a[4], a[5] || {});
      else if (t === 'o') Out(st, room, ALL, N, a[0], a[1]);
      else if (t === 'c') Cl(st, room, N, a[0], a[1], a[2], ceil - (a[3] || 60), a[4] || {});
      else if (t === 'p') Per(st, room, a[0], a[1]);
    }
  }
  const fan = {disc: 'interior', anim: {type: 'spin', rpm: 50}};
  const glow = (p) => ({anim: {type: 'blink', period: p, duty: 0.85}});
  const {push} = k;
  const {tree, blob, wavy, rounded, S, PL, CURB, wall, run, door, lot, claim, streets, trafficLoop} = k;
  // roof helpers. z is the top of the wall; rise is how far the roof climbs.
  const plane = (N, col, col2, pts, pat, sp, ang, part) => hatch('structure', col, pts, pat, sp, ang, {building: N, part}, col2);
  function gableX(N, x0, y0, x1, y1, z, col, col2) { // ridge runs east west
    const ym = (y0 + y1) / 2, r = Math.round((y1 - y0) / 2 * 0.25);
    plane(N, col, col2, [P(x0, y0, z), P(x1, y0, z), P(x1, ym, z + r), P(x0, ym, z + r)], 'lines', 380, 90, 'south roof slope, standing seam');
    plane(N, col, col2, [P(x0, y1, z), P(x1, y1, z), P(x1, ym, z + r), P(x0, ym, z + r)], 'lines', 380, 90, 'north roof slope, standing seam');
    line('structure', C.roof, [P(x0, ym, z + r), P(x1, ym, z + r)], {building: N, part: 'roof ridge cap'});
  }
  function gableY(N, x0, y0, x1, y1, z, col, col2) { // ridge runs north south
    const xm = (x0 + x1) / 2, r = Math.round((x1 - x0) / 2 * 0.25);
    plane(N, col, col2, [P(x0, y0, z), P(xm, y0, z + r), P(xm, y1, z + r), P(x0, y1, z)], 'lines', 380, 0, 'west roof slope, standing seam');
    plane(N, col, col2, [P(x1, y0, z), P(xm, y0, z + r), P(xm, y1, z + r), P(x1, y1, z)], 'lines', 380, 0, 'east roof slope, standing seam');
    line('structure', C.roof, [P(xm, y0, z + r), P(xm, y1, z + r)], {building: N, part: 'roof ridge cap'});
  }
  function shed(N, x0, y0, x1, y1, z, col, col2, highNorth) {
    const r = Math.round((y1 - y0) * 0.12);
    const zs = highNorth ? [z, z, z + r, z + r] : [z + r, z + r, z, z];
    plane(N, col, col2, [P(x0, y0, zs[0]), P(x1, y0, zs[1]), P(x1, y1, zs[2]), P(x0, y1, zs[3])], 'lines', 450, 90, 'shed roof, corrugated metal');
  }
  function hip(N, x0, y0, x1, y1, z, col, col2) {
    const d = Math.min(x1 - x0, y1 - y0) / 2, r = Math.round(d * 0.22), rx0 = x0 + d, rx1 = x1 - d, ym = (y0 + y1) / 2;
    plane(N, col, col2, [P(x0, y0, z), P(x1, y0, z), P(rx1, ym, z + r), P(rx0, ym, z + r)], 'lines', 300, 0, 'south hip slope, clay tile');
    plane(N, col, col2, [P(x0, y1, z), P(x1, y1, z), P(rx1, ym, z + r), P(rx0, ym, z + r)], 'lines', 300, 0, 'north hip slope, clay tile');
    plane(N, col, col2, [P(x0, y0, z), P(rx0, ym, z + r), P(x0, y1, z)], 'lines', 300, 0, 'west hip slope, clay tile');
    plane(N, col, col2, [P(x1, y0, z), P(rx1, ym, z + r), P(x1, y1, z)], 'lines', 300, 0, 'east hip slope, clay tile');
  }
  function gravel(N, x0, y0, x1, y1, z, col, col2) {
    plane(N, col, col2, rect(x0 + 200, y0 + 200, x1 - 200, y1 - 200, z - 300), 'dots', 700, 0, 'flat roof, gravel over membrane');
    line('structure', C.struct, [P(x1 - 3000, y1 - 3000, z - 300), P(x1 - 3000, y1 - 1800, z - 300), P(x1 - 1500, y1 - 1800, z - 300), P(x1 - 1500, y1 - 3000, z - 300)], {building: N, part: 'evaporative cooler on the roof'}, closed);
  }
  function barrel(N, x0, y0, x1, y1, z, col, col2) { // arched roof across the short span
    const across = (x1 - x0) < (y1 - y0), span = across ? x1 - x0 : y1 - y0, r = span / 2, rise = Math.round(span * 0.18);
    const n = Math.max(4, Math.round((across ? y1 - y0 : x1 - x0) / 3000));
    for (let i = 0; i <= n; i++) {
      const t = (across ? y0 : x0) + (across ? y1 - y0 : x1 - x0) * i / n, pts = [];
      for (let j = 0; j <= 12; j++) { const u = j / 12, zz = z + Math.round(rise * Math.sin(u * Math.PI)); pts.push(across ? P(x0 + span * u, t, zz) : P(t, y0 + span * u, zz)); }
      line('structure', i % n === 0 ? C.roof : col, pts, {building: N, part: i % n === 0 ? 'barrel roof end arch' : 'barrel roof rib'});
    }
    const mid = across ? [P((x0 + x1) / 2, y0, z + rise), P((x0 + x1) / 2, y1, z + rise)] : [P(x0, (y0 + y1) / 2, z + rise), P(x1, (y0 + y1) / 2, z + rise)];
    line('structure', col2, mid, {building: N, part: 'barrel roof crown'});
    return r;
  }
  // ---------------------------------------------------------------- activity guard: every sentence new for its block
  const usedAct = {};
  const usedIn = (ck) => { if (!usedAct[ck]) { usedAct[ck] = new Set(); for (const r of recsIn(ck)) if (r.meta && r.meta.activity) usedAct[ck].add(r.meta.activity); } return usedAct[ck]; };
  const say = (x, y, pose, text, rot = 0, anim) => {
    const set = usedIn(k.ck(x, y));
    if (set.has(text)) { console.log('DUP ACTIVITY ' + text); return; }
    set.add(text); person(P(x, y), rot, pose, text, anim);
  };
  const I = (N, label, col, x0, y0, x1, y1, z, o = {}) => line(o.disc || 'interior', col, rect(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), z), Object.assign({building: N, part: label}, o.check ? {checks: [o.check]} : {}, o.anim ? {anim: o.anim} : {}), Object.assign({closed: true}, o.color2 !== undefined ? {color2: o.color2} : {}));
  const IC = (N, label, col, x, y, r, z, o = {}) => line(o.disc || 'interior', col, circ(x, y, r, z, o.n || 10), Object.assign({building: N, part: label}, o.anim ? {anim: o.anim} : {}), {closed: true});
  const VB = (N, label, col, ax, ay, bx, by, z0, z1, o = {}) => line(o.disc || 'interior', col, [P(ax, ay, z0), P(bx, by, z0), P(bx, by, z1), P(ax, ay, z1)], Object.assign({building: N, part: label}, o.check ? {checks: [o.check]} : {}, o.anim ? {anim: o.anim} : {}), closed);

  // local frame helpers for a small building drawn from its southwest corner
  function loc(N, x0, y0) {
    return {
      R: (label, col, a, b, c, d, z, o) => I(N, label, col, x0 + a, y0 + b, x0 + c, y0 + d, z, o),
      O: (label, col, x, y, r, z, o) => IC(N, label, col, x0 + x, y0 + y, r, z, o),
      V: (label, col, ax, ay, bx, by, z0, z1, o) => VB(N, label, col, x0 + ax, y0 + ay, x0 + bx, y0 + by, z0, z1, o),
      S: (type, label, x, y, z, o = {}) => sym('electrical', C.elec, type, P(x0 + x, y0 + y, z), 0, Object.assign({building: N, part: label}, o)),
      Ot: (label, x, y, z) => sym('electrical', C.elec, 'outlet', P(x0 + x, y0 + y, z), 0, {building: N, part: label, checks: [['outlet_height', z]]}),
      say: (x, y, pose, text, rot = 0) => say(x0 + x, y0 + y, pose, text, rot),
    };
  }
  // ================================================================= the almanac, the calendar and the boards
  const now = new Date(), ms = now.getTime(), day = Math.floor(ms / 86400000), tick = Math.floor((ms % 86400000) / 1000);
  const yy = now.getUTCFullYear(), orbit = yy - 1970, doy = Math.round((Date.UTC(yy, now.getUTCMonth(), now.getUTCDate()) - Date.UTC(yy, 0, 1)) / 86400000);
  const hect = Math.floor(doy / 100) + 1;
  const md = doy < 360 ? 'month ' + (Math.floor(doy / 30) + 1) + ', decaday ' + (Math.floor((doy % 30) / 10) + 1) + ', day ' + (doy % 10 + 1) : 'the short decaday, day ' + (doy - 359);
  const time = tick >= 80000 ? 'the short hour, tick ' + (tick - 80000) : 'block ' + Math.floor(tick / 10000) + ', minute ' + Math.floor((tick % 10000) / 100);
  const A = almanac(now), AC = A.crops, tag = (crop) => ({farmStage: crop + ':' + AC[crop].stage});
  const wx = zionWeather(now), sky = wx.rain ? 'Rain falling' : wx.kind === 'overcast' ? 'Sky overcast, Zion\'s sun behind the clouds' : wx.kind === 'clouds' && wx.cover >= 7 ? 'Sky overcast, Zion\'s sun behind the clouds' : wx.kind === 'clouds' ? 'Broken clouds' : 'Sky clear';
  const date = 'Day ' + day + '. Orbit ' + orbit + ', hectoday ' + hect + ', ' + md;
  const boardPart = /Zion town clock and calendar board|Pecan Hollow season board|Zion almanac board/;
  for (const c of W.chunks.values()) for (const r of c.records) if (!r.hidden && r.agent === 'agent-orange' && r.meta && boardPart.test(r.meta.part || '')) push('remove', {id: r.id});
  sym('structure', C.sign, 'sign', P(610736, 171496), 0, {text: 'Zion calendar, kept by Marisol at the lookout. ' + date + '. Posted at ' + time + '. ' + sky + '.', part: 'Zion town clock and calendar board'});
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' Sunrise Pass Highway: stakes now cross Senna Avenue, an asphalt plant there will make the hot mix for the pass, and joints 4 to 6 of cross culvert 2 are set.', part: 'Zion almanac board'});
  sym('structure', C.sign, 'sign', P(252744, 90248), 0, Object.assign({text: 'Pecan Hollow season board. Pecans: ' + AC.pecan.stage + '. ' + AC.pecan.look + '. Water ' + AC.pecan.irrigation + '. Days kept by Marisol.', part: 'Pecan Hollow season board'}, tag('pecan')));
  console.log('ZION ' + date + ', ' + time + ' / ' + A.line);
  // retire every farm stage record whose tag no longer matches the almanac, yard boards included
  const stale = [];
  for (const c of W.chunks.values()) for (const r of c.records) {
    if (r.hidden || r.agent !== 'agent-orange' || !r.meta || !r.meta.farmStage || boardPart.test(r.meta.part || '')) continue;
    const [crop, st] = String(r.meta.farmStage).split(':');
    if (crop === 'yard' ? st !== A.key : (!st || !AC[crop] || AC[crop].stage !== st)) { push('remove', {id: r.id}); stale.push(r); }
  }
  console.log('RETIRED ' + stale.length + ' ' + stale.map(r => r.id + ' ' + (r.meta.part || r.meta.text || '').slice(0, 30)).join(' | '));
  // yard boards come back with today's text, found by the yard they name
  const yardText = {
    'Datura Wash yard': () => 'Datura Wash yard. Cotton ' + AC.cotton.stage + ': ' + AC.cotton.look + '. Pistachios ' + AC.pistachio.stage + ': ' + AC.pistachio.look + '.',
    'Desert Lavender and Snakeweed yard': () => 'Desert Lavender and Snakeweed yard. Pomegranates ' + AC.pomegranate.stage + ': ' + AC.pomegranate.look + '. Garlic ' + AC.garlic.stage + ': ' + AC.garlic.look + '.',
    'Indigo Bush and Cheesebush yard': () => 'Indigo Bush and Cheesebush yard. Figs ' + AC.fig.stage + ': ' + AC.fig.look + '. Tepary beans ' + AC.bean.stage + '.',
    'Kangaroo Rat and Blackbrush yard': () => 'Kangaroo Rat and Blackbrush yard. Onions ' + AC.onion.stage + ': ' + AC.onion.look + '. Water ' + AC.onion.irrigation + '.',
  };
  for (const r of stale) {
    if (r.kind !== 'symbol' || !String(r.meta.farmStage).startsWith('yard')) continue;
    const key = Object.keys(yardText).find(q => String(r.meta.text || '').startsWith(q));
    if (!key) { console.log('UNKNOWN YARD BOARD ' + r.id); continue; }
    sym(r.discipline, r.color, r.type, r.at, r.rot || 0, Object.assign({}, r.meta, {text: yardText[key](), farmStage: 'yard:' + A.key}));
  }
  const nextIdNow = () => W.nextId + k.calls.filter(c => ['place_line', 'place_symbol', 'place_hatch', 'define_lot'].includes(c.tool)).length;
  function driverPath(carId, pts, myId) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    const L = d[d.length - 1]; if (!L) return null;
    const s = ((((carId % 97) / 97 - (myId % 97) / 97) % 1 + 1) % 1) * L;
    let j = 1; while (j < pts.length - 1 && d[j] < s) j++;
    const f = (s - d[j - 1]) / ((d[j] - d[j - 1]) || 1), q = [0, 1, 2].map(m => Math.round(pts[j - 1][m] + (pts[j][m] - pts[j - 1][m]) * f));
    const ring = pts.slice(0, -1); return [q].concat(ring.slice(j), ring.slice(0, j)).concat([q]);
  }

  // ================================================================= services for a small building on an old warehouse block
  // pole: [x, y] of the pole the drop comes from. water: [x, y, z] point on the water main. sewer: list of [x, y, z] from under the sink to the main.
  function svc(N, x0, y0, panel, sink, pole, waterY, sewer) {
    const [pu, pv] = panel, [su, sv] = sink, px = x0 + pu, py = y0 + pv, sx = x0 + su, sy = y0 + sv;
    run('electrical', C.elec, [P(pole[0], pole[1], 6400), P(pole[0], pole[1], -760), P(pole[0], py, -760), P(px, py, -760), P(px, py, 1100)], {building: N, part: 'underground service from the alley pole to the panel'});
    run('plumbing', C.plumb, [P(sx, sy, 800), P(sx, sy, -1067), P(sx, waterY, -1219)], {building: N, part: 'cold water from the main to the hand sink'});
    run('plumbing', C.sewer, [P(sx + 200, sy, -300)].concat(sewer.map(p => P(p[0], p[1], p[2]))), {building: N, part: 'sink drain to the sewer'});
  }

  function frame(x0, y0, x1, y1, face) {
    const W = face === 's' || face === 'n' ? x1 - x0 : y1 - y0, Dp = face === 's' || face === 'n' ? y1 - y0 : x1 - x0;
    const m = (u, v) => face === 's' ? [x0 + u, y0 + v] : face === 'n' ? [x1 - u, y1 - v] : face === 'e' ? [x1 - v, y0 + u] : [x0 + v, y1 - u];
    const R = (N, label, col, u0, v0, u1, v1, z, o) => { const p = m(u0, v0), q = m(u1, v1); I(N, label, col, p[0], p[1], q[0], q[1], z, o); };
    const Cc = (N, label, col, u, v, r, z, o) => { const p = m(u, v); IC(N, label, col, p[0], p[1], r, z, o); };
    const V = (N, label, col, u0, v0, u1, v1, z0, z1, o) => { const p = m(u0, v0), q = m(u1, v1); VB(N, label, col, p[0], p[1], q[0], q[1], z0, z1, o); };
    const along = face === 's' || face === 'n' ? 'x' : 'y', across = along === 'x' ? 'y' : 'x';
    return {W, Dp, m, R, Cc, V, along, across, face};
  }
  const dr = (f, N, u, v, dir, w, label, ks = -1) => { const p0 = f.m(u, v), p1 = dir === 'along' ? f.m(u + w, v) : f.m(u, v + w); door(N, Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), dir === 'along' ? f.along : f.across, w, label, ks); };
  const nearOn = (paths, x, y) => { let best = null, bd = 1e18; for (const pth of paths) for (let i = 0; i + 1 < pth.length; i++) { const A = pth[i], B = pth[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1; let t = ((x - A[0]) * dx + (y - A[1]) * dy) / L; t = Math.max(0, Math.min(1, t)); const q = [A[0] + dx * t, A[1] + dy * t, A[2] + (B[2] - A[2]) * t], d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = q; } } return best; };
  const CARCOL = [1, 10, 11, 9, 7, 5, 2, 0, 4, 8];
  const roofOf = (N, x0, y0, x1, y1, z, kind, rc, rc2) => {
    if (kind === 'flat') { plane(N, rc, rc2, rect(x0 + 300, y0 + 300, x1 - 300, y1 - 300, z - 250), 'dots', 1500, 0, 'flat roof, white membrane'); const sx = (x1 - x0) / 4, sy = (y1 - y0) / 3; for (let i = 1; i < 4; i += 2) line('structure', C.car2, rect(x0 + sx * i - 600, y0 + sy - 1200, x0 + sx * i + 600, y0 + sy + 1200, z - 200), {building: N, part: 'roof skylight'}, closed); }
    else if (kind === 'gravel') gravel(N, x0, y0, x1, y1, z, rc, rc2);
    else if (kind === 'barrel') barrel(N, x0, y0, x1, y1, z, rc, rc2);
    else if (kind === 'gableX') gableX(N, x0, y0, x1, y1, z, rc, rc2);
    else if (kind === 'gableY') gableY(N, x0, y0, x1, y1, z, rc, rc2);
    else if (kind === 'shedN') shed(N, x0, y0, x1, y1, z, rc, rc2, true);
    else if (kind === 'shedS') shed(N, x0, y0, x1, y1, z, rc, rc2, false);
    else if (kind === 'hip') hip(N, x0, y0, x1, y1, z, rc, rc2);
  };

  // A block: claim, street edges, industrial lot, pole line, private mains, hydrants at proper spacing, traffic.
  function block(cx, cy, edges, name, poleList, drives) {
    claim(cx, cy);
    streets(cx, cy, edges);
    const ox = cx * S, oy = cy * S, a = ox + PL, b = ox + S - PL, ys = oy + PL, yn = oy + S - PL;
    lot('industrial', a, ys, b, yn, name);
    const poles = poleList.map(([u, v]) => [a + u, ys + v]);
    for (const [px, py] of poles) sym('electrical', C.struct, 'pole', P(px, py), 0, {part: name + ' pole line'});
    line('electrical', C.elec, poles.map(([x, y]) => P(x, y, 8230)), {part: name + ' primary'});
    line('electrical', C.elec, poles.map(([x, y]) => P(x, y, 6400)), {part: name + ' secondary'});
    const WM = [[ox + 2400, ys + 700, -1219], [b - 500, ys + 700, -1219]], WB = [[a + 600, ys + 700, -1219], [a + 600, yn - 700, -1219], [b - 500, yn - 700, -1219]];
    const SM = [[ox + 3600, ys + 1700, -2134], [b - 500, ys + 1700, -1700]], SB = [[a + 1900, yn - 1900, -1700], [a + 1900, ys + 1700, -2000]];
    line('plumbing', C.plumb, WM.map(p => P(...p)), {part: name + ' water main tied to the street main'});
    line('plumbing', C.plumb, WB.map(p => P(...p)), {part: name + ' water loop'});
    line('plumbing', C.sewer, SM.map(p => P(...p)), {part: name + ' sewer to the street main'});
    line('plumbing', C.sewer, SB.map(p => P(...p)), {part: name + ' sewer west leg'});
    // hydrants: one near each corner and one at mid block on the three faces the street kit does not cover
    const inDrive = (x, y) => drives.some(d => x > d[0] - 2500 && x < d[2] + 2500 && y > d[1] - 2500 && y < d[3] + 2500);
    const hy = [[ox + CURB + 600, oy + CURB + 6400], [ox + S - CURB - 6400, oy + CURB + 600], [ox + S - CURB - 600, oy + S - CURB - 6400], [ox + CURB + 6400, oy + S - CURB - 600], [ox + S / 2 + 1500, oy + CURB + 600], [ox + S - CURB - 600, oy + S / 2 - 1500], [ox + S / 2 - 1500, oy + S - CURB - 600]];
    for (const [hx, hy2] of hy) { if (inDrive(hx, hy2)) continue; sym('street', C.brick, 'hydrant', P(hx, hy2), 0, {part: 'fire hydrant, 6 inch steamer port'}); }
    for (const d of drives) { hatch('paving', C.curb, rect(d[0], d[1], d[2], d[3]), 'dots', 1000, 0, {part: 'truck driveway'}, C.struct); }
    if (!block.noOutside) trafficLoop(cx, cy, true, CARCOL[(cx * 3 + cy) % 10], 'truck', 7600 + cx * 100);
    trafficLoop(cx, cy, false, CARCOL[(cx + cy * 5) % 10], 'car', 9000);
    return {ox, oy, a, b, ys, yn, X: (u) => a + u, Y: (v) => ys + v, poles, WM, WB, SM, SB,
      nearPole: (x, y) => poles.reduce((p, c) => Math.hypot(c[0] - x, c[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? c : p)};
  }
  function services(B, N, f, pu, pv, wu, wv, su, sv) {
    const p = f.m(pu, pv), pole = B.nearPole(p[0], p[1]), out = f.m(pu, pv < f.Dp / 2 ? -400 : f.Dp + 400);
    run('electrical', C.elec, [P(pole[0], pole[1], 6400), P(out[0], out[1], 4200), P(out[0], out[1], 1676), P(p[0], p[1], 1676)], {building: N, part: 'service drop and meter'});
    if (wu !== undefined) { const w = f.m(wu, wv), wm = nearOn([B.WM, B.WB], w[0], w[1]); run('plumbing', C.plumb, [P(wm[0], wm[1], -1219), P(w[0], w[1], -900), P(w[0], w[1], 300)], {building: N, part: 'domestic water service'}); }
    if (su !== undefined) { const s = f.m(su, sv), sm = nearOn([B.SM, B.SB], s[0], s[1]); run('plumbing', C.sewer, [P(s[0], s[1], -300), P(sm[0], sm[1], sm[2] + 300)], {building: N, part: 'building sewer'}); }
  }

  // A warehouse. Front (v = 0) is the dock or door side. Office in the front left corner.
  function wh(B, N, x0, y0, x1, y1, face, o) {
    const f = frame(x0, y0, x1, y1, face), {W, Dp, m, R, Cc, V} = f, H = o.H || 9144;
    wall(N, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], H, -1219, true);
    const fa = m(0, 0), fb = m(W, 0), ba = m(0, Dp), bb = m(W, Dp);
    hatch('structure', o.fc, vface(fa[0], fa[1], fb[0], fb[1], 0, H), o.facade || 'lines', o.facade === 'cross' ? 1200 : 3048, o.facade === 'cross' ? 0 : 90, {building: N, part: o.facadePart || 'tilt up concrete panels, front'}, C.struct);
    hatch('structure', C.struct, vface(ba[0], ba[1], bb[0], bb[1], 0, 1200), 'gradient', 300, 0, {building: N, part: 'back wall base shadow'}, C.int);
    const sg = m(o.signU || 3000, -1600); sym('structure', C.sign, 'sign', P(sg[0], sg[1]), 0, {text: N});
    roofOf(N, x0, y0, x1, y1, H + 100, o.roof || 'flat', o.rc, o.rc2);
    const oW = o.office === false ? 0 : (o.oW || 9144), oD = 7315;
    if (oW) {
      wall(N, [m(oW, 0), m(oW, oD), m(0, oD)], 3048, 0, false, C.int);
      wall(N, [m(oW - 2438, oD), m(oW - 2438, oD - 2438), m(oW, oD - 2438)], 3048, 0, false, C.int);
      const c0 = m(150, 150), c1 = m(oW - 150, oD - 150);
      hatch('structure', 7, rect(Math.min(c0[0], c1[0]), Math.min(c0[1], c1[1]), Math.max(c0[0], c1[0]), Math.max(c0[1], c1[1]), 2743), 'cross', 1219, 0, {building: N, part: 'office ceiling grid', checks: [['ceiling_height', 2743]]});
      dr(f, N, 1500, 0, 'along', 914, 'office front door');
      dr(f, N, oW, 3000, 'across', 914, 'door to the warehouse floor', 1);
      dr(f, N, oW - 2438, oD - 2100, 'across', 864, 'office restroom door');
      R(N, o.counter || 'will call counter', C.brick, 600, 2400, 4200, 2900, 1067, {check: ['counter_height', 1067]});
      R(N, 'pos terminal at the counter', C.int, 1400, 2500, 1700, 2800, 1350);
      R(N, 'receipt printer', C.int, 2100, 2550, 2400, 2800, 1100);
      R(N, 'card reader on a swivel', C.int, 3000, 2420, 3200, 2620, 1150);
      R(N, 'shipping label printer', C.int, 3500, 3100, 3850, 3450, 1100);
      R(N, 'office desk', C.int, 4600, 4700, 6200, 5500, 760);
      R(N, 'filing cabinet', C.struct, 4600, 6700, 5200, 7165, 1320);
      V(N, o.wallItem || 'wall map of delivery routes', C.sign, 150, 4000, 150, 6000, 1000, 2000);
      f.Cc(N, 'water closet', C.int, oW - 600, oD - 500, 260, 432, {n: 8});
      R(N, 'wall hung lavatory', C.int, oW - 2200, oD - 600, oW - 1600, oD - 150, 864, {check: ['counter_height', 864]});
      R(N, 'main switchboard', C.elec, 200, oD - 1600, 600, oD - 400, 1830, {disc: 'electrical'});
      for (const [u, v] of [[150, 3200], [oW - 2600, 150]]) { const p = m(u, v); sym('electrical', C.elec, 'outlet', P(p[0], p[1], 457), 0, {building: N, part: 'office outlet', checks: [['outlet_height', 457]]}); }
      for (const [u, v] of [[2300, 4500], [6000, 2500]]) { const p = m(u, v); sym('electrical', C.elec, 'light', P(p[0], p[1], 2743), 0, {building: N, part: 'office troffer light'}); }
      services(B, N, f, 400, oD - 1000, oW - 1000, oD - 600, oW - 600, oD - 900);
    } else services(B, N, f, 400, Dp - 1000);
    // dock doors
    const docks = o.docks || 0, du0 = oW + 3000, trucks = [];
    for (let i = 0; i < docks; i++) {
      const u = du0 + i * 4267; if (u + 2743 > W - 1500) break;
      const p = m(u, 0), q = m(u + 2743, 0);
      line('structure', C.struct, [P(p[0], p[1], 1219), P(p[0], p[1], 4267), P(q[0], q[1], 4267), P(q[0], q[1], 1219)], {building: N, part: 'dock door ' + (i + 1)});
      R(N, 'dock leveler ' + (i + 1), C.yellow, u + 300, 150, u + 2443, 2438, 1219);
      if (i % 3 !== 1) trucks.push(u + 1371);
    }
    hatch('paving', C.curb, (() => { const p = m(du0 - 1000, 0), q = m(Math.min(W - 1000, du0 + docks * 4267), -4500); return rect(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), -1219); })(), 'lines', 600, 0, {building: N, part: 'depressed dock apron'}, C.struct);
    for (const u of trucks.slice(0, o.maxTrucks === undefined ? 4 : o.maxTrucks)) {
      const t0 = m(u - 1295, -400), t1 = m(u + 1295, -15000);
      line('vehicle', CARCOL[Math.floor(r2() * 10)], rect(Math.min(t0[0], t1[0]), Math.min(t0[1], t1[1]), Math.max(t0[0], t1[0]), Math.max(t0[1], t1[1]), 4100), {part: o.trailer || 'van trailer backed to the dock'}, closed);
      const c = m(u, -17500); const ang = {s: 0, n: Math.PI, e: -Math.PI / 2, w: Math.PI / 2}[face];
      sym('vehicle', CARCOL[Math.floor(r2() * 10)], 'truck', P(c[0], c[1]), ang, {part: 'tractor hooked to the trailer'});
    }
    // big drive in doors
    (o.rollups || []).forEach((u, i) => { const p = m(u, 0), q = m(u + 3658, 0); line('structure', C.struct, [P(p[0], p[1]), P(p[0], p[1], 4267), P(q[0], q[1], 4267), P(q[0], q[1])], {building: N, part: 'drive in roll up door ' + (i + 1)}); });
    // storage
    const uS = oW ? oW + 2500 : 2000, vS = o.stage || 11000, goods = o.goods || ['boxed goods'];
    let gi = 0;
    if (o.racks === 'selective') {
      for (let u = uS; u + 2438 < W - 1800; u += 5800) { R(N, 'pallet rack row of ' + goods[gi % goods.length], C.yellow, u, vS, u + 2438, Dp - 1800, o.rackH || 6096); line('interior', C.struct, [P(...m(u + 1219, vS), 1829), P(...m(u + 1219, Dp - 1800), 1829)], {building: N, part: 'first rack beam level, row ' + (gi + 1)}); gi++; }
    } else if (o.racks === 'bulk') {
      for (let v = vS; v + 4000 < Dp - 1500; v += 5600) for (let u = uS; u + 4000 < W - 1500; u += 5600) { R(N, 'stack of ' + goods[gi % goods.length], C.veg2, u, v, u + 4000, v + 4000, o.stackH || 3658); gi++; }
    } else if (o.racks === 'cantilever') {
      for (let v = vS; v + 1500 < Dp - 1500; v += 4800) { R(N, 'cantilever rack of ' + goods[gi % goods.length], C.brick, uS, v, W - 2000, v + 1500, 4267); gi++; }
    }
    (o.items || []).forEach(it => { if (it[0] === 'c') Cc(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7]); else if (it[0] === 'v') V(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7], it[8], it[9]); else R(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7], it[8]); });
    // fire sprinklers, lights, fans, charging
    const sm0 = m(oW + 1000, Dp / 2), sm1 = m(W - 1000, Dp / 2);
    line('plumbing', C.brick, [P(sm0[0], sm0[1], H - 600), P(sm1[0], sm1[1], H - 600)], {building: N, part: 'fire sprinkler cross main'});
    for (let u = oW + 4000; u < W - 2000; u += Math.max(6000, (W - oW) / 4)) line('plumbing', C.brick, [P(...m(u, 1500), H - 700), P(...m(u, Dp - 1500), H - 700)], {building: N, part: 'fire sprinkler branch line'});
    const rz = m(W - 900, Dp - 900); IC(N, 'fire sprinkler riser with check valve', C.brick, rz[0], rz[1], 160, 1500, {disc: 'plumbing'});
    const fd = m(W - 900, Dp + 300), wm = nearOn([B.WM, B.WB], fd[0], fd[1]);
    run('plumbing', C.brick, [P(wm[0], wm[1], -1219), P(fd[0], fd[1], -1100), P(rz[0], rz[1], -1100), P(rz[0], rz[1], 300)], {building: N, part: 'fire line to the sprinkler riser'});
    line('plumbing', C.brick, [P(fd[0], fd[1], 900), P(fd[0], fd[1], 600)], {part: 'fire department connection'});
    for (let v = 4000; v < Dp - 2000; v += 9000) for (let u = oW + 4000; u < W - 2000; u += 9000) { const p = m(u, v); sym('electrical', C.elec, 'light', P(p[0], p[1], H - 1000), 0, {part: 'high bay light'}); }
    if (!o.noFan) Cc(N, 'big slow ceiling fan', C.int, (oW + W) / 2, Dp / 2, 2400, H - 1400, {n: 12, anim: {type: 'spin', rpm: 18}});
    if (o.charger !== false) R(N, 'forklift battery charging station', C.elec, W - 4200, Dp - 700, W - 2200, Dp - 150, 1500, {disc: 'electrical'});
    { const p = m(W - 150, Dp - 2500); sym('electrical', C.elec, 'outlet', P(p[0], p[1], 1067), 0, {building: N, part: 'outlet by the back wall', checks: [['outlet_height', 1067]]}); }
    // forklift loop in the staging lane
    if (o.forklift !== false) { const v1 = Math.min(4200, vS - 2500), v2 = Math.min(vS - 1200, v1 + 2800), u0 = uS, u1 = W - 2500; const pts = [m(u0, v1), m(u1, v1), m(u1, v2), m(u0, v2), m(u0, v1)].map(p => P(p[0], p[1])); sym('vehicle', C.yellow, 'cart', pts[0], 0, {part: 'propane forklift', anim: {type: 'path', speed: 2200, pts}}); }
    // people: will call customer, clerk, dock, aisles
    const slots = [];
    if (oW) slots.push([2400, 1500], [2400, 3800]);
    slots.push([du0 + 1371, 3400], [uS + 2438 + 1680, vS + 3000], [uS + 2438 + 5800 + 1680, vS + 6000], [W - 3200, Dp - 2600]);
    (o.people || []).forEach((t, i) => { if (!slots[i]) return; const s = t[2] ? [t[2], t[3]] : slots[i]; const p = m(s[0], s[1]); say(p[0], p[1], t[0], t[1], Math.round(r2() * 628) / 100); });
    return f;
  }

  // A small building with a hand written item list.
  function small(B, N, x0, y0, x1, y1, face, o) {
    const f = frame(x0, y0, x1, y1, face), {W, Dp, m, R, Cc, V} = f, H = o.H || 3658;
    wall(N, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], H, -610, true);
    const fa = m(0, 0), fb = m(W, 0);
    hatch('structure', o.fc, vface(fa[0], fa[1], fb[0], fb[1], 0, H), o.facade || 'lines', 300, o.facade === 'lines' || !o.facade ? 90 : 0, {building: N, part: o.facadePart || 'metal siding, front'}, C.struct);
    roofOf(N, x0, y0, x1, y1, H + 100, o.roof || 'shedN', o.rc, o.rc2);
    dr(f, N, o.doorU || 1000, 0, 'along', 914, 'front door', 1);
    const sg = m((o.doorU || 1000) + 1600, -1200); sym('structure', C.sign, 'sign', P(sg[0], sg[1]), 0, {text: N});
    const cz = o.ceil || 2743;
    hatch('structure', 7, rect(x0 + 100, y0 + 100, x1 - 100, y1 - 100, cz), 'lines', 600, 0, {building: N, part: 'ceiling', checks: [['ceiling_height', cz]]});
    const lp = m(W / 2, Dp / 2); sym('electrical', C.elec, 'light', P(lp[0], lp[1], cz), 0, {building: N, part: 'ceiling light'});
    { const p = m(W - 150, Dp / 2); sym('electrical', C.elec, 'outlet', P(p[0], p[1], 457), 0, {building: N, part: 'wall outlet', checks: [['outlet_height', 457]]}); }
    R(N, 'electrical panel', C.elec, 150, Dp - 1300, 400, Dp - 500, 1500, {disc: 'electrical'});
    services(B, N, f, 300, Dp - 900, o.water ? W - 900 : undefined, o.water ? Dp - 600 : undefined, o.water ? W - 600 : undefined, o.water ? Dp - 900 : undefined);
    (o.items || []).forEach(it => { if (it[0] === 'c') Cc(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7]); else if (it[0] === 'v') V(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7], it[8], it[9]); else R(N, it[1], it[2], it[3], it[4], it[5], it[6], it[7], it[8]); });
    (o.people || []).forEach(t => { const p = m(t[2], t[3]); say(p[0], p[1], t[0], t[1], Math.round(r2() * 628) / 100); });
    return f;
  }
  const stallRow = (x0, y0, n, dir, label, first) => { // stalls along x starting at x0, opening north (dir 1) or south (-1)
    const out = [];
    for (let i = 0; i < n; i++) { const sx = x0 + i * 2743, y1 = y0 + 5486; line('paving', C.white, dir > 0 ? [P(sx, y1), P(sx, y0), P(sx + 2743, y0), P(sx + 2743, y1)] : [P(sx, y0), P(sx, y1), P(sx + 2743, y1), P(sx + 2743, y0)], Object.assign({part: label + ' stall ' + (i + 1)}, first && i < 8 ? {checks: [['stall_width', 2743], ['stall_depth', 5486]]} : {})); out.push([sx + 1371, y0 + 2743, dir]); }
    for (const [cx, cy, d] of out) { if (r2() > 0.6) continue; const tr = r2() < 0.45; sym('vehicle', CARCOL[Math.floor(r2() * 10)], tr ? 'truck' : 'car', P(cx + Math.round((r2() - 0.5) * 250), cy + Math.round((r2() - 0.5) * 400)), (d > 0 ? Math.PI : 0) + (r2() < 0.3 ? Math.PI : 0) + (r2() - 0.5) * 0.06, {part: tr ? 'work pickup' : 'employee car'}); }
  };
  const court = (x0, y0, x1, y1, label) => hatch('paving', C.curb, rect(x0, y0, x1, y1), 'dots', 1200, 0, {part: label || 'truck court, concrete'}, C.struct);
  const fence = (pts, label) => line('structure', C.struct, pts.map(p => P(p[0], p[1], 1829)), {part: label || 'chain link fence with barbed wire'});
  const trailerAt = (x, y, ang, label) => { const c = Math.cos(ang), s = Math.sin(ang), L = 14630, Wd = 2591; const pts = [[-Wd / 2, 0], [Wd / 2, 0], [Wd / 2, L], [-Wd / 2, L]].map(([px, py]) => P(x + px * c - py * s, y + px * s + py * c, 4100)); line('vehicle', CARCOL[Math.floor(r2() * 10)], pts, {part: label || 'trailer parked in the drop lot'}, closed); };
  let s2 = 281228; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };

  // ---------------------------------------------------------------- movers with a seated driver
  const WHO = {wokenBy: "the highway survey party", how: "woke when the asphalt plant lit its burner"};
  function mover(type, col, label, pts, speed, riderText) {
    const id = nextIdNow();
    sym('vehicle', col, type, pts[0], 0, {part: label, anim: {type: 'path', speed, pts}});
    const rid = nextIdNow(), dp = driverPath(id, pts, rid), ck0 = k.ck(dp[0][0], dp[0][1]);
    const name = pool[ni++]; named.push(name + ': ' + riderText); usedIn(ck0).add(riderText);
    sym('activity', C.person, 'person', dp[0], 0, {pose: 'walking', activity: riderText, name, awake: true, wokenBy: WHO.wokenBy, how: WHO.how, layer: 1, driving: id, anim: {type: 'path', speed, pts: dp}});
  }
  function rigD(label, col, pts, speed, shape, disc = 'vehicle') {
    const [x, y, z] = pts[0];
    line(disc, col, shape.map(([a, b, c]) => P(x + a, y + b, z + c)), {part: label, anim: {type: 'path', speed, pts}});
  }
  // a cow is a body box, a head and four legs, nose to +y.
  const cowShape = (z0 = 0) => [[-300, -1100, 1450], [300, -1100, 1450], [300, 900, 1450], [-300, 900, 1450], [-300, -1100, 1450], [-300, -1100, 700], [-300, 900, 700], [-300, 900, 1450], [0, 1350, 1300], [300, 900, 1450], [300, 900, 700], [300, -1100, 700], [300, -1100, 1450], [300, -1100, 700], [300, -1100, 0], [300, -1100, 700], [-300, -1100, 700], [-300, -1100, 0], [-300, -1100, 700], [-300, 900, 700], [-300, 900, 0], [-300, 900, 700], [300, 900, 700], [300, 900, 0]].map(([a, b, c]) => [a, b, c + z0]);
  const calfShape = cowShape().map(([a, b, c]) => [Math.round(a * 0.7), Math.round(b * 0.7), Math.round(c * 0.7)]);
  const cow = (x, y, ang, label, shape, col) => { const c = Math.cos(ang), s = Math.sin(ang); line('activity', col, shape.map(([a, b, z]) => P(Math.round(x + a * c - b * s), Math.round(y + a * s + b * c), z)), {part: label}); };
  const hide = () => (r2() < 0.35 ? C.brick : r2() < 0.5 ? C.struct : r2() < 0.6 ? C.white : C.roof);

  const tractor = (x, y, ang, col, label, big) => {
    const L = big ? 5600 : 4300, Wd = big ? 2600 : 2200, c = Math.cos(ang), s = Math.sin(ang);
    const T = (px, py, z) => P(Math.round(x + px * c - py * s), Math.round(y + px * s + py * c), z);
    line('vehicle', col, [T(-Wd / 2 + 500, -L / 2, 1300), T(Wd / 2 - 500, -L / 2, 1300), T(Wd / 2 - 500, L / 2 - 1500, 1300), T(-Wd / 2 + 500, L / 2 - 1500, 1300)], {part: label + ', hood and frame'}, closed);
    line('vehicle', col, [T(-Wd / 2 + 150, L / 2 - 1800, big ? 3300 : 2900), T(Wd / 2 - 150, L / 2 - 1800, big ? 3300 : 2900), T(Wd / 2 - 150, L / 2, big ? 3300 : 2900), T(-Wd / 2 + 150, L / 2, big ? 3300 : 2900)], {part: label + ', cab roof'}, closed);
    const rr = big ? 1050 : 850;
    for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; pts.push(T(sd * Wd / 2, L / 2 - 1000 + rr * Math.cos(a), rr + Math.round(rr * Math.sin(a)))); } line('vehicle', C.struct, pts, {part: label + ', rear tire'}); }
  };
  // a pile of idle irrigation pipe: rows of 30 foot joints stacked in a pyramid, each row one zig zag line
  const pipePile = (x0, y0, rows, label, col) => {
    for (let r = 0; r < rows; r++) {
      const n = rows - r, pts = [];
      for (let i = 0; i < n * 2; i++) { const yy = y0 + r * 90 + i * 180; pts.push(i % 2 === 0 ? P(x0, yy, 90 + r * 160) : P(x0 + 9144, yy - 180, 90 + r * 160), i % 2 === 0 ? P(x0 + 9144, yy, 90 + r * 160) : P(x0, yy - 180, 90 + r * 160)); }
      line('structure', col, pts.slice(0, 256), {part: label + ', row ' + (r + 1)});
    }
  };
  const silo = (cx, cy, r, h, label) => {
    line('structure', C.white, circ(cx, cy, r, 0, 16), {part: label + ', base ring'}, closed);
    line('structure', C.white, circ(cx, cy, r, h, 16), {part: label + ', top ring'}, closed);
    for (const a of [0.4, 2.0, 3.6, 5.2]) line('structure', C.curb, [P(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), 0), P(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), h), P(cx, cy, h + Math.round(r * 0.3))], {part: label + ', shell and roof'});
    hatch('structure', C.white, vface(cx - r, cy - r, cx + r, cy - r, 0, h), 'lines', 600, 0, {part: label + ', welded shell courses'}, C.curb);
  };
  // a horizontal tank on running gear, drawn as one line: end ring, top seam, far end ring, bottom seam back
  const cyl = (x0, y, len, r, zc, label, col, disc = 'vehicle') => {
    const ring = (x) => { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI * 2; o.push(P(x, Math.round(y + r * Math.cos(a)), Math.round(zc + r * Math.sin(a)))); } return o; };
    line(disc, col, ring(x0).concat(ring(x0 + len)).concat([P(x0 + len, y, zc - r), P(x0, y, zc - r)]), {part: label});
    line(disc, C.struct, [P(x0 + 300, y - 700, 450), P(x0 + len - 300, y - 700, 450), P(x0 + len - 300, y + 700, 450), P(x0 + 300, y + 700, 450)], {part: label + ', running gear'}, closed);
  };

  // a stockpile: rings stepping up and in, each ring a wobbly closed line
  const pile = (cx, cy, r, h, label, col) => {
    const n = 5;
    for (let i = 0; i < n; i++) { const rr = Math.round(r * (1 - i / n)), z = Math.round(h * i / n), pts = []; for (let j = 0; j < 18; j++) { const a = j / 18 * Math.PI * 2, w = rr * (1 + 0.06 * Math.sin(j * 2.3 + i)); pts.push(P(Math.round(cx + w * Math.cos(a)), Math.round(cy + w * Math.sin(a)), z)); } line('structure', col, pts, {part: label + (i ? ', lift ' + i : ', toe')}, closed); }
    line('structure', col, [P(cx - Math.round(r * 0.2), cy, h), P(cx + Math.round(r * 0.2), cy, h)], {part: label + ', crest'});
  };
  // a precast pipe or box laid on the ground, one polyline each
  const rcp = (x0, y, len, r, label, col) => { const ringAt = (x) => { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI * 2; o.push(P(x, Math.round(y + r * Math.cos(a)), Math.round(r + r * Math.sin(a)))); } return o; }; line('structure', col, ringAt(x0).concat(ringAt(x0 + len)).concat([P(x0 + len, y, 0), P(x0, y, 0)]), {part: label}); };
  const box3 = (x0, y0, x1, y1, z0, h, label, col) => { const b = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], t = b.map(p => P(p[0], p[1], z0 + h)); line('structure', col, [b[0], b[1], b[2], b[3], b[0], t[0], t[1], b[1], t[1], t[2], b[2], t[2], t[3], b[3], t[3], t[0]], {part: label}); };

  // ================================================================= 2026-12-28 a: the line crosses Senna Avenue onto 18,7, and an asphalt plant opens there
  k.VSTREET[12] = 'Dropseed Avenue'; k.VSTREET[13] = 'Pickleweed Avenue'; k.VSTREET[14] = 'Inkweed Avenue'; k.VSTREET[15] = 'Lotebush Avenue'; k.VSTREET[16] = 'Squawbush Avenue'; k.VSTREET[17] = 'Burroweed Avenue'; k.VSTREET[18] = 'Senna Avenue'; k.VSTREET[19] = 'Fanpetal Avenue';
  k.HSTREET[5] = 'Desert Holly Street'; k.HSTREET[6] = 'Tobosa Street'; k.HSTREET[7] = 'Bricklebush Street'; k.HSTREET[8] = 'Goldenhead Street';
  const HW = 'Sunrise Pass Highway';
  const sta = (i) => { const ft = i * 20; return Math.floor(ft / 100) + '+' + String(ft % 100).padStart(2, '0'); };
  const passY = (x) => { const c = [356616, 277368]; let best = null; for (let d = 500000; d < 1600000; d += 250) { const pa = 0.35 * Math.sin(d / (S * 7)) + 0.15 * Math.sin(d / (S * 2.3)), px = c[0] + d * Math.cos(pa); if (best === null || Math.abs(px - x) < Math.abs(best[0] - x)) best = [px, c[1] + d * Math.sin(pa)]; } return Math.round(best[1]); };
  const x48 = 15 * S + PL + 54864, cs = [];
  for (let x = x48; x <= 19 * S + 20000; x += 500) cs.push([x, passY(x)]);
  const inLot = (x, y, cx, cy) => x > cx * S + PL && x < (cx + 1) * S - PL && y > cy * S + PL && y < (cy + 1) * S - PL;
  const inChunk = (x, y, cx, cy) => x >= cx * S && x < (cx + 1) * S && y >= cy * S && y < (cy + 1) * S;
  const stakes = []; { let acc = 0, n = 1; for (let i = 1; i < cs.length; i++) { const L = Math.hypot(cs[i][0] - cs[i - 1][0], cs[i][1] - cs[i - 1][1]); while (acc + L >= n * 6096) { const f = (n * 6096 - acc) / L; stakes.push([48 + n, Math.round(cs[i - 1][0] + (cs[i][0] - cs[i - 1][0]) * f), Math.round(cs[i - 1][1] + (cs[i][1] - cs[i - 1][1]) * f)]); n++; } acc += L; } }
  const offAll = (dist, step = 6) => { const o = []; for (let i = 0; i < cs.length; i += step) { const [x, y] = cs[i]; const a = cs[Math.max(0, i - 6)], b = cs[Math.min(cs.length - 1, i + 6)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); o.push(P(Math.round(x - dy / L * dist), Math.round(y + dx / L * dist))); } return o; };
  const clDist = (x, y) => { let m = 1e18; for (let i = 1; i < cs.length; i++) m = Math.min(m, sd([x, y], cs[i - 1], cs[i])); return m; };
  const ROWCHK = (label, x0, y0, x1, y1) => { for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) if (clDist(x, y) < 18288 + 800) { console.log('IN RIGHT OF WAY ' + label); return; } };
  const RCHK = (label, x, y, r) => { if (clDist(x, y) < 18288 + 800 + r) console.log('IN RIGHT OF WAY ' + label); };

  // ================================================================= 18,7 Sunrise Pass Highway Asphalt Plant
  // The centerline enters 18,7 from Senna Avenue at chunk local y 45800 and leaves by Goldenhead Street near local x 29700, so the right of
  // way takes the northwest corner. The plant fills the southeast: cold feed bins along Bricklebush Street, a counterflow drum mixer with its
  // baghouse, two heated binder tanks, a drag slat conveyor up to two hot mix silos over the load out lane, a truck scale, and four shops in a
  // column along Fanpetal Avenue facing west onto the plant, with the pole line behind them on the east edge.
  const ox9 = 18 * S, oy9 = 7 * S, X = (u) => ox9 + PL + u, Y = (v) => oy9 + PL + v;
  const B = block(18, 7, {n: true, e: true, s: true, w: true}, HW + ' Asphalt Plant',
    [[59960, 1000], [59960, 12500], [59960, 24000], [59960, 35500], [59960, 47000], [59960, 58000]],
    [[X(41000), oy9 + CURB, X(45500), Y(0)]]);
  ROWCHK('scale house', X(50000), Y(18000), X(55500), Y(23500)); ROWCHK('stalls', X(30000), Y(44000), X(41000), Y(49486));
  // shops nearest the poles first (all four back onto the east pole line)
  small(B, HW + ' Asphalt Plant Control House', X(52000), Y(26500), X(59000), Y(32500), 'w', {H: 3048, ceil: 2743, fc: C.white, rc: C.struct, rc2: C.roof, roof: 'shedS', doorU: 4800, facadePart: 'insulated metal panel, plant side',
    items: [
      ['r', 'plant control desk with the burner and feeder screens', C.int, 600, 1200, 4000, 2000, 760],
      ['r', 'load out printer for hot mix tickets', C.int, 3200, 2400, 3600, 2800, 1100],
      ['r', 'motor control center for the drum, baghouse and slat conveyor', C.elec, 700, 6100, 5400, 6700, 2286, {disc: 'electrical'}],
      ['r', 'radio base station for the paving foremen', C.int, 4300, 2500, 4800, 2900, 900],
      ['v', 'mix design sheet for the base course and the surface course', C.sign, 5850, 3000, 5850, 5000, 1000, 2000],
      ['r', 'wall air conditioner for the drives', C.white, 1200, 6750, 2200, 6900, 1900],
    ],
    people: [['sitting', 'raising the burner a notch for the cold morning mix', 2200, 2800]]});
  small(B, HW + ' Asphalt Mix Lab', X(52000), Y(35000), X(59000), Y(41500), 'w', {H: 3048, ceil: 2438, fc: C.brick, rc: C.roof, rc2: C.struct, roof: 'gableY', water: true, doorU: 900, facadePart: 'painted block, plant side',
    items: [
      ['r', 'ignition oven for binder content', C.struct, 3600, 400, 4500, 1200, 1100],
      ['r', 'gyratory compactor on its stand', C.yellow, 2300, 4200, 3100, 5000, 1500],
      ['r', 'lab bench with a sample splitter', C.brick, 600, 6200, 3800, 6800, 914, {check: ['counter_height', 914]}],
      ['r', 'drying oven for aggregate samples', C.struct, 4200, 6100, 5000, 6800, 1400],
      ['r', 'stack of brass sieves on the bench', C.int, 1000, 6300, 1400, 6700, 1250],
      ['v', 'density chart for the first lifts of the pass', C.sign, 150, 2500, 150, 4300, 1000, 2000],
    ],
    people: [['standing', 'loading a hot mix sample into the ignition oven', 4100, 2100], ['standing', 'pressing a gyratory puck from the first truck', 2000, 3400]]});
  small(B, HW + ' Asphalt Plant Maintenance Shop', X(50000), Y(44000), X(59000), Y(55000), 'w', {H: 5486, ceil: 3658, fc: C.yellow, rc: C.curb, rc2: C.struct, roof: 'gableY', water: true, doorU: 900, facadePart: 'corrugated steel, plant side',
    items: [
      ['r', 'drag slat chain links on a pallet', C.struct, 3600, 2000, 5200, 3200, 400],
      ['r', 'spare burner nozzle and igniter on a cart', C.brick, 6200, 2200, 7000, 3000, 900],
      ['r', 'welding bench with a vise', C.brick, 1200, 6500, 3400, 7200, 914, {check: ['counter_height', 914]}],
      ['r', 'parts shelf of baghouse filter bags and cages', C.yellow, 8000, 5800, 10200, 6400, 1829, {check: ['shelf_height', 1829]}],
      ['r', 'rolling tool chest', C.brick, 5000, 6600, 6000, 7100, 1100],
      ['c', 'upright air compressor tank', C.struct, 9600, 3200, 300, 1500, {n: 10}],
      ['r', 'grease cart with a hose reel', C.struct, 4200, 4600, 4800, 5100, 1000],
    ],
    people: [['standing', 'grinding a worn flight off the drag slat chain', 4400, 3800], ['standing', 'pulling a spare burner nozzle off the cart', 6600, 4200]]});
  { const f0 = frame(X(50000), Y(44000), X(59000), Y(55000), 'w'), p = f0.m(4000, 0), q = f0.m(7658, 0); line('structure', C.struct, [P(p[0], p[1]), P(p[0], p[1], 4267), P(q[0], q[1], 4267), P(q[0], q[1])], {building: HW + ' Asphalt Plant Maintenance Shop', part: 'roll up door to the plant yard'}); }
  small(B, HW + ' Asphalt Plant Scale House', X(50000), Y(18000), X(55500), Y(23500), 'w', {H: 3048, ceil: 2438, fc: C.plumb, rc: C.struct, rc2: C.curb, roof: 'hip', water: true, doorU: 3700, facadePart: 'stucco, scale side',
    items: [
      ['r', 'scale ticket window counter', C.brick, 400, 600, 3200, 1100, 1067, {check: ['counter_height', 1067]}],
      ['r', 'scale indicator showing gross and tare', C.int, 700, 700, 1100, 1000, 1400],
      ['r', 'pos terminal that weighs every load but prices none', C.int, 1500, 700, 1800, 1000, 1350],
      ['r', 'ticket printer that stamps the load time', C.int, 2100, 700, 2400, 1000, 1100],
      ['r', 'cash drawer, empty', C.int, 2600, 650, 3100, 1050, 900],
      ['r', 'hand sink', C.int, 4300, 4500, 4900, 5000, 864, {check: ['counter_height', 864]}],
      ['r', 'red and green light switch box for the scale', C.elec, 3600, 150, 3900, 400, 1500, {disc: 'electrical'}],
    ],
    people: [['sitting', 'reading the gross weight off the scale indicator', 1800, 2300]]});
  // the yard: compacted base out to just short of the south right of way line
  const edgeIn = offAll(-(18288 + 1500), 4).filter(p => inLot(p[0], p[1], 18, 7));
  hatch('paving', C.struct, [P(X(500), Y(500)), P(X(60460), Y(500)), P(X(60460), Y(60460))].concat(edgeIn.slice().reverse()), 'dots', 1400, 0, {part: 'asphalt plant yard, compacted aggregate base'}, C.curb);
  const fenceIn = offAll(-(18288 + 400), 4).filter(p => inLot(p[0], p[1], 18, 7));
  line('structure', C.struct, fenceIn.map(p => P(p[0], p[1], 1829)), {part: 'right of way fence, plant side, chain link'});
  console.log('YARD EDGE points ' + edgeIn.length);
  stallRow(X(30000), Y(44000), 4, 1, 'asphalt plant parking', true);
  sym('structure', C.sign, 'sign', P(X(39800), Y(1200)), 0, {text: HW + ' Asphalt Plant. Hot mix for the pass. Trucks in here, scale on the way out'});
  // cold feed bins along Bricklebush Street, each a steel hopper on legs over a belt feeder
  const binLab = ['three quarter inch rock', 'half inch chips', 'crusher fines', 'recycled asphalt pavement'];
  for (let i = 0; i < 4; i++) {
    const cu = 7000 + i * 4000, x0 = X(cu - 1800), x1 = X(cu + 1800), y0 = Y(4200), y1 = Y(7800), i0 = X(cu - 600), i1 = X(cu + 600), j0 = Y(5600), j1 = Y(6400);
    line('structure', C.yellow, [P(x0, y0, 4000), P(x1, y0, 4000), P(x1, y1, 4000), P(x0, y1, 4000), P(x0, y0, 4000), P(i0, j0, 1600), P(i1, j0, 1600), P(x1, y0, 4000), P(x1, y1, 4000), P(i1, j1, 1600), P(i0, j1, 1600), P(x0, y1, 4000), P(i0, j1, 1600), P(i0, j0, 1600)], {part: HW + ' cold feed bin ' + (i + 1) + ', ' + binLab[i]});
    for (const [u, v] of [[cu - 1700, 4300], [cu + 1700, 4300], [cu + 1700, 7700], [cu - 1700, 7700]]) line('structure', C.yellow, [P(X(u), Y(v), 0), P(X(u), Y(v), 4000)], {part: 'cold feed bin leg'});
    line('structure', C.struct, rect(X(cu - 500), Y(5500), X(cu + 500), Y(6500), 1100), {part: 'belt feeder under bin ' + (i + 1)}, closed);
  }
  const conv = (label, a, b, w, col) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w / 2, ny = dx / L * w / 2;
    const q = [P(Math.round(X(a[0]) + nx), Math.round(Y(a[1]) + ny), a[2]), P(Math.round(X(b[0]) + nx), Math.round(Y(b[1]) + ny), b[2]), P(Math.round(X(b[0]) - nx), Math.round(Y(b[1]) - ny), b[2]), P(Math.round(X(a[0]) - nx), Math.round(Y(a[1]) - ny), a[2])];
    line('structure', col, q, {part: label + ', truss and belt'}, closed);
    hatch('structure', C.struct, q, 'lines', 400, 0, {part: label + ', belt'}, col);
    for (const t of [0.35, 0.7]) { const x = Math.round(X(a[0] + dx * t)), y = Math.round(Y(a[1] + dy * t)), z = Math.round(a[2] + (b[2] - a[2]) * t); line('structure', col, [P(Math.round(x + nx), Math.round(y + ny), 0), P(Math.round(x + nx), Math.round(y + ny), z), P(Math.round(x - nx), Math.round(y - ny), z), P(Math.round(x - nx), Math.round(y - ny), 0)], {part: label + ', support bent'}); }
  };
  conv(HW + ' cold feed collector belt', [5000, 6000, 800], [21500, 6000, 800], 900, C.yellow);
  conv(HW + ' slinger belt to the drum', [21500, 6000, 800], [25600, 11200, 4300], 900, C.yellow);
  box3(X(23000), Y(7700), X(24400), Y(9100), 2300, 700, HW + ' scalping screen on the slinger belt', C.struct);
  // counterflow drum mixer, inclined, with two riding rings and trunnions
  { const u0 = 26000, u1 = 38000, v = 12000, r = 1350, z0 = 3300, z1 = 2500;
    const ring = (u, zc, rr) => { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI * 2; o.push(P(X(u), Math.round(Y(v) + rr * Math.cos(a)), Math.round(zc + rr * Math.sin(a)))); } return o; };
    line('structure', C.brick, ring(u0, z0, r).concat(ring(u1, z1, r)).concat([P(X(u1), Y(v), z1 - r), P(X(u0), Y(v), z0 - r)]), {part: HW + ' counterflow drum mixer, 9 by 40 ft'});
    for (const u of [29000, 35000]) { const zc = Math.round(z0 + (z1 - z0) * (u - u0) / (u1 - u0)); line('structure', C.struct, ring(u, zc, r + 120), {part: 'drum riding ring'}); line('structure', C.struct, [P(X(u), Y(v - 1100), 0), P(X(u), Y(v - 900), zc - r), P(X(u), Y(v + 900), zc - r), P(X(u), Y(v + 1100), 0)], {part: 'drum trunnion frame'}); }
    box3(X(38200), Y(11000), X(39800), Y(13000), 1300, 2400, HW + ' drum burner housing', C.struct);
    line('structure', C.brick, [P(X(u0 + 200), Y(v), z0 + r), P(X(u0 + 200), Y(v), 5600), P(X(28000), Y(16500), 5600)], {part: 'exhaust duct from the drum to the baghouse'});
  }
  // baghouse and stack, with a thin steam plume
  box3(X(28000), Y(15000), X(35000), Y(19000), 0, 7500, HW + ' baghouse', C.white);
  line('structure', C.struct, [P(X(36200), Y(17000), 0), P(X(36200), Y(17000), 15000)], {part: 'baghouse exhaust stack'});
  line('structure', C.struct, circ(X(36200), Y(17000), 700, 15000, 10), {part: 'baghouse exhaust stack rim'}, closed);
  for (const [dz, per] of [[1200, 3.1], [2600, 4.3]]) line('structure', C.white, [P(X(36200), Y(17000), 15000 + dz), P(X(36600), Y(17300), 15600 + dz), P(X(36100), Y(17700), 16200 + dz), P(X(36700), Y(18100), 16800 + dz)], {part: 'steam plume over the stack', anim: {type: 'bob', mm: 500, period: per}});
  // heated binder tanks on saddles and the hot oil heater
  const tank = (u0, v, len, r, zc, label, col) => {
    const ring = (u) => { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI * 2; o.push(P(X(u), Math.round(Y(v) + r * Math.cos(a)), Math.round(zc + r * Math.sin(a)))); } return o; };
    line('structure', col, ring(u0).concat(ring(u0 + len)).concat([P(X(u0 + len), Y(v), zc - r), P(X(u0), Y(v), zc - r)]), {part: label});
    for (const u of [u0 + 1500, u0 + len - 1500]) line('structure', C.struct, [P(X(u), Y(v - r + 300), 0), P(X(u), Y(v + r - 300), 0), P(X(u), Y(v + r - 300), zc - r + 300), P(X(u), Y(v - r + 300), zc - r + 300)], {part: label + ', steel saddle'}, closed);
  };
  tank(24000, 22500, 12000, 1500, 2100, HW + ' binder tank 1, asphalt cement, hot oil jacketed', C.struct);
  tank(24000, 27500, 12000, 1500, 2100, HW + ' binder tank 2, polymer modified asphalt cement, hot oil jacketed', C.struct);
  box3(X(37000), Y(24000), X(39000), Y(26000), 0, 2400, HW + ' hot oil heater for the binder tanks', C.brick);
  line('structure', C.brick, [P(X(36000), Y(22500), 1200), P(X(37000), Y(24500), 1200), P(X(37000), Y(25500), 1200), P(X(36000), Y(27500), 1200)], {part: 'hot oil lines to the tank jackets'});
  line('structure', C.brick, [P(X(30000), Y(21000), 900), P(X(30000), Y(13500), 900), P(X(30000), Y(13500), 2500)], {part: 'binder line to the drum injection pump'});
  // drag slat conveyor up to two hot mix silos over the load out lane
  conv(HW + ' drag slat conveyor to the silos', [38200, 13600, 2200], [42000, 33500, 16800], 1200, C.yellow);
  const hsilo = (u, v, r, z0, h, label) => {
    const cx = X(u), cy = Y(v);
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line('structure', C.struct, [P(cx + dx * (r - 300), cy + dy * (r - 300), 0), P(cx + dx * (r - 300), cy + dy * (r - 300), z0)], {part: label + ', leg'});
    line('structure', C.white, circ(cx, cy, r, z0, 16), {part: label + ', cone ring'}, closed);
    line('structure', C.white, circ(cx, cy, r, z0 + h, 16), {part: label + ', top ring'}, closed);
    for (const a of [0.4, 2.0, 3.6, 5.2]) { const px = Math.round(cx + r * Math.cos(a)), py = Math.round(cy + r * Math.sin(a)); line('structure', C.curb, [P(cx, cy, z0 - 1600), P(px, py, z0), P(px, py, z0 + h), P(cx, cy, z0 + h + Math.round(r * 0.3))], {part: label + ', cone, shell and roof'}); }
    hatch('structure', C.white, vface(cx - r, cy - r, cx + r, cy - r, z0, z0 + h), 'lines', 600, 0, {part: label + ', insulated shell'}, C.curb);
    line('structure', C.struct, rect(cx - 400, cy - 400, cx + 400, cy + 400, z0 - 1600), {part: label + ', clam gate'}, closed);
  };
  hsilo(43000, 31500, 1800, 4800, 11000, HW + ' hot mix silo 1, base course');
  hsilo(43000, 35500, 1800, 4800, 11000, HW + ' hot mix silo 2, surface course');
  RCHK('silo 2', X(43000), Y(35500), 1800); RCHK('tank 2 end', X(36000), Y(27500), 1500);
  // truck scale on the way out
  hatch('paving', C.struct, rect(X(46200), Y(12000), X(48800), Y(30000)), 'cross', 600, 0, {part: HW + ' truck scale, 70 ft steel deck'}, C.curb);
  line('paving', C.white, [P(X(42000), Y(2500)), P(X(42000), Y(40500)), P(X(48500), Y(40500)), P(X(48500), Y(2500))], {part: 'load out lane edge stripe'});
  // stockpiles north of the bins
  pile(X(6000), Y(16800), 3000, 2800, 'stockpile of three quarter inch rock from the aggregate plant', C.curb);
  pile(X(13000), Y(17000), 3000, 2600, 'stockpile of half inch chips', C.struct);
  pile(X(20000), Y(17500), 2800, 2400, 'stockpile of crusher fines from the aggregate plant', C.white);
  RCHK('rock pile', X(6000), Y(16800), 3000); RCHK('chips pile', X(13000), Y(17000), 3000); RCHK('fines pile', X(20000), Y(17500), 2800);
  // buried duct bank from the control house to the burner and drum drive
  run('electrical', C.elec, [P(X(53000), Y(29000), 1500), P(X(53000), Y(29000), -760), P(X(40500), Y(14000), -760), P(X(40500), Y(14000), 300)], {part: 'buried duct bank, burner and drum drive leads'});
  line('electrical', C.elec, [P(X(40500), Y(14000), 300), P(X(39800), Y(12000), 1500)], {part: 'conduit up to the burner control panel'});
  // movers: a hot mix truck through the silos and over the scale, a loader feeding the bins
  mover('truck', C.brick, 'bottom dump hot mix truck under the silos', [P(X(43000), Y(3500)), P(X(43000), Y(40000)), P(X(47500), Y(40000)), P(X(47500), Y(3500)), P(X(43000), Y(3500))], 2400, 'pulling under the silo for a load of base course');
  mover('truck', C.yellow, 'wheel loader charging the cold feed bins', [P(X(5000), Y(10600)), P(X(19500), Y(10600)), P(X(19500), Y(12400)), P(X(5000), Y(12400)), P(X(5000), Y(10600))], 1500, 'topping off cold feed bin 2 with chips');
  say(X(40700), Y(11300), 'standing', 'checking the drum flame through the burner sight port', 4.0);
  say(X(31000), Y(25000), 'standing', 'reading the binder tank temperature gauge', 1.5);
  say(X(45900), Y(33500), 'standing', 'waving a truck forward under the clam gate', 3.0);
  say(X(31500), Y(19900), 'standing', 'checking a baghouse door seal for dust', 0.6);
  // stage 1: centerline, right of way lines and stakes every 20 ft by arc length
  const clPts = cs.filter((p, i) => i % 6 === 0 && inChunk(p[0], p[1], 18, 7)).map(p => P(p[0], p[1]));
  if (clPts.length > 1) line('lot', C.yellow, clPts, {part: HW + ' proposed centerline, survey line'});
  const rs = offAll(-18288).filter(p => inChunk(p[0], p[1], 18, 7)); if (rs.length > 1) line('lot', C.brick, rs, {part: HW + ' proposed right of way, south line'});
  const rn = offAll(18288).filter(p => inChunk(p[0], p[1], 18, 7)); if (rn.length > 1) line('lot', C.brick, rn, {part: HW + ' proposed right of way, north line'});
  console.log('ROW points south ' + rs.length + ' north ' + rn.length + ' centerline ' + clPts.length);
  const used = [];
  for (const [i, x, y] of stakes) { if (!inLot(x, y, 18, 7)) continue; used.push([i, x, y]); line('structure', C.yellow, [P(x, y, 0), P(x, y, 1200)], {part: 'centerline lath stake, station ' + sta(i) + ', flagged pink'}); }
  console.log('STAKES 18,7 ' + used.map(s => sta(s[0])).join(' '));
  { let h = 0; for (let j = 0; j < rs.length; j += 2) { const p = rs[j]; if (!inLot(p[0], p[1], 18, 7)) continue; line('structure', C.brick, [P(p[0] - 600, p[1] + 600, 0), P(p[0] - 600, p[1] + 600, 900)], {part: 'right of way hub and lath, south line'}); if (++h >= 5) break; } }
  { const s = used[used.length - 1]; if (s) sym('structure', C.sign, 'sign', P(s[1] + 2600, s[2] - 1800), 0, {text: 'Proposed ' + HW + ' centerline. Station ' + sta(s[0]) + '. Line runs on across Goldenhead Street toward the pass'}); }
  { const s = used[Math.floor(used.length / 2)]; if (s) say(s[1] - 900, s[2] + 900, 'standing', 'tying flagging on the stake at station ' + sta(s[0]), 2.4); }
  { const s = used[0]; if (s) say(s[1] + 1800, s[2] - 1500, 'standing', 'shooting the line across Senna Avenue with the total station', 0.8); }
  { const p = rs.find(q => inLot(q[0], q[1], 18, 7) && q[1] > Y(30000)); if (p) say(p[0] - 1400, p[1] + 700, 'standing', 'holding the prism rod on the south right of way hub', 3.7); }

  // ================================================================= 15,5 stage 5: culvert 2 joints 4 to 6 set on the bedding
  const X3 = (u) => 15 * S + PL + u, Y3 = (v) => 5 * S + PL + v;
  const c2 = 15240, t0 = 36000, t1 = 59600, rP = 762, jl = 2438;
  const inv2 = (v) => Math.round(-900 + 250 * (v - t0) / (t1 - t0));
  let nGone = 0;
  for (const r of recsIn('15:5')) if (r.agent === 'agent-orange' && r.meta && (/waiting beside the culvert 2 trench$/.test(r.meta.part || '') || /^come along and pipe puller chain on joint 3$/.test(r.meta.part || '') || /^steel trench shoring box in the culvert 2 trench$/.test(r.meta.part || '') || String(r.meta.text || '').startsWith(HW + ' cross culvert 2.'))) { push('remove', {id: r.id}); nGone++; }
  console.log('CULVERT REMOVED ' + nGone);
  for (let j = 4; j <= 6; j++) {
    const v = t0 + 300 + (j - 1) * jl, zc = inv2(v + jl / 2) + rP;
    const ringAt = (vv) => { const o = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI * 2; o.push(P(Math.round(X3(c2) + rP * Math.cos(a)), Y3(vv), Math.round(zc + rP * Math.sin(a)))); } return o; };
    line('structure', C.white, ringAt(v).concat(ringAt(v + jl)).concat([P(X3(c2), Y3(v + jl), zc - rP), P(X3(c2), Y3(v), zc - rP)]), {part: HW + ' culvert 2, 60 inch reinforced concrete pipe, joint ' + j});
  }
  { const z = inv2(51000) - 80; hatch('lot', C.struct, [P(X3(c2 - 1000), Y3(51000), z), P(X3(c2 + 1000), Y3(51000), z), P(X3(c2 + 1000), Y3(53300), z), P(X3(c2 - 1000), Y3(53300), z)], 'dots', 300, 0, {part: HW + ' culvert 2 bedding, third lift spread ahead of joint 7'}); }
  box3(X3(c2 - 1000), Y3(51300), X3(c2 + 1000), Y3(55300), -1050, 2400, 'steel trench shoring box moved ahead to joint 7', C.yellow);
  for (let i = 0; i < 3; i++) rcp(X3(c2 + 3000), Y3(38200 + i * 2000), jl, rP, 'reinforced concrete pipe, 60 inch, joint ' + (7 + i) + ' on the bank for culvert 2', C.white);
  line('structure', C.struct, [P(X3(c2 - 600), Y3(t0 + 300 + jl * 6 - 200), -50), P(X3(c2 - 600), Y3(t0 + 300 + jl * 5 + 400), -50)], {part: 'come along and pipe puller chain on joint 6'});
  sym('structure', C.sign, 'sign', P(X3(c2 + 3800), Y3(t0 - 1200)), 0, {text: HW + ' cross culvert 2. 60 inch pipe, about 23 m. Joints 1 to 6 set from the outlet, joints 7 to 9 on the bank'});
  say(X3(c2 + 1900), Y3(t0 + 300 + jl * 4 + 1200), 'standing', 'sighting joint 5 against the pipe laser', 4.4);
  say(X3(c2 + 2700), Y3(44700), 'standing', 'checking the gasket gap on joint 6 with a feeler', 1.2);

  // ================================================================= deepen 17,7 and 16,6
  D('17:7', HW + ' Aggregate Plant Office', [1358360, 614380, 1367360, 620880], 2438, [
    ['f', 'coffee maker on a small cart', C.int, 600, 450, 900],
    ['w', 'board of truck numbers and haul counts', C.sign, 1200, 1100, 1900],
    ['o', 'outlet for the ticket printer', 457],
    ['o', 'outlet by the superintendent desk', 1067],
    ['c', 'ceiling exhaust fan grille', C.int, 200, 40, {disc: 'interior'}],
    ['p', 'standing', 'reading tomorrow\'s tonnage off the haul board'],
  ]);
  D('17:7', HW + ' Crusher Wear Parts Shed', [1370360, 614380, 1378360, 621880], 3658, [
    ['f', 'pallet of cone crusher bowl liners', C.struct, 1400, 1200, 500],
    ['f', 'drum of gear oil on a dolly', C.brick, 700, 700, 900],
    ['w', 'pegboard of screen clamps and wedge bolts', C.struct, 1400, 1000, 2000],
    ['o', 'outlet for the impact wrench charger', 1067],
    ['c', 'shop light over the liner pallets', C.int, 280, 300, {disc: 'interior'}],
    ['p', 'standing', 'tagging a cracked return idler for scrap'],
  ]);
  D('17:7', HW + ' Crusher Crew Washhouse', [1381360, 614880, 1387360, 620880], 2438, [
    ['w', 'mirror over the boot wash sink', C.white, 800, 1100, 1800],
    ['w', 'hook rail of reflective vests', C.yellow, 1200, 1400, 1800],
    ['o', 'outlet for the boot dryer', 457],
    ['c', 'exhaust fan grille over the shower', C.int, 150, 40, {disc: 'interior'}],
    ['p', 'standing', 'hanging a dusty vest on the hook rail'],
  ]);
  D('17:7', HW + ' Crusher Motor Control Room', [1390360, 614880, 1397360, 620380], 2743, [
    ['f', 'spare motor starter bucket on a cart', C.elec, 800, 600, 900, {disc: 'electrical'}],
    ['w', 'one line diagram of the crusher power', C.sign, 1200, 1000, 1900],
    ['o', 'outlet for the laptop on the console', 1067],
    ['c', 'ceiling smoke detector', C.int, 120, 40, {disc: 'interior'}],
    ['p', 'standing', 'resetting the overload on the screen motor'],
  ]);
  D('16:6', HW + ' Geotech Field Lab', [1279112, 534632, 1289112, 542632], 2743, [
    ['f', 'proctor mold and hammer on the floor', C.struct, 600, 600, 500],
    ['w', 'boring log for B-2 pinned to the wall', C.sign, 900, 1100, 1900],
    ['o', 'outlet for the moisture scale', 1067],
    ['p', 'standing', 'splitting a split spoon sample from B-2'],
  ]);
  D('16:6', HW + ' Drill Crew Trailer', [1302112, 537632, 1311612, 542132], 2438, [
    ['f', 'cooler of ice water for the drill crew', C.plumb, 600, 450, 500],
    ['w', 'daily drill report clipboard', C.sign, 500, 1200, 1700],
    ['o', 'outlet for the radio charger', 1067],
    ['p', 'sitting', 'writing up the blow counts for the day'],
  ]);
  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
