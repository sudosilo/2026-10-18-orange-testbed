// Agent Orange 2026-12-22 a: highway stage 1 and 2 east. Claims 13,5 on the Sunrise Pass Highway alignment: centerline stakes and right of way,
// a ready mix batch plant, a haul scale, a crew trailer, a fuel and lube shed and a borrow pit with a pit shack. Deepens the 12,5 yard buildings.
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
  let seed = 1322; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' Sunrise Pass Highway: stakes are in from Dropseed Avenue to Inkweed Avenue and the batch plant on Pickleweed Avenue is going up.', part: 'Zion almanac board'});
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
  let s2 = 132291; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };

  // ---------------------------------------------------------------- movers with a seated driver
  const WHO = {wokenBy: "the highway survey party", how: "woke when the batch plant poured its first test load"};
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
  // ================================================================= 13,5 Sunrise Pass Highway batch plant and borrow yard
  // Second block on the alignment. Stage 1 staking continues east from 12,5; stage 2 materials: a ready mix batch plant
  // south of the right of way and a borrow pit in its north half, backfilled with select fill when the roadway is built.
  k.VSTREET[12] = 'Dropseed Avenue'; k.VSTREET[13] = 'Pickleweed Avenue'; k.VSTREET[14] = 'Inkweed Avenue'; k.HSTREET[5] = 'Desert Holly Street'; k.HSTREET[6] = 'Tobosa Street';
  const HW = 'Sunrise Pass Highway';
  const passY = (x) => { const c = [356616, 277368]; let best = null; for (let d = 500000; d < 1100000; d += 250) { const pa = 0.35 * Math.sin(d / (S * 7)) + 0.15 * Math.sin(d / (S * 2.3)), px = c[0] + d * Math.cos(pa); if (best === null || Math.abs(px - x) < Math.abs(best[0] - x)) best = [px, c[1] + d * Math.sin(pa)]; } return Math.round(best[1]); };
  const ox = 13 * S, oy = 5 * S, A0 = ox + PL, Y0 = oy + PL;
  const B = block(13, 5, {n: true, e: true}, HW + ' Batch Plant and Borrow Yard',
    [[600, 600], [22500, 600], [40000, 600], [60360, 600], [60360, 20000], [60360, 40000], [60360, 59800], [44000, 59800]],
    [[A0 + 15000, oy + CURB, A0 + 21000, Y0 + 600]]);
  const {X, Y} = B;
  const cv = (u) => passY(X(u)) - Y0; // centerline v at local u
  // ---------------------------------------------------------------- stage 1: centerline, right of way, hubs. Stations count on from 12,5 in feet (one stake every 20 ft).
  const CL = []; for (let u = 0; u <= 60960; u += 6096) CL.push(P(X(u), passY(X(u))));
  line('lot', C.yellow, CL, {part: HW + ' proposed centerline, survey line'});
  line('lot', C.brick, CL.map(p => P(p[0], p[1] - 18288)), {part: HW + ' proposed right of way, south line'});
  line('lot', C.brick, CL.map(p => P(p[0], p[1] + 18288)), {part: HW + ' proposed right of way, north line'});
  const sta = (i) => { const ft = i * 20; return Math.floor(ft / 100) + '+' + String(ft % 100).padStart(2, '0'); };
  CL.forEach((p, j) => { const i = 13 + j; line('structure', C.yellow, [P(p[0], p[1], 0), P(p[0], p[1], 1200)], {part: 'centerline lath stake, station ' + sta(i) + ', flagged pink'}); });
  for (const u of [0, 30480, 60960]) for (const sd of [-1, 1]) { const x = X(u), y = passY(x) + sd * 18288; line('structure', C.brick, [P(x, y, 0), P(x, y, 900)], {part: 'right of way hub and lath, ' + (sd < 0 ? 'south' : 'north') + ' line, station ' + sta(13 + u / 6096)}); }
  sym('structure', C.sign, 'sign', P(X(17000), Y(-1500)), 0, {text: HW + ' Batch Plant and Borrow Yard. Haul trucks enter here. Weigh in at the scale'});
  sym('structure', C.sign, 'sign', P(X(58000), Y(cv(58000) + 2500)), 0, {text: 'Proposed ' + HW + ' centerline. Station ' + sta(22) + '. Do not disturb stakes'});
  // ---------------------------------------------------------------- drive, scale, loading lane, haul road
  hatch('paving', C.struct, rect(X(15000), Y(0), X(21000), Y(15500), 0), 'dots', 1400, 0, {part: 'scale approach, compacted gravel'}, C.curb);
  hatch('paving', C.struct, rect(X(16300), Y(1500), X(19700), Y(14000), 100), 'lines', 500, 90, {part: 'truck scale deck, steel plate'}, C.curb);
  line('paving', C.curb, rect(X(16300), Y(1500), X(19700), Y(14000), 100), {part: 'truck scale deck edge angle'}, closed);
  hatch('paving', C.struct, rect(X(33500), Y(2500), X(52500), Y(8000), 0), 'dots', 1200, 0, {part: 'batch plant loading lane, concrete'}, C.curb);
  hatch('paving', C.struct, rect(X(33500), Y(15500), X(52500), Y(17500), 0), 'dots', 1400, 0, {part: 'plant haul road, watered base'}, C.curb);
  // ---------------------------------------------------------------- buildings, nearest the south poles first
  small(B, HW + ' Haul Scale Office', X(9000), Y(2500), X(14000), Y(7500), 'e', {H: 3048, ceil: 2438, fc: C.white, rc: C.struct, rc2: C.curb, roof: 'shedN', doorU: 900, facade: 'lines', facadePart: 'metal siding, scale side',
    items: [
      ['r', 'scale window counter', C.brick, 2200, 300, 4700, 900, 1067, {check: ['counter_height', 1067]}],
      ['r', 'scale indicator with the weight display', C.int, 2600, 400, 3200, 800, 1250],
      ['r', 'scale ticket printer that prints the weight and the time', C.int, 3500, 400, 3900, 800, 1150],
      ['r', 'card reader for haul accounts', C.int, 4100, 350, 4350, 600, 1150],
      ['r', 'cash drawer with nothing in it', C.struct, 2800, 950, 3500, 1350, 800],
      ['r', 'operator chair', C.int, 3000, 1700, 3600, 2300, 500],
      ['r', 'box of haul tickets filed by the day', C.struct, 1200, 4200, 1800, 4700, 1320],
      ['v', 'haul routes board, pit to berm', C.sign, 4850, 1500, 4850, 3800, 1000, 2000],
      ['r', 'two way radio charger', C.elec, 600, 1500, 1000, 1900, 1000],
    ],
    people: [['sitting', 'weighing a loaded mixer on the truck scale', 3300, 2900]]});
  small(B, HW + ' Crew Break Trailer', X(500), Y(9000), X(8500), Y(12700), 's', {H: 3048, ceil: 2438, fc: C.white, rc: C.curb, rc2: C.struct, roof: 'flat', water: true, doorU: 3500, facade: 'lines', facadePart: 'trailer siding, yard side',
    items: [
      ['r', 'folding table', C.white, 800, 1200, 2600, 2000, 740],
      ['r', 'second folding table', C.white, 4800, 1200, 6600, 2000, 740],
      ['r', 'counter with a hand sink and a coffee maker', C.int, 6800, 2900, 7700, 3500, 914, {check: ['counter_height', 914]}],
      ['r', 'first aid cabinet', C.brick, 2800, 3400, 3400, 3550, 1500],
      ['v', 'safety board with the tailgate topics', C.sign, 1000, 3550, 2500, 3550, 1000, 2000],
      ['r', 'water cooler', C.plumb, 7200, 300, 7600, 700, 1000],
      ['r', 'sign in clipboard on a wall shelf', C.struct, 4700, 200, 5300, 400, 1200],
    ],
    people: [['standing', 'signing in on the morning safety sheet', 5000, 900], ['standing', 'pouring coffee before the tailgate meeting', 6200, 2800], ['sitting', 'reading the haul road traffic plan', 1700, 2500]]});
  small(B, HW + ' Batch Plant Control House', X(26000), Y(2000), X(32000), Y(7000), 'e', {H: 3353, ceil: 2743, fc: C.yellow, rc: C.roof, rc2: C.struct, roof: 'gravel', doorU: 800, facade: 'lines', facadePart: 'steel siding, loading lane side',
    items: [
      ['r', 'batch control console with two monitors', C.int, 1500, 600, 3800, 1300, 914, {check: ['counter_height', 914]}],
      ['r', 'batch ticket printer that stamps the load time', C.int, 3900, 700, 4300, 1100, 1000],
      ['r', 'operator chair', C.int, 2400, 1700, 3000, 2300, 500],
      ['v', 'admixture dispenser panel', C.elec, 4850, 2000, 4850, 3200, 900, 1900],
      ['r', 'shelf of mix design binders', C.struct, 1500, 5500, 3500, 5850, 1829, {check: ['shelf_height', 1829]}],
      ['r', 'wall air conditioner', C.int, 4300, 5600, 4800, 5900, 1700],
      ['v', 'loader intercom and bin level lights', C.elec, 150, 1800, 150, 2600, 1200, 1700],
    ],
    people: [['sitting', 'setting the mix design on the batch panel', 2700, 2900], ['standing', 'logging batch tickets by the Zion minute', 4200, 3900]]});
  small(B, HW + ' Fuel and Lube Shed', X(53500), Y(2000), X(59500), Y(7000), 'w', {H: 3658, ceil: 3048, fc: C.struct, rc: C.brick, rc2: C.roof, roof: 'gableY', doorU: 2000, facade: 'lines', facadePart: 'steel siding, plant side',
    items: [
      ['r', 'drum rack of engine oil and hydraulic fluid', C.struct, 600, 3200, 2600, 4100, 1200],
      ['r', 'grease barrel with an air pump', C.brick, 3000, 4600, 3600, 5200, 1100],
      ['r', 'filter shelf', C.struct, 3800, 5500, 4700, 5850, 1829, {check: ['shelf_height', 1829]}],
      ['r', 'spill kit drum', C.yellow, 4300, 800, 4800, 1300, 900],
      ['v', 'hose reels for oil, grease and air', C.brick, 600, 5850, 2400, 5850, 1200, 2000],
      ['r', 'air compressor', C.int, 600, 1200, 1600, 2200, 1100],
    ],
    people: [['standing', 'filling a grease gun from the barrel pump', 3300, 3800]]});
  small(B, HW + ' Pit Foreman Shack', X(36000), Y(55400), X(40500), Y(59400), 's', {H: 2900, ceil: 2438, fc: C.brick, rc: C.struct, rc2: C.curb, roof: 'shedS', doorU: 700, facade: 'lines', facadePart: 'plywood siding, pit side',
    items: [
      ['r', 'plan table with the pit map', C.white, 800, 1500, 2400, 2500, 914],
      ['r', 'laser level case on a shelf', C.struct, 2800, 3500, 4100, 3850, 1219, {check: ['shelf_height', 1219]}],
      ['r', 'radio base station', C.elec, 3300, 1200, 3900, 1700, 900],
      ['v', 'pit cut depth chart', C.sign, 4350, 800, 4350, 2500, 1000, 1900],
    ],
    people: [['standing', 'marking the day\'s cut depth on the pit map', 1600, 3100]]});
  // ---------------------------------------------------------------- the batch plant
  silo(X(37500), Y(11500), 1800, 15240, 'cement silo, 100 ton');
  silo(X(41500), Y(11500), 1800, 15240, 'fly ash silo, 80 ton');
  silo(X(32500), Y(12500), 1200, 4000, 'batch water tank');
  for (const [u, v] of [[39000, 3800], [43000, 3800], [43000, 7000], [39000, 7000]]) line('structure', C.struct, [P(X(u), Y(v), 0), P(X(u), Y(v), 6500)], {part: 'charging frame leg'});
  line('structure', C.yellow, rect(X(39000), Y(3800), X(43000), Y(7000), 6500), {part: 'charging frame deck over the truck lane'}, closed);
  line('structure', C.yellow, rect(X(40000), Y(4600), X(42000), Y(6200), 7600), {part: 'aggregate and cement weigh hopper'}, closed);
  line('structure', C.struct, [P(X(41000), Y(5400), 6500), P(X(41000), Y(5400), 4300)], {part: 'charging chute into the mixer truck'});
  line('structure', C.struct, [P(X(37500), Y(10000), 13000), P(X(40500), Y(6000), 7700)], {part: 'cement screw conveyor to the weigh hopper'});
  line('structure', C.struct, [P(X(41500), Y(10000), 13000), P(X(41500), Y(6200), 7700)], {part: 'fly ash screw conveyor to the weigh hopper'});
  line('structure', C.struct, [P(X(37500), Y(13300), 1000), P(X(37500), Y(13300), 15240)], {part: 'cement silo fill pipe'});
  line('structure', C.int, rect(X(36700), Y(10700), X(38300), Y(12300), 16200), {part: 'silo top dust collector'}, closed);
  line('structure', C.yellow, rect(X(44500), Y(9500), X(50500), Y(13500), 3800), {part: 'four compartment aggregate bins, top rim'}, closed);
  ['washed sand', 'three quarter rock', 'pea gravel'].forEach((g, i) => line('structure', C.yellow, [P(X(46000 + i * 1500), Y(9500), 3800), P(X(46000 + i * 1500), Y(13500), 3800)], {part: 'bin divider, ' + g + ' side'}));
  line('structure', C.struct, [P(X(44500), Y(9300), 3800), P(X(50500), Y(9300), 3800)], {part: 'bin catwalk with handrail'});
  line('structure', C.struct, [P(X(47500), Y(9500), 1500), P(X(41000), Y(6200), 7600)], {part: 'inclined aggregate belt conveyor to the weigh hopper'});
  line('structure', C.struct, [P(X(47900), Y(9500), 1500), P(X(41400), Y(6200), 7600)], {part: 'conveyor walkway'});
  sym('vehicle', C.white, 'truck', P(X(41000), Y(14900)), Math.PI / 2, {part: 'pneumatic cement tanker unloading'});
  line('structure', C.struct, [P(X(39500), Y(14900), 900), P(X(37500), Y(13300), 1000)], {part: 'tanker blow hose to the silo fill pipe'});
  cyl(X(54000), Y(9000), 3000, 700, 1300, 'double wall diesel skid tank', C.yellow, 'structure');
  for (let i = 0; i < 4; i++) line('structure', C.white, circ(X(46700 + i * 300), Y(1800), 76, 0, 8).concat([P(X(46700 + i * 300) + 76, Y(1800), 305)]), {part: 'concrete test cylinder mold'});
  pile(X(46000), Y(24000), 3800, 3000, 'stockpile of three quarter rock for the plant', C.curb);
  pile(X(55000), Y(23500), 3500, 2800, 'stockpile of washed concrete sand for the plant', C.yellow);
  tractor(X(57500), Y(19000), 0, C.yellow, 'wheel loader parked by the sand pile, bucket down', true);
  // ---------------------------------------------------------------- the borrow pit, benched, in the north half of the right of way
  const ring = (u0, v0, u1, v1, z, wob, ph) => { const cu = (u0 + u1) / 2, cvv = (v0 + v1) / 2, ru = (u1 - u0) / 2, rv = (v1 - v0) / 2, o = []; for (let j = 0; j < 28; j++) { const a = j / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 1 + wob * Math.sin(j * 1.7 + ph); o.push(P(Math.round(X(cu + ru * Math.sign(c) * Math.pow(Math.abs(c), 0.4) * e)), Math.round(Y(cvv + rv * Math.sign(s) * Math.pow(Math.abs(s), 0.4) * e)), z)); } return o; };
  line('lot', C.brick, ring(5000, 41000, 33000, 51500, 0, 0.02, 0), {part: 'borrow pit rim, top of cut'}, closed);
  line('lot', C.brick, ring(6500, 41750, 31500, 50750, -1500, 0.02, 1), {part: 'borrow pit bench at 1.5 m'}, closed);
  line('lot', C.curb, ring(8000, 42500, 30000, 50000, -3000, 0.015, 2), {part: 'borrow pit floor, toe of cut'}, closed);
  hatch('lot', C.brick, rect(X(9500), Y(43500), X(28500), Y(49000), -3000), 'dots', 900, 0, {part: 'borrow pit floor, pit run sand and gravel'}, C.curb);
  for (const sd of [-1, 1]) { line('lot', C.curb, [P(X(5000), Y(46000 + sd * 2000), 0), P(X(8500), Y(46000 + sd * 2000), -3000)], {part: 'west haul ramp edge'}); line('lot', C.curb, [P(X(19500 + sd * 2000), Y(41000), 0), P(X(19500 + sd * 2000), Y(43500), -3000)], {part: 'south haul ramp edge'}); }
  line('vehicle', C.yellow, rect(X(26000), Y(45000), X(29000), Y(49500), 200), {part: 'excavator in the pit, house and cab'}, closed);
  line('vehicle', C.yellow, [P(X(27500), Y(49500), 0), P(X(27500), Y(51500), 1800), P(X(27500), Y(50800), -2600)], {part: 'excavator boom and stick in the north face'});
  pile(X(10000), Y(26000), 4000, 3200, 'stockpile of pit run for the sound berms', C.brick);
  line('structure', C.int, rect(X(1500), Y(37000), X(2600), Y(38100), 2300), {part: 'portable toilet at the pit road'}, closed);
  sym('structure', C.sign, 'sign', P(X(3500), Y(52500)), 0, {text: HW + ' borrow pit. Benched 1.5 m. Haul trucks only past this sign'});
  // ---------------------------------------------------------------- movers with drivers
  mover('truck', C.white, 'ready mix truck with a trial load', [P(X(34500), Y(5300)), P(X(51500), Y(5300)), P(X(51500), Y(16500)), P(X(34500), Y(16500)), P(X(34500), Y(5300))], 2400, 'driving a trial load of concrete around the plant');
  mover('truck', C.brick, 'end dump hauling pit run from the borrow pit', [P(X(22000), Y(46000), -3000), P(X(8500), Y(46000), -3000), P(X(5000), Y(46000), 0), P(X(2000), Y(42000), 0), P(X(2000), Y(23000), 0), P(X(5000), Y(20500), 0), P(X(16000), Y(20500), 0), P(X(17500), Y(23000), 0), P(X(17500), Y(38000), 0), P(X(19500), Y(41000), 0), P(X(19500), Y(43500), -3000), P(X(22000), Y(46000), -3000)], 2600, 'hauling pit run to the berm fill stockpile');
  // ---------------------------------------------------------------- people outside
  say(X(14300), Y(800), 'standing', 'flagging a cement tanker into the yard', 1.57);
  say(X(45500), Y(2800), 'standing', 'running a slump cone test on the first load', 0);
  say(X(47800), Y(2800), 'standing', 'casting test cylinders from the trial batch', 0);
  say(X(49500), Y(8600), 'standing', 'checking the aggregate bin levels', 3.14);
  say(X(43800), Y(15000), 'standing', 'hooking the tanker hose to the silo fill pipe', 3.14);
  say(X(55500), Y(10600), 'standing', 'pumping diesel into a jerry can for the light plant', 3.14);
  person(P(X(25000), Y(44200), -3000), 0, 'standing', 'climbing into the excavator cab'); usedIn('13,5').add('climbing into the excavator cab');
  person(P(X(14000), Y(49000), -3000), 0, 'standing', 'checking pit floor grade with a laser receiver'); usedIn('13,5').add('checking pit floor grade with a laser receiver');
  { const u = 38000; say(X(u), passY(X(u)) - 2500, 'standing', 'setting the total station over a control point', 0.3); }
  { const u = 50000; say(X(u) + 700, passY(X(u)) + 18288, 'standing', 'holding a prism pole beside a right of way hub', 3.4); }
  { const u = 54864; say(X(u) + 700, passY(X(u)) + 300, 'standing', 'driving a lath stake at station ' + sta(22), 3.14); }

  // ================================================================= deepen the 12,5 yard buildings
  const X5 = (u) => 12 * S + PL + u, Y5 = (v) => 5 * S + PL + v;
  D('12,5', HW + ' Field Office', [X5(2000), Y5(1800), X5(14000), Y5(9500)], 2743, [
    ['f', 'second engineer desk with a laptop', C.struct, 1600, 800, 760],
    ['f', 'water cooler', C.plumb, 400, 400, 1100],
    ['f', 'flat file of right of way maps', C.struct, 1200, 900, 1000],
    ['w', 'whiteboard of survey crew assignments', C.sign, 1800, 1000, 2000],
    ['w', 'aerial photo of the pass mosaic', C.sign, 2400, 1100, 2000],
    ['o', 'desk outlet', 457], ['o', 'plotter outlet', 457],
    ['c', 'smoke detector', C.int, 150, 60, {disc: 'interior'}],
    ['p', 'sitting', 'checking stake out notes against the plans'],
    ['p', 'standing', 'pinning the batch plant site plan on the wall'],
  ]);
  D('12,5', HW + ' Materials Lab', [X5(16000), Y5(1800), X5(26000), Y5(9500)], 2743, [
    ['f', 'balance on a stand', C.int, 600, 500, 950],
    ['f', 'slump cone and rod on a cart', C.struct, 700, 500, 900],
    ['f', 'sample bags of pit run on a pallet', C.brick, 1100, 1100, 600],
    ['w', 'sample bag shelf', C.struct, 1500, 300, 1829, {check: ['shelf_height', 1829]}],
    ['o', 'bench outlet', 1067],
    ['c', 'exhaust fan grille', C.int, 200, 60, {disc: 'interior'}],
    ['p', 'standing', 'weighing a soil sample for moisture'],
  ]);
  D('12,5', HW + ' Equipment Shop', [X5(46000), Y5(1500), X5(60000), Y5(15000)], 3658, [
    ['f', 'hydraulic hose crimper on a cart', C.brick, 900, 700, 1100],
    ['f', 'parts washer', C.struct, 1200, 800, 950],
    ['f', 'drum of hydraulic oil', C.brick, 0, 0, 900, {r: 290}],
    ['f', 'track roller stand', C.struct, 900, 900, 700],
    ['w', 'welding curtain', C.brick, 1800, 0, 1900],
    ['w', 'tool board of track wrenches', C.struct, 1500, 1000, 2000],
    ['o', 'bench outlet', 1067], ['o', 'welder outlet', 1219],
    ['c', 'high bay light', C.elec, 250, 100, {disc: 'interior'}],
    ['p', 'standing', 'crimping a new hose for the excavator boom'],
    ['p', 'standing', 'washing track rollers in the parts washer'],
  ]);
  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
