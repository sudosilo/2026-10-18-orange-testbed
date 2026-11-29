// Agent Orange 2026-11-29 a: claims 10,2 for Pepperweed Flat Cotton Gin, the first gin in Zion, beside the cotton classing office
// and bale warehouse on 10,3: gin, scale house, crew room, saw shop and cottonseed house, a module yard and a module truck.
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
  let seed = 1129; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line, part: 'Zion almanac board'});
  sym('structure', C.sign, 'sign', P(252744, 90248), 0, Object.assign({text: 'Pecan Hollow season board. Pecans: ' + AC.pecan.stage + '. ' + AC.pecan.look + '. Water ' + AC.pecan.irrigation + '. Days kept by Marisol.', part: 'Pecan Hollow season board'}, tag('pecan')));
  console.log('ZION ' + date + ', ' + time + ' / ' + A.line);
  // retire every farm stage record whose tag no longer matches the almanac
  let stale = 0;
  for (const c of W.chunks.values()) for (const r of c.records) {
    if (r.hidden || r.agent !== 'agent-orange' || !r.meta || !r.meta.farmStage || boardPart.test(r.meta.part || '')) continue;
    const [crop, st] = String(r.meta.farmStage).split(':');
    if (crop === 'yard') continue;
    if (!st || !AC[crop] || AC[crop].stage !== st) { push('remove', {id: r.id}); stale++; }
  }
  console.log('RETIRED ' + stale);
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
  let s2 = 113131; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };

  // ---------------------------------------------------------------- movers with a seated driver
  const WHO = {wokenBy: "the first module through the gin", how: "woke to the roar of the gin stands"};
  function mover(type, col, label, pts, speed, riderText) {
    const id = nextIdNow();
    sym('vehicle', col, type, pts[0], 0, {part: label, anim: {type: 'path', speed, pts}});
    const rid = nextIdNow(), dp = driverPath(id, pts, rid), ck0 = k.ck(dp[0][0], dp[0][1]);
    const name = pool[ni++]; named.push(name + ': ' + riderText); usedIn(ck0).add(riderText);
    sym('activity', C.person, 'person', dp[0], 0, {pose: 'walking', activity: riderText, name, awake: true, wokenBy: WHO.wokenBy, how: WHO.how, layer: 1, driving: id, anim: {type: 'path', speed, pts: dp}});
  }
  // ================================================================= 10,2 Pepperweed Flat Cotton Gin
  k.VSTREET[10] = 'Sand Wasp Avenue'; k.VSTREET[11] = 'Galleta Avenue'; k.HSTREET[2] = 'Cholla Street'; k.HSTREET[3] = 'Agave Street';
  const GN = 'Pepperweed Flat Cotton Gin';
  const ox2 = 10 * S, oy2 = 2 * S, A0 = ox2 + PL, Y0 = oy2 + PL;
  const LX = (u) => A0 + u, LY = (v) => Y0 + v;
  // clear our old scrub and the sandy wash where the gin yard goes
  const occ = [[17000, 1500, 52000, 27000], [9000, -2000, 16000, 30000], [32000, 23000, 36000, 32000], [7500, 31500, 50500, 50500], [52500, 31500, 61500, 47500], [53500, 19000, 61500, 32000],
    [2500, 11500, 10000, 18500], [2500, 20500, 8500, 26500], [2000, 51500, 9500, 59500], [9000, 50000, 52000, 62000], [50500, 48500, 62000, 62000], [1500, -2000, 9000, 7500], [4500, 32500, 7000, 35500], [-1500, -2000, 2000, 62000], [-1500, 58500, 62000, 62000]];
  const inOcc = (x, y) => occ.some(([a, b, c, d]) => x > LX(a) - 1500 && x < LX(c) + 1500 && y > LY(b) - 1500 && y < LY(d) + 1500);
  let cleared = 0;
  for (const r of recsIn('10:2')) if (r.agent === 'agent-orange' && r.discipline === 'vegetation' && (r.kind === 'line' || inOcc(r.at[0], r.at[1]))) { push('remove', {id: r.id}); cleared++; }
  console.log('CLEARED ' + cleared);
  block.noOutside = true; // an older run already put through traffic and its driver on the outside lanes
  const B = block(10, 2, {s: true, e: true, n: true, w: true}, GN + ' grounds',
    [[600, 3000], [600, 18000], [600, 33000], [600, 48000], [600, 60360], [22000, 60360], [40000, 60360], [58000, 60360]],
    [[LX(9000), oy2 + CURB, LX(16000), Y0 + 600], [LX(9000), oy2 + S - PL - 600, LX(17000), oy2 + S - CURB], [ox2 + S - PL - 600, LY(20000), ox2 + S - CURB, LY(27000)]]);
  const {X, Y} = B;
  const sayZ = (x, y, z, pose, text, rot = 0) => { const set = usedIn(k.ck(x, y)); if (set.has(text)) { console.log('DUP ACTIVITY ' + text); return; } set.add(text); person(P(x, y, z), rot, pose, text); };

  // ---------------------------------------------------------------- the yard
  hatch('paving', C.struct, rect(X(17000), Y(1500), X(52000), Y(27000), 0), 'dots', 1500, 0, {part: 'compacted dirt module yard'}, C.curb);
  hatch('paving', C.curb, rect(X(9500), Y(0), X(15500), Y(31500), 0), 'dots', 900, 0, {part: 'module truck lane, gravel'}, C.struct);
  // truck scale, 21 m deck
  line('structure', C.struct, rect(X(10500), Y(4000), X(13900), Y(25000), 300), {part: 'truck scale deck, 21 m'}, closed);
  hatch('structure', C.curb, rect(X(10600), Y(4100), X(13800), Y(24900), 300), 'lines', 600, 0, {part: 'scale deck plates'});
  sym('structure', C.sign, 'sign', P(X(9200), Y(2500)), 0, {text: GN + ', modules in off Cholla Street, scale first'});
  sym('structure', C.sign, 'sign', P(X(16500), Y(29500)), 0, Object.assign({text: 'Ginning now, around the clock until the last module is gone', part: 'gin season board'}, tag('cotton')));
  // round modules in yellow wrap, axis east west, in two blocks with an aisle to the feeder
  const modTag = Object.assign({part: 'round cotton module in yellow wrap, field tag on the end'}, tag('cotton'));
  let mi = 0;
  for (const vc of [5500, 11500, 17500]) for (const u of [17000, 20500, 24000, 27500, 37500, 41000, 44500, 48000]) {
    if ((mi++ * 7) % 11 === 3) continue; // a few spots already fed to the gin
    const r = 1143, pts = [];
    for (const ux of [u, u + 2438]) for (let j = 0; j <= 12; j++) { const t = j / 12 * Math.PI * 2 + Math.PI / 2; pts.push(P(X(ux), Y(vc) + Math.cos(t) * r, r + Math.sin(t) * r)); }
    line('structure', mi % 3 ? C.yellow : C.elec, pts, modTag);
  }
  // module feeder at the south wall of the gin
  line('structure', C.struct, rect(X(32800), Y(24000), X(35200), Y(32000), 600), {part: 'module feeder chain floor'}, closed);
  hatch('structure', C.struct, rect(X(32900), Y(24100), X(35100), Y(31900), 600), 'lines', 300, 90, {part: 'feeder floor chains'});
  { const r = 1143, pts = []; for (const ux of [34000 - 1219, 34000 + 1219]) for (let j = 0; j <= 12; j++) { const t = j / 12 * Math.PI * 2 + Math.PI / 2; pts.push(P(X(ux), Y(29000) + Math.cos(t) * r, 600 + r + Math.sin(t) * r)); }
    line('structure', C.yellow, pts, Object.assign({part: 'module riding the feeder, wrap cut open'}, tag('cotton'))); }
  // module truck: in over the scale, out the yard aisle to the feeder, back along the curb
  mover('truck', C.brick, 'module truck carrying a round module', [P(X(12200), Y(1500)), P(X(12200), Y(22000)), P(X(34000), Y(22000)), P(X(34000), Y(1500)), P(X(12200), Y(1500))], 2200, 'hauling a round module in from the fields');
  say(X(30000), Y(9000), 'standing', 'tagging a round module with the field number', 1.57);
  say(X(46200), Y(15000), 'standing', 'probing a module for moisture before it goes in', 3.14);
  say(X(36400), Y(27500), 'standing', 'watching the next module ride the feeder', 1.57);
  say(X(13200), Y(26200), 'standing', 'reading the scale ticket through the truck window', 0);
  for (const [u, v] of [[25000, 24500], [45000, 24500], [16000, 14000]]) sym('electrical', C.elec, 'light', P(X(u), Y(v), 9000), 0, {part: 'module yard flood light on a pole', when: 'night', lit: true});
  for (const [u, v] of [[25000, 24500], [45000, 24500], [16000, 14000]]) line('electrical', C.struct, [P(X(u), Y(v), 0), P(X(u), Y(v), 9000)], {part: 'flood light pole'});

  // ---------------------------------------------------------------- the gin building. Local mm from its southwest corner.
  const gx = X(8000), gy = Y(32000), GW = 42000, GD = 18000, GH = 10668;
  wall(GN, [[gx, gy], [gx + GW, gy], [gx + GW, gy + GD], [gx, gy + GD]], GH, -610, true);
  hatch('structure', C.curb, vface(gx, gy, gx + GW, gy, 0, GH), 'lines', 914, 90, {building: GN, part: 'galvanized corrugated siding, south wall'}, C.struct);
  hatch('structure', C.struct, vface(gx, gy + GD, gx + GW, gy + GD, 0, 1500), 'gradient', 300, 0, {building: GN, part: 'north wall base, lint dust'}, C.curb);
  roofOf(GN, gx, gy, gx + GW, gy + GD, GH + 100, 'gableX', C.curb, C.struct);
  sym('structure', C.sign, 'sign', P(gx + 18000, gy - 1600), 0, {text: GN});
  door(GN, gx + 14000, gy, 'x', 914, 'personnel door, south', 1);
  door(GN, gx, gy + 7000, 'y', 914, 'personnel door, west', -1);
  door(GN, gx + GW, gy + 4000, 'y', 914, 'personnel door, east', 1);
  line('structure', C.struct, [P(gx + 1000, gy + GD), P(gx + 1000, gy + GD, 4267), P(gx + 4658, gy + GD, 4267), P(gx + 4658, gy + GD)], {building: GN, part: 'bale door, north, roll up'});
  line('structure', C.struct, [P(gx + 24800, gy), P(gx + 24800, gy, 3600), P(gx + 27200, gy, 3600), P(gx + 27200, gy)], {building: GN, part: 'module feeder opening, south'});
  const g = loc(GN, gx, gy), gR = g.R, gO = g.O, gV = g.V;
  // seed cotton side: feeder head, dryers, cleaners
  gR('module feeder dispersing head, three spiked cylinders', C.struct, 24600, 300, 27400, 2200, 3600);
  gR('module feeder control console', C.int, 22900, 6500, 23700, 7100, 1100);
  gR('tower dryer, 24 shelves', C.brick, 28500, 1500, 31500, 4500, 8500);
  gR('dryer burner, natural gas', C.struct, 31800, 2000, 32800, 3000, 1500);
  gO('dryer burner flame in the sight glass', C.elec, 32300, 2500, 250, 1500, {anim: {type: 'blink', period: 1.2, duty: 0.7}});
  gR('second stage tower dryer', C.brick, 33500, 1500, 36500, 4500, 8500);
  gR('cylinder cleaner', C.struct, 28500, 6000, 32500, 8500, 3200);
  gR('stick and burr machine', C.struct, 28500, 9500, 32500, 12000, 3600);
  gR('incline cleaner', C.struct, 33500, 6000, 37500, 8500, 4000);
  gR('overflow hopper and distributor conveyor over the gin stands', C.curb, 10000, 12500, 27000, 13300, 5200);
  [12000, 17000, 22000].forEach((u, i) => {
    gR('saw gin stand ' + (i + 1) + ', 170 saws', C.brick, u, 13800, u + 3500, 15600, 2300);
    gR('extractor feeder over gin stand ' + (i + 1), C.struct, u + 100, 13900, u + 3400, 15400, 3600);
    gR('saw type lint cleaner behind gin stand ' + (i + 1), C.int, u, 8000, u + 3000, 9800, 2000);
  });
  gR('lint flue to the condenser', C.curb, 9000, 10500, 25500, 11200, 2600);
  gR('battery condenser drum', C.int, 4500, 4000, 8000, 7500, 5200);
  gR('lint slide to the press', C.curb, 3500, 7500, 4500, 9500, 4000);
  gR('up packer bale press, box one', C.brick, 1200, 9500, 3800, 13000, 7000);
  gR('tramper ram packing lint into the press box', C.struct, 1500, 9800, 3500, 12700, 6200, {anim: {type: 'bob', mm: 1200, period: 2.6}});
  gR('bale press hydraulic power unit', C.plumb, 4500, 10000, 6500, 11500, 1500);
  gR('bale strapping machine', C.struct, 1200, 13600, 3800, 15000, 1800);
  gR('bale scale', C.struct, 1200, 15300, 3800, 17100, 150);
  gR('fresh 500 pound bale in a bag on the scale', C.int, 1400, 15500, 3600, 16900, 1400);
  gR('bale sampler cutting heads', C.struct, 4200, 13600, 5000, 14500, 1600);
  gR('bale tag printer, permanent bale identification', C.int, 5300, 15800, 5700, 16200, 1200);
  gR('lint moisture restoration unit', C.plumb, 8500, 3000, 10500, 5000, 2500);
  gR('main switchgear for the gin', C.elec, 500, 500, 2500, 1300, 2286, {disc: 'electrical'});
  gR('motor control center for the gin stands and fans', C.elec, 9000, 17000, 15000, 17700, 2286, {disc: 'electrical'});
  gV('eyewash station', C.plumb, 150, 5800, 150, 6400, 900, 2100, {disc: 'plumbing'});
  for (const [v, z] of [[10500, 1500], [13000, 1200], [15500, 1200]]) gO(['unloading fan', 'trash fan', 'lint cleaner fan'][[10500, 13000, 15500].indexOf(v)], C.int, 39500, v, 800, z, {n: 12, anim: {type: 'spin', rpm: 40}});
  line('interior', C.struct, [P(gx + 12000, gy + 16800, 600), P(gx + 41000, gy + 16800, 600), P(gx + 41800, gy + 12000, 6000), P(X(54000), Y(44000), 6000)], {building: GN, part: 'cottonseed screw conveyor to the seed house'});
  for (const u of [6000, 16000, 26000, 36000]) for (const v of [5000, 13000]) sym('electrical', C.elec, 'light', P(gx + u, gy + v, 9000), 0, {building: GN, part: 'high bay light over the gin floor'});
  for (const [u, v, z] of [[150, 3000, 457], [GW - 150, 9000, 1067], [20000, GD - 150, 457], [9000, 150, 457]]) g.Ot('gin floor outlet', u, v, z);
  gV('fire extinguisher by the press', C.brick, 150, 9000, 150, 9300, 900, 1500);
  gV('fire extinguisher by the dryers', C.brick, 28000, 150, 28300, 150, 900, 1500);
  gV('fire extinguisher by the fans', C.brick, GW - 150, 12000, GW - 150, 12300, 900, 1500);
  // control booth on a steel deck, with its stair
  gR('steel deck for the control booth', C.struct, 17000, 2000, 23000, 6000, 3350);
  line('interior', C.struct, [P(gx + 17000, gy + 6000, 3048), P(gx + 23000, gy + 6000, 3048)], {building: GN, part: 'deck beam over the gin floor', checks: [['beam_height', 3048]]});
  for (let i = 0; i < 20; i++) { const v = 400 + i * 280, z = Math.round(3350 * (i + 1) / 20); line('interior', C.struct, rect(gx + 23000, gy + v, gx + 24200, gy + v + 280, z), Object.assign({building: GN, part: 'stair tread ' + (i + 1) + ' to the booth'}, i < 8 ? {checks: [['stair_riser', 168], ['stair_tread', 280]]} : {}), closed); }
  gR('control booth enclosure, glass on three sides', C.int, 17300, 2300, 22700, 5700, 5800);
  gR('gin control console with plc screens', C.int, 17600, 2500, 21000, 3100, 4400);
  gV('gin stand amp meter panel', C.elec, 17300, 5700, 20000, 5700, 4200, 5200);
  gR('booth air conditioner', C.int, 22000, 5000, 22600, 5600, 5600);
  sayZ(gx + 19300, gy + 3800, 3350, 'sitting', 'watching the gin stand amp meters from the booth', 0);
  g.say(4600, 12700, 'standing', 'cutting a classing sample from a fresh bale', 3.14);
  g.say(4400, 16600, 'standing', 'tying out a bale with wire straps', 3.14);
  g.say(30500, 12900, 'standing', 'raking burrs off the stick machine screen', 3.14);
  g.say(33000, 5200, 'standing', 'checking the dryer burner flame through the sight glass', 1.57);
  g.say(19000, 12000, 'standing', 'clearing a choke on gin stand two', 0);
  g.say(6200, 8400, 'standing', 'greasing the condenser drum bearings', 3.14);
  // power: pole to the pad mount transformer, then underground to the switchgear
  run('electrical', C.elec, [P(X(600), Y(33000), 6400), P(X(600), Y(33000), -760), P(X(5700), Y(33700), -760), P(X(5700), Y(33700), 300)], {part: 'primary underground to the gin transformer'});
  line('electrical', C.elec, rect(X(5000), Y(33000), X(6400), Y(34400), 1500), {part: 'pad mount transformer for the gin'}, closed);
  run('electrical', C.elec, [P(X(5700), Y(33700), 300), P(X(5700), Y(33700), -760), P(gx + 1500, gy + 900, -760), P(gx + 1500, gy + 900, 1100)], {building: GN, part: 'secondary feeders to the gin switchgear'});
  run('plumbing', C.plumb, [P(X(600), gy + 6100, -1219), P(gx + 300, gy + 6100, -900), P(gx + 300, gy + 6100, 900)], {building: GN, part: 'water to the eyewash station'});
  run('plumbing', C.sewer, [P(gx + 600, gy + 5600, -300), P(X(1900), gy + 5600, -1800)], {building: GN, part: 'floor drain to the block sewer'});

  // cyclones, trash hopper, burr pile, bale trailer
  for (let u = 22000; u <= 43000; u += 3000) {
    line('structure', C.curb, circ(X(u), Y(51800), 900, 7600, 12), {building: GN, part: 'dust cyclone top'}, closed);
    line('structure', C.curb, [P(X(u) - 900, Y(51800), 7600), P(X(u) - 200, Y(51800), 4200), P(X(u) + 200, Y(51800), 4200), P(X(u) + 900, Y(51800), 7600)], {part: 'dust cyclone cone'});
  }
  line('structure', C.struct, rect(X(46000), Y(51000), X(49500), Y(54500), 5000), {part: 'gin trash hopper on legs'}, closed);
  line('structure', C.struct, [P(X(46000), Y(51000), 0), P(X(46000), Y(51000), 5000), P(X(49500), Y(51000), 5000), P(X(49500), Y(51000), 0)], {part: 'trash hopper legs'});
  line('lot', C.struct, blob(X(56000), Y(55000), 4000, 16, 3, 0), {part: 'gin trash and burr pile, waiting to be spread back on the fields'}, closed);
  line('lot', C.curb, blob(X(56300), Y(55200), 2200, 12, 5, 1800), {part: 'top of the burr pile'}, closed);
  trailerAt(X(15000), Y(56000), -Math.PI / 2, 'flatbed trailer of bales for the warehouse across Agave Street');
  for (let i = 0; i < 4; i++) line('vehicle', C.int, rect(X(16000 + i * 3000), Y(55400), X(17400 + i * 3000), Y(56600), 1700), {part: 'cotton bale on the flatbed'}, closed);
  sym('vehicle', C.car2, 'truck', P(X(31300), Y(56000)), -Math.PI / 2, {part: 'tractor hooked to the bale trailer'});
  mover('cart', C.yellow, 'bale clamp forklift', [P(X(12000), Y(50800)), P(X(12000), Y(53900)), P(X(19000), Y(53900)), P(X(19000), Y(53300)), P(X(13200), Y(53300)), P(X(13200), Y(50800)), P(X(12000), Y(50800))], 1400, 'driving a bale out to the flatbed');
  say(X(24000), Y(58200), 'standing', 'strapping down the bale load for the trip across Agave Street', 3.14);
  say(X(32500), Y(53300), 'standing', 'hosing lint off the cyclone base', 1.57);
  sym('structure', C.sign, 'sign', P(X(12500), Y(59500)), 0, {text: 'Bales to the Wolfberry warehouse, samples to the classing office'});
  for (const v of [28000, 40000, 44000]) sym('vegetation', C.veg, 'tree', P(X(1200), Y(v)), 0, {part: 'athel tamarisk windbreak'});

  // ---------------------------------------------------------------- cottonseed house, barrel roof
  const SN = 'Pepperweed Flat Cottonseed House', sx = X(53000), sy = Y(32000), SW = 7000, SD = 15000, SH = 9144;
  wall(SN, [[sx, sy], [sx + SW, sy], [sx + SW, sy + SD], [sx, sy + SD]], SH, -610, true);
  hatch('structure', C.curb, vface(sx, sy + SD, sx + SW, sy + SD, 0, SH), 'lines', 914, 90, {building: SN, part: 'corrugated siding, north end'}, C.struct);
  roofOf(SN, sx, sy, sx + SW, sy + SD, SH + 100, 'barrel', C.curb, C.struct);
  line('structure', C.struct, [P(sx + 1500, sy), P(sx + 1500, sy, 5500), P(sx + 5500, sy, 5500), P(sx + 5500, sy)], {building: SN, part: 'open truck bay, south end'});
  door(SN, sx, sy + 9000, 'y', 914, 'personnel door, west', -1);
  sym('structure', C.sign, 'sign', P(sx - 1200, sy + 4000), 0, {text: SN});
  const sd2 = loc(SN, sx, sy);
  sd2.R('overhead seed bins over the truck bay', C.brick, 1000, 1000, 6000, 5000, 7000);
  sd2.R('seed bin discharge gate', C.struct, 3000, 2800, 4000, 3200, 4300);
  sd2.O('cottonseed pile on the floor', C.int, 3500, 11000, 2600, 2500, {n: 14});
  sd2.R('seed scale hopper', C.struct, 2500, 5500, 4500, 7000, 5500);
  sd2.R('seed auger discharge from the gin', C.struct, 500, 11500, 1500, 12500, 6000);
  sd2.R('skid steer loader parked by the pile', C.yellow, 6200, 13800, 6900, 14800, 1800);
  sd2.R('seed house bench', C.struct, 5500, 6000, 6800, 7000, 914, {check: ['counter_height', 914]});
  sd2.R('cottonseed moisture meter on the bench', C.int, 5700, 6200, 6000, 6500, 1000);
  sd2.R('electrical panel', C.elec, 6500, 13500, 6850, 14300, 1500, {disc: 'electrical'});
  sd2.Ot('seed house outlet', SW - 150, 8000, 1067);
  sd2.S('light', 'seed house high bay light', 3500, 7500, 8000);
  line('vehicle', C.brick, rect(sx + 2250, sy + 300, sx + 4750, sy + 8100, 3200), {part: 'dairy feed truck under the seed bins'}, closed);
  sym('vehicle', C.brick, 'truck', P(sx + 3500, sy - 1200), Math.PI, {part: 'feed truck cab'});
  sd2.say(5800, 4000, 'standing', 'loading cottonseed into a dairy feed truck', 3.14);
  run('electrical', C.elec, [P(X(58000), Y(60360), 6400), P(sx + 6700, sy + SD + 1400, 4200), P(sx + 6700, sy + SD + 1400, 1676), P(sx + 6700, sy + 13900, 1676)], {building: SN, part: 'service drop to the seed house panel'});

  // ---------------------------------------------------------------- scale house, crew room, saw shop
  small(B, 'Pepperweed Flat Gin Scale House', X(3000), Y(12000), X(8500), Y(18000), 'e', {fc: C.brick, rc: C.brick, rc2: C.roof, roof: 'hip', water: true, doorU: 3500, facadePart: 'painted block, scale side',
    items: [
      ['r', 'scale window counter', C.brick, 400, 200, 3200, 700, 1067, {check: ['counter_height', 1067]}],
      ['r', 'scale indicator head, gross weight in red digits', C.elec, 600, 800, 1000, 1100, 1250, {anim: {type: 'blink', period: 2, duty: 0.8}}],
      ['r', 'pos terminal at the scale window', C.int, 1300, 300, 1600, 600, 1350],
      ['r', 'gin ticket printer', C.int, 1900, 300, 2250, 600, 1100],
      ['r', 'card reader on a swivel', C.int, 2500, 250, 2700, 450, 1150],
      ['r', 'cash drawer under the window, empty', C.struct, 1300, 750, 1800, 1050, 900],
      ['r', 'module tag printer', C.int, 2900, 900, 3200, 1200, 1100],
      ['v', 'loan rate board with blank spaces where the prices go', C.sign, 5850, 1000, 5850, 3000, 1300, 2200],
      ['r', 'bookkeeper desk with the grower ledger', C.struct, 3800, 2600, 5400, 3600, 760],
      ['r', 'scale camera monitor', C.int, 4000, 2700, 4400, 3000, 1100],
      ['r', 'floor safe', C.struct, 3000, 4300, 3600, 4900, 760],
      ['r', 'filing cabinet of grower accounts', C.struct, 600, 3800, 1100, 4300, 1320],
      ['r', 'water cooler', C.plumb, 5300, 3800, 5700, 4200, 1100],
      ['r', 'hand sink', C.plumb, 4500, 4950, 5300, 5350, 864, {check: ['counter_height', 864]}]],
    people: [['standing', 'weighing a loaded module truck on the scale', 1800, 1500], ['sitting', 'posting module weights to a grower ledger', 4600, 2000], ['standing', 'printing a gin ticket with no price on it', 3400, 1500]]});
  small(B, 'Pepperweed Flat Gin Crew Room', X(3000), Y(21000), X(8000), Y(26000), 'e', {fc: C.veg2, rc: C.struct, rc2: C.roof, roof: 'gableY', water: true, doorU: 1000, facadePart: 'board and batten siding, east',
    items: [
      ['r', 'break table', C.struct, 2000, 1800, 3600, 2800, 760],
      ['r', 'kitchenette counter', C.brick, 700, 4300, 3200, 4850, 914, {check: ['counter_height', 914]}],
      ['r', 'microwave on the counter', C.int, 800, 4400, 1300, 4800, 1250],
      ['r', 'coffee maker', C.int, 1600, 4450, 1900, 4750, 1300],
      ['r', 'refrigerator', C.int, 3400, 4300, 4100, 4850, 1830],
      ['r', 'lockers along the north wall', C.int, 4500, 800, 4850, 3500, 1830],
      ['v', 'shift board, the gin runs around the clock in season', C.sign, 2000, 150, 3800, 150, 1300, 2100],
      ['v', 'dust mask and ear plug dispenser', C.sign, 4850, 3800, 4850, 4200, 1200, 1700]],
    people: [['sitting', 'eating a burrito between module loads', 2800, 1400], ['standing', 'clocking in for the night shift at the gin', 1200, 2600]]});
  small(B, 'Pepperweed Flat Gin Saw Shop', X(2500), Y(52000), X(8500), Y(59000), 'e', {H: 4267, fc: C.struct, rc: C.curb, rc2: C.struct, roof: 'shedS', doorU: 1000, ceil: 3048, facadePart: 'corrugated siding, east',
    items: [
      ['r', 'gin saw filing machine', C.struct, 600, 2500, 2000, 3500, 1000],
      ['r', 'gin saw cylinder on stands for resawing', C.int, 2600, 1500, 5600, 2100, 900],
      ['v', 'rack of new gin saws', C.brick, 6850, 1000, 6850, 3500, 900, 1800],
      ['r', 'welding bench', C.struct, 3000, 4300, 5200, 5100, 914, {check: ['counter_height', 914]}],
      ['r', 'mig welder cart', C.elec, 5500, 4500, 6100, 5100, 900],
      ['r', 'parts shelf of brush strips and huller ribs', C.int, 600, 4700, 2400, 5300, 1829, {check: ['shelf_height', 1829]}],
      ['r', 'bearing press', C.struct, 5700, 2800, 6300, 3400, 1500],
      ['c', 'air compressor tank', C.plumb, 6300, 5500, 300, 900, {n: 10}],
      ['c', 'jib crane hoist hook over the saw stand', C.yellow, 4100, 1800, 200, 2900, {n: 8}]],
    people: [['standing', 'filing teeth on a gin saw', 1300, 1900], ['standing', 'welding a cracked auger flight', 4100, 3800]]});
  // crew lot and the walk to the scale house
  stallRow(X(2500), Y(1200), 2, 1, 'gin crew', true);
  { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(P(X(5200 + Math.round(900 * Math.sin(t * Math.PI))), Y(6900 + 5000 * t), 20)); } line('paving', C.curb, pts, {part: 'curving walk from the crew lot to the scale house'}); }
  say(X(6800), Y(8800), 'standing', 'walking up from the crew lot with a lunch cooler', 0);
  for (const c of k.calls) { const a = c.args; if (!a || !a.meta || !a.meta.farmStage) continue; a.meta.almanac = A.key; }

  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
