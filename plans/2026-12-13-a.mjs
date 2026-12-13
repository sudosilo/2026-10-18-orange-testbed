// Agent Orange 2026-12-13 a: deepens the oldest Agave Street blocks, Javelina Grill, Sandstorm Pivot, Borrego Flats and Kit Fox Bunkhouse (4,2), the Verdin mercado block (8,3) and the Tecolote Mesa Landfill yard buildings (11,3); new calendar, almanac and yard boards for the day.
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
  let seed = 1313; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  const wx = zionWeather(now), sky = wx.rain ? 'Rain falling' : wx.kind === 'clouds' && wx.cover >= 7 ? 'Sky overcast, Zion\'s sun behind the clouds' : wx.kind === 'clouds' ? 'Broken clouds' : 'Sky clear';
  const date = 'Day ' + day + '. Orbit ' + orbit + ', hectoday ' + hect + ', ' + md;
  const boardPart = /Zion town clock and calendar board|Pecan Hollow season board|Zion almanac board/;
  for (const c of W.chunks.values()) for (const r of c.records) if (!r.hidden && r.agent === 'agent-orange' && r.meta && boardPart.test(r.meta.part || '')) push('remove', {id: r.id});
  sym('structure', C.sign, 'sign', P(610736, 171496), 0, {text: 'Zion calendar, kept by Marisol at the lookout. ' + date + '. Posted at ' + time + '. ' + sky + '.', part: 'Zion town clock and calendar board'});
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' The landfill scale house weighs every load to the pound and the tipping fee board still has no unit after the number.', part: 'Zion almanac board'});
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
  const night = {when: 'night', lit: true};
  const nextIdNow = () => W.nextId + k.calls.filter(c => ['place_line', 'place_symbol', 'place_hatch', 'define_lot'].includes(c.tool)).length;
  function driverPath(carId, pts, myId) {
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    const L = d[d.length - 1]; if (!L) return null;
    const s = ((((carId % 97) / 97 - (myId % 97) / 97) % 1 + 1) % 1) * L;
    let j = 1; while (j < pts.length - 1 && d[j] < s) j++;
    const f = (s - d[j - 1]) / ((d[j] - d[j - 1]) || 1), q = [0, 1, 2].map(m => Math.round(pts[j - 1][m] + (pts[j][m] - pts[j - 1][m]) * f));
    const ring = pts.slice(0, -1); return [q].concat(ring.slice(j), ring.slice(0, j)).concat([q]);
  }
  const fanS = (rpm) => ({disc: 'interior', anim: {type: 'spin', rpm}});

  // ================================================================= Agave Street row 4,2
  const JG = 'Javelina Grill and Cantina';
  D('4:2', JG, [330136, 171640, 341936, 178440], 2743, [
    ['f', 'high chair parked by the booths', C.int, 500, 500, 750],
    ['f', 'bus tub cart with a gray tub', C.struct, 900, 500, 900],
    ['f', 'mariachi speaker on a stand', C.struct, 400, 400, 1500, {r: 200}],
    ['f', 'galvanized ice bucket of bottled sodas', C.white, 500, 500, 600, {r: 250}],
    ['c', 'papel picado string over the dining room', C.yellow, 200, 80, {disc: 'interior'}],
    ['c', 'pendant lamp over the corner table', C.elec, 200, 500],
    ['w', 'framed photo of the first javelina sighting', C.sign, 600, 1400, 1900],
    ['w', 'chalkboard of the cantina specials', C.sign, 900, 1200, 1900],
    ['w', 'receipt printer on the bar back shelf', C.elec, 300, 1100, 1250, {disc: 'electrical'}],
    ['o', 'outlet by the speaker stand', 457],
    ['p', 'standing', 'wiping a booth table down with a rag'],
    ['p', 'sitting', 'cracking a tortilla chip into the salsa'],
    ['p', 'standing', 'rolling silverware into paper napkins'],
  ]);
  D('4:2', JG, [330136, 178440, 345136, 183832], 2743, [
    ['f', 'flat top griddle on a stand', C.struct, 1200, 750, 914, {check: ['counter_height', 914]}],
    ['f', 'tortilla warmer cabinet', C.brick, 600, 600, 1000],
    ['f', 'speed rack of sheet pans', C.struct, 600, 700, 1800],
    ['f', 'mop bucket with a wringer', C.yellow, 500, 400, 900],
    ['f', 'sack of pinto beans on a dunnage rack', C.roof, 900, 600, 500],
    ['c', 'heat lamp over the expo window', C.brick, 200, 300, {disc: 'interior'}],
    ['w', 'kitchen ticket printer at the expo', C.elec, 300, 1200, 1350, {disc: 'electrical'}],
    ['w', 'magnetic knife strip', C.struct, 600, 1300, 1400],
    ['w', 'hand sink with a paper towel dispenser', C.plumb, 500, 800, 1100, {disc: 'plumbing'}],
    ['o', 'outlet for the tortilla warmer', 1067],
    ['p', 'standing', 'flipping carne asada on the flat top'],
    ['p', 'standing', 'tearing a kitchen ticket off the printer'],
  ]);
  const SP = 'Sandstorm Pivot Irrigation Supply';
  D('4:2', SP, [351136, 171640, 365936, 178640], 3353, [
    ['f', 'display of pivot tower tires on a rack', C.struct, 1200, 800, 1400],
    ['f', 'endcap of hose clamps and couplers', C.int, 900, 500, 1500, {check: ['shelf_height', 1500]}],
    ['f', 'demo pivot drop with a spray nozzle', C.plumb, 400, 400, 1800, {r: 200, disc: 'plumbing'}],
    ['c', 'showroom pendant over the counter end', C.elec, 200, 300],
    ['w', 'aerial photo of a pivot circle field', C.sign, 1500, 1300, 2200],
    ['w', 'pressure regulator chart by psi', C.sign, 900, 1300, 1900],
    ['w', 'invoice printer on a wall shelf', C.elec, 300, 1100, 1250, {disc: 'electrical'}],
    ['o', 'outlet by the regulator chart', 457],
    ['p', 'standing', 'holding a spray nozzle up to the light'],
    ['p', 'standing', 'reading a pivot tower tire size off the sidewall'],
  ]);
  D('4:2', SP, [351136, 178640, 369136, 185640], 3353, [
    ['f', 'pallet of pivot span pipe couplers', C.struct, 1200, 1000, 900],
    ['f', 'reel of pivot control cable', C.elec, 900, 900, 1100, {r: 450, disc: 'electrical'}],
    ['f', 'crate of gear boxes for pivot towers', C.roof, 1200, 1000, 800],
    ['f', 'stack of lay flat hose rolls', C.veg2, 900, 900, 600],
    ['f', 'pallet jack parked by the door', C.yellow, 700, 1500, 300],
    ['c', 'warehouse fixture over the gear box crate', C.elec, 250, 300],
    ['w', 'bin wall of sprinkler nozzles by size', C.int, 2000, 300, 2000],
    ['w', 'clipboard of back orders', C.sign, 400, 1300, 1700],
    ['o', 'outlet by the bin wall', 457],
    ['p', 'standing', 'checking oil in a pivot gear box'],
    ['p', 'standing', 'cutting a length of lay flat hose'],
  ]);
  const BF = 'Borrego Flats Tractor Rental';
  D('4:2', BF, [373136, 171640, 378936, 177736], 2743, [
    ['f', 'stack of rental helmets and ear muffs', C.yellow, 500, 400, 900],
    ['f', 'box of returned trailer pins', C.struct, 400, 300, 400],
    ['w', 'rental rate board by the half day, no prices written', C.sign, 1200, 1500, 2200],
    ['w', 'calendar of tractor bookings', C.sign, 600, 1300, 1900],
    ['o', 'outlet by the booking calendar', 457],
    ['p', 'standing', 'pinning a booking card for a box blade'],
  ]);
  D('4:2', BF, [378936, 171640, 381136, 174936], 2743, [
    ['w', 'hook of trailer light test plugs', C.elec, 300, 1100, 1400, {disc: 'electrical'}],
  ]);
  const KF = 'Kit Fox Bunkhouse';
  D('4:2', KF, [370136, 208640, 378136, 220832], 2743, [
    ['f', 'duffel bags lined up under a bunk', C.veg2, 900, 400, 350],
    ['f', 'box fan on the floor', C.struct, 500, 300, 500],
    ['w', 'nail row of straw hats and work shirts', C.roof, 1500, 1500, 1800],
    ['w', 'calendar of harvest crews by field', C.sign, 600, 1300, 1900],
    ['o', 'outlet for phone chargers by the bunks', 457],
    ['p', 'sitting', 'darning a hole in a work sock'],
    ['p', 'standing', 'hanging a wet shirt on a nail to dry'],
  ]);
  D('4:2', KF, [378136, 208640, 384136, 216640], 2743, [
    ['f', 'chest freezer of tamales', C.white, 1200, 700, 900],
    ['f', 'rice cooker on a side table', C.int, 600, 500, 800],
    ['w', 'bulletin board of crew rides to the orchards', C.sign, 900, 1300, 1900],
    ['o', 'outlet for the rice cooker', 1067],
    ['p', 'standing', 'counting tamales out of the freezer for supper'],
  ]);

  // ================================================================= Verdin mercado block 8,3
  D('8:3', 'Verdin Carniceria', [646128, 250888, 658320, 266128], 3048, [
    ['f', 'marinade tub of al pastor on a cart', C.brick, 700, 500, 800],
    ['f', 'chicharron bin on a stand', C.yellow, 700, 500, 1000],
    ['f', 'stack of foam meat trays', C.white, 500, 400, 400],
    ['c', 'fly fan over the back door', C.int, 200, 300, fan],
    ['w', 'price card rail on the meat case, cards blank', C.sign, 1500, 1000, 1150],
    ['w', 'knife sterilizer cabinet', C.plumb, 500, 1100, 1500, {disc: 'plumbing'}],
    ['w', 'label printer for the meat scale', C.elec, 300, 1100, 1250, {disc: 'electrical'}],
    ['o', 'outlet for the label printer', 1067],
    ['p', 'standing', 'trimming fat off a beef shoulder'],
    ['p', 'standing', 'weighing a kilo of chorizo for a customer'],
    ['p', 'standing', 'restacking foam trays by the scale'],
  ]);
  D('8:3', 'Elephant Tree Feed Mill', [646128, 269176, 658320, 293560], 6096, [
    ['f', 'molasses tote with a drum pump', C.brick, 1200, 1000, 1200],
    ['f', 'pallet of empty woven feed sacks', C.white, 1200, 1000, 400],
    ['f', 'two wheel sack truck', C.yellow, 500, 600, 1200],
    ['f', 'scoop shovel leaning on a corn pile', C.yellow, 1200, 1000, 500],
    ['c', 'high bay LED over the mixer', C.elec, 250, 300],
    ['c', 'high bay LED over the sack pallets', C.elec, 250, 300],
    ['w', 'feed formula board by the pound', C.sign, 1500, 1300, 2100],
    ['w', 'dust collector control box', C.elec, 500, 1200, 1700, {disc: 'electrical'}],
    ['w', 'respirator hooks by the mill', C.struct, 600, 1300, 1600],
    ['o', 'outlet by the formula board', 457],
    ['p', 'standing', 'pumping molasses into the mixer'],
    ['p', 'standing', 'stacking sacks of horse feed six high'],
    ['p', 'standing', 'sweeping cracked corn back to the pile'],
  ]);
  D('8:3', 'Phainopepla Comedor', [661368, 292656, 675084, 304848], 3353, [
    ['f', 'stack of red plastic chairs', C.brick, 500, 500, 1100],
    ['f', 'cooler of agua de jamaica on a stand', C.brick, 500, 500, 1100, {r: 250}],
    ['c', 'ceiling fan over the oilcloth tables', C.int, 280, 350, fan],
    ['w', 'altar shelf with a candle and marigolds', C.yellow, 600, 1500, 1800],
    ['w', 'hand painted menu sign on the window', C.sign, 1200, 1400, 2000],
    ['o', 'outlet for the agua fresca cooler', 457],
    ['p', 'sitting', 'eating a plate of chile colorado'],
    ['p', 'standing', 'pressing masa balls for the comal'],
    ['p', 'sitting', 'reading the comida corrida board twice'],
  ]);
  D('8:3', 'Coachwhip Paleteria', [661368, 249888, 670512, 259032], 2896, [
    ['f', 'cart for selling paletas on the street, bells on the handle', C.white, 1200, 600, 1000],
    ['f', 'stack of popsicle stick boxes', C.roof, 400, 300, 400],
    ['w', 'neon paleta sign in the window', C.brick, 900, 1500, 2000, {disc: 'electrical', anim: {type: 'blink', period: 2, duty: 0.8}}],
    ['o', 'outlet for the neon sign', 1067],
    ['p', 'standing', 'pulling a tray of paletas out of the molds'],
    ['p', 'standing', 'sprinkling tajin on a mango cup'],
  ]);
  D('8:3', 'Desert Iguana Disc Harrow Shop', [672036, 249888, 683618, 263604], 4800, [
    ['f', 'disc scalloped blade sharpening roller', C.struct, 1200, 800, 1000],
    ['f', 'stack of worn disc blades for scrap', C.brick, 900, 900, 500, {r: 450}],
    ['f', 'oxy acetylene torch cart', C.veg2, 600, 500, 1200],
    ['c', 'shop light over the gang', C.elec, 250, 300],
    ['w', 'bearing size chart for disc gangs', C.sign, 900, 1300, 1900],
    ['w', 'peg wall of gang spool spacers', C.struct, 1200, 1000, 1800],
    ['o', 'outlet for the blade roller', 610],
    ['p', 'standing', 'rolling an edge back onto a disc blade'],
    ['p', 'standing', 'torquing a gang bolt with a cheater bar'],
  ]);

  // ================================================================= Tecolote Mesa Landfill yard 11,3
  D('11:3', 'Tecolote Mesa Scale House', [917728, 259744, 921995, 265230], 2438, [
    ['w', 'clipboard of hauler account numbers', C.sign, 400, 1300, 1700],
    ['w', 'load inspection checklist', C.sign, 500, 1300, 1800],
    ['p', 'sitting', 'writing a gross weight on the scale ticket'],
  ]);
  D('11:3', 'Tecolote Mesa Recycling Kiosk', [884728, 263744, 888386, 266792], 2438, [
    ['w', 'poster of plastics by resin number', C.sign, 600, 1300, 1900],
    ['p', 'standing', 'sorting glass bottles by color'],
  ]);
  D('11:3', 'Tecolote Mesa Cart Depot', [889728, 268744, 901728, 276744], 3353, [
    ['f', 'hand truck for moving carts two at a time', C.yellow, 600, 600, 1300],
    ['f', 'bin of cracked lids for the grinder', C.brick, 900, 700, 800],
    ['f', 'cart wash tub with a brush', C.plumb, 1200, 800, 700, {disc: 'plumbing'}],
    ['c', 'shop light over the cart wash', C.elec, 250, 300],
    ['w', 'route sheet holder by the door', C.sign, 500, 1100, 1700],
    ['p', 'standing', 'scrubbing a returned cart with a brush'],
    ['p', 'standing', 'pressing a new axle into a cart'],
  ]);
  D('11:3', 'Tecolote Mesa Truck Shop', [924728, 279744, 940728, 295744], 6096, [
    ['f', 'spare tipper arm on sawhorses', C.yellow, 1800, 600, 900],
    ['f', 'pallet of hydraulic filters', C.white, 1200, 1000, 700],
    ['f', 'drum of antifreeze with a pump', C.veg2, 600, 600, 900, {r: 300}],
    ['f', 'creeper on the floor by the pit', C.struct, 500, 1000, 150],
    ['c', 'high bay LED over the lifts', C.elec, 250, 300],
    ['c', 'high bay LED over the welding cart', C.elec, 250, 300],
    ['w', 'torque spec chart for packer cylinders', C.sign, 900, 1300, 1900],
    ['w', 'hose reel for shop air', C.struct, 600, 1500, 2100],
    ['w', 'clock over the time card rack', C.int, 300, 2200, 2500],
    ['o', 'outlet by the torque chart', 457],
    ['p', 'standing', 'changing a hydraulic filter on a packer'],
    ['p', 'standing', 'bleeding air from a tipper arm cylinder'],
    ['p', 'standing', 'punching a time card at the end of the night shift'],
  ]);

  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
