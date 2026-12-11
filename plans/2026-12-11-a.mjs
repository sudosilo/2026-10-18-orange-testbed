// Agent Orange 2026-12-11 a: deepens the oldest warehouse blocks (Desert Chicory 8,5, Pipevine 9,5, Saltgrass Freight 8,2) and Rimrock Bench Farm (11,2), where a fertilizer spreader replaces the finished grain drill; new calendar, almanac and yard boards for the day.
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
  let seed = 1211; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' The Saltgrass dock sends fertilizer sacks out to Rimrock Bench for the tillering wheat, and the freight bill has a line for charges with nothing written on it.', part: 'Zion almanac board'});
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

  // ================================================================= Rimrock Bench Farm 11,2: the drill is done, the wheat is tillering
  // the grain drill and its driver go home; a spreader top dresses the same west field on the same passes
  const drill = recsIn('11:2').find(r => r.id === 37182), drillDriver = recsIn('11:2').find(r => r.id === 37183);
  if (drill && drillDriver) {
    push('remove', {id: 37183}); push('remove', {id: 37182});
    const pts = drill.meta.anim.pts, speed = 2800, [x, y, z] = pts[0];
    const tractor = [[-1200, -1800, 0], [1200, -1800, 0], [1200, 2600, 0], [-1200, 2600, 0], [-1200, -1800, 0], [-1200, -1800, 2900], [1200, -1800, 2900], [1200, 600, 2900], [-1200, 600, 2900], [-1200, -1800, 2900], [-1200, 2600, 1500], [1200, 2600, 1500], [1200, -1800, 0]];
    const spreader = tractor.concat([[0, -1800, 500], [0, -2600, 500], [-1100, -2600, 700], [1100, -2600, 700], [1100, -5600, 700], [-1100, -5600, 700], [-1100, -2600, 700], [-1300, -2600, 1900], [1300, -2600, 1900], [1300, -5600, 1900], [-1300, -5600, 1900], [-1300, -2600, 1900], [-1300, -5600, 1900], [-600, -6100, 600], [-1100, -6400, 600], [-600, -6700, 600], [-100, -6400, 600], [-600, -6100, 600], [600, -6100, 600], [100, -6400, 600], [600, -6700, 600], [1100, -6400, 600], [600, -6100, 600]]);
    const id = nextIdNow();
    line('vehicle', C.yellow, spreader.map(([a, b, c]) => P(x + a, y + b, z + c)), {part: 'row crop tractor pulling a twin spinner fertilizer spreader, top dressing the wheat', anim: {type: 'path', speed, pts}, farmStage: 'wheat:tillering'});
    const rid = nextIdNow(), dp = driverPath(id, pts, rid), name = pool[ni++], text = 'top dressing the tillering wheat with the spreader';
    named.push(name + ': ' + text); usedIn('11:2').add(text);
    sym('activity', C.person, 'person', dp[0], 0, {pose: 'walking', activity: text, name, awake: true, wokenBy: 'the first tractor on Rimrock Bench', how: 'woke to the drill turning the field', layer: 1, driving: id, anim: {type: 'path', speed, pts: dp}, farmStage: 'wheat:tillering'});
  } else console.log('DRILL RIG NOT FOUND');
  // flood water down the wheat rows from the head ditch
  say(913400, 196300, 'standing', 'starting siphon tubes to flood the east wheat', 1.57);
  say(890400, 196200, 'standing', 'shoveling a check dam in a wheat furrow', 1.57);
  for (const c of k.calls.slice(-2)) c.args.meta.farmStage = 'wheat:tillering';
  line('lot', C.plumb, [P(908300, 196900, 0), P(908900, 194200, 0), P(908400, 191500, 0), P(909100, 188600, 0)], {part: 'flood water running down a wheat furrow', farmStage: 'wheat:tillering'});
  line('lot', C.plumb, [P(886900, 196900, 0), P(887400, 193800, 0), P(886800, 190900, 0), P(887500, 187900, 0)], {part: 'flood water running down a wheat furrow', farmStage: 'wheat:tillering'});
  D('11:2', 'Rimrock Bench Equipment Shed', [909728, 221496, 933728, 231496], 5486, [
    ['f', 'pallet of ammonium sulfate sacks for top dressing', C.white, 1200, 1000, 1100],
    ['f', 'second pallet of fertilizer sacks, half used', C.white, 1200, 1000, 700],
    ['f', 'stack of suitcase weights for the front of the tractor', C.struct, 900, 500, 800],
    ['f', 'post hole auger on its three point frame', C.yellow, 1500, 900, 1200],
    ['f', 'bucket of grease guns and tubes', C.brick, 400, 400, 450, {r: 200}],
    ['c', 'shop light on a chain', C.elec, 250, 300],
    ['c', 'shop light on a chain, east bay', C.elec, 250, 300],
    ['w', 'chains and binders hanging on hooks', C.struct, 1500, 1000, 2000],
    ['w', 'calibration chart for the spreader', C.sign, 500, 1300, 1800],
    ['o', 'outlet for the tractor block heater', 457],
    ['p', 'standing', 'greasing the swather knife guards'],
    ['p', 'standing', 'slitting a fertilizer sack into the spreader bucket'],
  ]);
  D('11:2', 'Rimrock Bench Farm Shop', [891728, 204496, 903728, 214496], 4877, [
    ['f', 'parts washer tub on legs', C.plumb, 900, 600, 900],
    ['f', 'hydraulic press, twenty ton', C.brick, 900, 600, 1900],
    ['f', 'spreader spinner fins on a cart, new and worn', C.yellow, 900, 600, 800],
    ['w', 'oil and grease chart by machine', C.sign, 600, 1300, 1900],
    ['o', 'outlet for the parts washer pump', 457],
    ['p', 'standing', 'bolting new fins on a spreader spinner'],
  ]);
  D('11:2', 'Rimrock Bench Farmhouse', [891728, 222496, 897228, 231496], 2743, [
    ['w', 'farm ledger shelf, one book open to fertilizer', C.int, 600, 1000, 1400],
    ['p', 'sitting', 'writing the fertilizer order in a ledger with no prices'],
  ]);
  // every new record on the farm block carries farm: true
  for (const c of k.calls) { const a = c.args; if (!a || !['place_line', 'place_symbol', 'place_hatch'].includes(c.tool)) continue;
    const p0 = a.at || a.pts[0]; if (k.ck(p0[0], p0[1]) === '11:2') a.meta = Object.assign(a.meta || {}, {farm: true}); }

  // ================================================================= Desert Chicory 8,5
  D('8:5', 'Desert Chicory Produce Warehouse', [672600, 408384, 701128, 445960], 9144, [
    ['f', 'pallet of honeydew cartons, shrink wrapped', C.veg, 1200, 1000, 1500],
    ['f', 'pallet floor scale with a readout post', C.struct, 1500, 1500, 100],
    ['f', 'cull bin of soft melons for the compost', C.brick, 1200, 1200, 900],
    ['f', 'quality control table with a refractometer and knives', C.white, 1800, 750, 914, {check: ['counter_height', 914]}],
    ['f', 'stack of empty wooden field bins', C.roof, 1200, 1200, 2000],
    ['f', 'electric pallet jack parked by the scale', C.yellow, 700, 1800, 1300],
    ['f', 'pallet of red onion sacks waiting for a truck', C.brick, 1200, 1000, 1400],
    ['c', 'high bay LED over the staging floor', C.elec, 250, 200],
    ['c', 'high bay LED over the rack aisles', C.elec, 250, 200],
    ['c', 'high bay LED by the docks', C.elec, 250, 200],
    ['c', 'destratification fan over the ripening room', C.int, 900, 400, fanS(40)],
    ['w', 'dock door light switch panel', C.elec, 500, 1200, 1700, {disc: 'electrical'}],
    ['w', 'pallet tag clipboard rack', C.sign, 600, 1200, 1700],
    ['w', 'emergency eyewash station', C.plumb, 400, 900, 1500, {disc: 'plumbing'}],
    ['o', 'outlet for the pallet jack charger', 610],
    ['o', 'outlet by the quality control table', 1067],
    ['p', 'standing', 'probing pulp temperature in a honeydew carton'],
    ['p', 'standing', 'tagging a pallet for the morning truck'],
    ['p', 'standing', 'sweeping onion skins off the floor'],
    ['p', 'standing', 'sorting soft melons into the cull bin'],
  ]);
  D('8:5', 'Desert Chicory Carton Warehouse', [665128, 448884, 701128, 463344], 7315, [
    ['f', 'carton forming machine', C.struct, 2500, 1500, 1800],
    ['f', 'roll stock of printed carton board', C.brick, 1500, 1000, 1200],
    ['f', 'strapping cart with a coil of poly strap', C.yellow, 800, 600, 1000],
    ['f', 'pallet of glue sticks for the former', C.white, 1200, 1000, 600],
    ['c', 'high bay LED over the former', C.elec, 250, 200],
    ['c', 'high bay LED over the carton stacks', C.elec, 250, 200],
    ['w', 'carton spec sheets pinned to a board', C.sign, 900, 1200, 1900],
    ['o', 'outlet for the carton former', 610],
    ['p', 'standing', 'feeding flat cartons into the former'],
    ['p', 'standing', 'banding a stack of carton bundles'],
  ]);
  D('8:5', 'Desert Chicory Forklift Shop', [646128, 451384, 655272, 457480], 3658, [
    ['f', 'battery watering cart', C.plumb, 600, 500, 900],
    ['w', 'hydraulic hose rack', C.struct, 900, 1000, 2000],
    ['w', 'tire pressure chart for the forklifts', C.sign, 400, 1300, 1700],
    ['p', 'standing', 'replacing a lift chain on a mast'],
  ]);

  // ================================================================= Pipevine 9,5
  D('9:5', 'Pipevine Moving and Storage', [739700, 447384, 780376, 463344], 7315, [
    ['f', 'stack of piano dollies', C.roof, 900, 600, 700],
    ['f', 'pallet of folded moving pads', C.veg2, 1200, 1000, 1200],
    ['f', 'row of wardrobe boxes standing empty', C.brick, 2400, 600, 1200],
    ['f', 'wooden storage vault stenciled lot 214', C.roof, 2100, 1500, 2300],
    ['f', 'wooden storage vault stenciled lot 215, lid off', C.roof, 2100, 1500, 2300],
    ['f', 'four wheel furniture dolly', C.struct, 900, 600, 200],
    ['f', 'stretch wrap roll on a hand dispenser stand', C.white, 500, 500, 1100],
    ['c', 'high bay LED over the vault stack', C.elec, 250, 200],
    ['c', 'high bay LED over the loading floor', C.elec, 250, 200],
    ['w', 'tool board of ratchet straps and hand trucks', C.struct, 1800, 600, 2000],
    ['w', 'vault location board by lot number', C.sign, 1200, 1200, 1900],
    ['o', 'outlet by the wrap stand', 457],
    ['p', 'standing', 'counting moving pads into a bundle'],
    ['p', 'standing', 'nailing a lid on a storage vault'],
    ['p', 'standing', 'checking a vault lot number against the board'],
  ]);
  const rows = [['A', 408384], ['B', 421784], ['C', 435184]];
  const rowItems = {A: ['unit with a riding mower and two gas cans', 'unit stacked with folding chairs from a wedding', 'reading a unit number off the door'], B: ['unit with a motorcycle under a cover', 'unit with a crib and a high chair', 'rolling up a unit door to look inside'], C: ['unit full of banker boxes of old invoices', 'unit with a drum set in cases', 'loading a dresser into a pickup at a unit']};
  for (const [r, y0] of rows) {
    const [a, b, act] = rowItems[r];
    D('9:5', 'Pipevine Self Storage Row ' + r, [732376, y0, 780376, y0 + 6096], 3353, [
      ['f', a, C.struct, 2000, 1500, 1200],
      ['f', b, C.brick, 1500, 1200, 1500],
      ['c', 'vapor tight LED light, row ' + r, C.elec, 150, 200, {disc: 'interior'}],
      ['p', 'standing', act],
    ]);
  }
  D('9:5', 'Pipevine Self Storage Office', [723876, 418384, 728748, 424480], 2743, [
    ['w', 'wall clock', C.int, 300, 2000, 2300],
    ['f', 'water cooler', C.plumb, 400, 400, 1100, {disc: 'plumbing'}],
    ['p', 'standing', 'reading a lien notice taped to the counter'],
  ]);

  // ================================================================= Saltgrass Freight 8,2
  D('8:2', 'Saltgrass Freight Cross Dock', [655500, 188976, 691848, 207264], 7315, [
    ['f', 'staged pallets of fertilizer sacks for Rimrock Bench', C.white, 2400, 1000, 1200],
    ['f', 'staged pallets of drip emitters in cartons', C.brick, 1200, 1000, 1500],
    ['f', 'pallet of sauce packet cases bound for the west side', C.yellow, 1200, 1000, 1600],
    ['f', 'dock plate leaning by its door', C.struct, 1800, 300, 1000],
    ['f', 'cart of stretch wrap rolls', C.white, 900, 600, 1000],
    ['f', 'electric pallet jack on charge', C.yellow, 700, 1800, 1300],
    ['c', 'high bay LED over the outbound lanes', C.elec, 250, 200],
    ['c', 'high bay LED over the inbound lanes', C.elec, 250, 200],
    ['c', 'high bay LED over the staging floor', C.elec, 250, 200],
    ['w', 'door status board, inbound and outbound', C.sign, 1800, 1200, 2100],
    ['w', 'emergency eyewash station', C.plumb, 400, 900, 1500, {disc: 'plumbing'}],
    ['o', 'outlet for the pallet jack charger', 610],
    ['o', 'outlet by the stretch wrap cart', 457],
    ['p', 'standing', 'scanning a pallet tag with a handheld'],
    ['p', 'standing', 'pulling a fertilizer pallet for the Rimrock truck'],
    ['p', 'standing', 'restacking a leaning pallet of drip tape'],
  ]);
  D('8:2', 'Saltgrass Freight Trailer Tire Shop', [695128, 210640, 701832, 217640], 3658, [
    ['f', 'wheel balancer', C.struct, 900, 700, 1200],
    ['w', 'valve stem and patch kit cabinet', C.brick, 600, 1200, 1800],
    ['p', 'standing', 'patching a trailer tire from the inside'],
  ]);
  D('8:2', 'Saltgrass Freight Driver Lounge', [695128, 199640, 701224, 204640], 2743, [
    ['f', 'microwave on a rolling cart', C.white, 600, 500, 900],
    ['p', 'standing', 'reheating a burrito in the microwave'],
  ]);

  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
