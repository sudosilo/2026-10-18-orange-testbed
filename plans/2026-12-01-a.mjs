// Agent Orange 2026-12-01 a: the December 1 almanac turn. Alfalfa goes dormant on 3,-4 under a sheep band, the pistachio, pomegranate, fig and garlic yards change stage,
// new calendar and almanac boards, and two small buildings on the oldest west side blocks: Lupine Backyard Ham Radio Room on 0,0 and Fiddleneck Flower Stand on 1,0.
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
  let seed = 1201; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  // retire every farm stage record whose tag no longer matches the almanac, yard boards included
  const stale = [];
  for (const c of W.chunks.values()) for (const r of c.records) {
    if (r.hidden || r.agent !== 'agent-orange' || !r.meta || !r.meta.farmStage || boardPart.test(r.meta.part || '')) continue;
    const [crop, st] = String(r.meta.farmStage).split(':');
    if (crop === 'yard' ? st !== A.key : (!st || !AC[crop] || AC[crop].stage !== st)) { push('remove', {id: r.id}); stale.push(r); }
  }
  console.log('RETIRED ' + stale.length);
  const byId = Object.fromEntries(stale.map(r => [r.id, r]));
  // a record whose look still fits today comes back with the new tag
  const again = (r, crop, part) => {
    if (!r) return;
    const meta = Object.assign({}, r.meta, tag(crop), part ? {part} : {});
    if (r.kind === 'symbol') sym(r.discipline, r.color, r.type, r.at, r.rot || 0, meta);
    else if (r.kind === 'hatch') hatch(r.discipline, r.color, r.pts, r.pattern, r.spacing, r.angle || 0, meta, r.color2);
    else line(r.discipline, r.color, r.pts, meta, Object.assign({closed: !!r.closed}, r.color2 !== undefined ? {color2: r.color2} : {}));
  };
  const board = (id, text) => { const r = byId[id]; if (r) sym('structure', C.sign, 'sign', r.at, 0, Object.assign({}, r.meta, {text, farmStage: 'yard:' + A.key})); else console.log('NO BOARD ' + id); };
  const night = {when: 'night', lit: true};
  const sayT = (crop, x, y, text, rot = 0, pose = 'standing') => { const set = usedIn(k.ck(x, y)); if (set.has(text)) { console.log('DUP ACTIVITY ' + text); return; } set.add(text);
    const name = pool[ni++]; named.push(name + ': ' + text);
    sym('activity', C.person, 'person', P(x, y), rot, Object.assign({pose, activity: text, name, awake: true, wokenBy: "the children's game", how: 'woke when the whole city woke at once', layer: 1}, tag(crop))); };

  // ================================================================= processing yards in town: the orchard crops go dormant, garlic is growing
  for (const id of [38620, 38621, 38622, 38623, 38624, 38625]) again(byId[id], 'pistachio', 'pistachio field bins stacked under tarps while the orchard sleeps');
  for (const id of [38631, 38632, 38633]) again(byId[id], 'pomegranate', 'empty pomegranate field bins stacked through the dormant season');
  again(byId[38634], 'garlic', 'garlic drying racks folded flat until the June lift');
  again(byId[38635], 'garlic', 'last pallet of straw mulch left after mulching the garlic beds');
  for (const id of [38636, 38637]) again(byId[id], 'fig', 'fig drying trays stacked and wrapped for the winter');
  board(38643, 'Datura Wash yard. Cotton ' + AC.cotton.stage + ': ' + AC.cotton.look + '. Pistachios ' + AC.pistachio.stage + ': ' + AC.pistachio.look + '.');
  board(38641, 'Desert Lavender and Snakeweed yard. Pomegranates ' + AC.pomegranate.stage + ': ' + AC.pomegranate.look + '. Garlic ' + AC.garlic.stage + ': ' + AC.garlic.look + '.');
  board(38642, 'Indigo Bush and Cheesebush yard. Figs ' + AC.fig.stage + ': ' + AC.fig.look + '. Tepary beans ' + AC.bean.stage + '.');
  board(38640, 'Kangaroo Rat and Blackbrush yard. Onions ' + AC.onion.stage + ': ' + AC.onion.look + '. Water ' + AC.onion.irrigation + '.');
  // pruning work comes in from the dormant orchards
  line('lot', C.veg2, rect(453140, 225200, 456200, 226600, 900), Object.assign({part: 'pile of pistachio prunings waiting for the shredder'}, tag('pistachio')), closed);
  sayT('pistachio', 452400, 224600, 'sharpening pruning loppers for the dormant pistachios', 1.57);
  line('lot', C.veg2, rect(534300, 375600, 536300, 376600, 700), Object.assign({part: 'bundle of pomegranate suckers cut in the winter pruning'}, tag('pomegranate')), closed);
  sayT('pomegranate', 533200, 376800, 'tying up pomegranate suckers from the pruning crew', 0);
  sayT('fig', 615000, 290600, 'oiling the pruning saws before the fig pruning', 3.14);

  // ================================================================= 3,-4 the alfalfa checks go dormant; a sheep band grazes the stubble down
  if (AC.alfalfa.stage === 'dormant' && !A.rain) {
    // levees, the head ditch, siphons, the stackyard, the pipe trailer and the crew trailers still fit; they come back tagged dormant
    for (const id of [39132, 39133, 39134, 39135, 39136, 39140, 39162, 39163, 39164, 39165, 39166, 39167, 39174, 39175, 39176, 39177, 39178, 39179, 39180, 39181, 39182, 39183, 39184]) again(byId[id], 'alfalfa');
    for (const id of [39141, 39142]) again(byId[id], 'alfalfa', 'siphon tube left running for the light winter flood');
    const F = (o) => Object.assign(o, tag('alfalfa'), {species: 'alfalfa'});
    hatch('vegetation', 7, [P(246244, -310992, 20), P(273244, -310992, 20), P(273244, -244992, 20), P(246244, -244992, 20)], 'lines', 800, 0, F({part: 'dormant alfalfa, short gray green stubble'}), C.veg2);
    hatch('vegetation', C.veg2, [P(273744, -310992, 20), P(300744, -310992, 20), P(300744, -244992, 20), P(273744, -244992, 20)], 'dots', 900, 0, F({part: 'stubble grazed down to the crowns by the ewes'}), 7);
    hatch('vegetation', C.plumb, [P(302244, -262992, 40), P(314744, -262992, 40), P(314744, -242992, 40), P(302244, -242992, 40)], 'gradient', 600, 0, F({part: 'winter flood water creeping down the east check'}), C.veg2);
    // a band of ewes inside a portable electric net fence in the middle check
    const fx0 = 276500, fx1 = 285500, fy0 = -296000, fy1 = -276000;
    line('vegetation', C.curb, [P(fx0, fy0, 900), P(fx1, fy0, 900), P(fx1, fy1, 900), P(fx0, fy1, 900)], F({part: 'portable electric net fence around the ewes'}), closed);
    line('vegetation', C.elec, rect(fx1 + 300, fy0 + 600, fx1 + 900, fy0 + 1200, 600), F({part: 'solar fence energizer on a stake'}), closed);
    for (let i = 0; i < 22; i++) { const u = fx0 + 1400 + rnd() * (fx1 - fx0 - 2800), v = fy0 + 2600 + rnd() * (fy1 - fy0 - 5200), a = rnd() * Math.PI;
      const c = Math.cos(a), s = Math.sin(a), pts = [[-550, -250], [550, -250], [550, 250], [-550, 250]].map(([q, r]) => P(Math.round(u + q * c - r * s), Math.round(v + q * s + r * c), 700));
      line('vegetation', i % 7 ? C.white : C.struct, pts, F({part: i % 7 ? 'ewe grazing the dormant alfalfa' : 'black faced ewe grazing the dormant alfalfa'}), closed); }
    line('vegetation', C.plumb, rect(fx0 + 1000, fy1 - 1900, fx0 + 3400, fy1 - 1200, 600), F({part: 'stock tank filled from the water trailer'}), closed);
    line('vegetation', C.yellow, rect(fx1 - 2200, fy1 - 1700, fx1 - 1000, fy1 - 1100, 500), F({part: 'mineral tub for the ewes'}), closed);
    { const d = [P(fx0 + 700, fy0 + 1200), P(fx1 - 700, fy0 + 1200), P(fx1 - 700, fy1 - 600), P(fx0 + 700, fy1 - 600), P(fx0 + 700, fy0 + 1200)];
      sym('activity', C.brick, 'dog', d[0], 0, F({activity: 'border collie circling the ewes inside the net fence', anim: {type: 'path', speed: 1700, pts: d}})); }
    sayT('alfalfa', fx0 - 1500, fy0 + 6000, 'counting ewes through a gap in the net fence', 0);
    sayT('alfalfa', fx1 + 1600, fy0 + 3000, 'clipping the fence tester to the net', 3.14);
    // the herder's camp: a sheep wagon and a flatbed with a water tank parked out in the check
    line('vehicle', C.white, rect(290500, -300500, 293000, -295500, 2700), F({part: 'sheep wagon with a canvas top'}), closed);
    line('vehicle', C.struct, [P(292600, -296000, 2700), P(292600, -296000, 3500)], F({part: 'sheep wagon stovepipe'}));
    sym('vehicle', C.car2, 'truck', P(296000, -292000), 0.4, F({part: 'flatbed pickup with a water tank parked out in the stubble'}));
    sayT('alfalfa', 294300, -298000, 'frying eggs on the sheep wagon stove', 1.57);
    // gopher traps along the west levee, marked with flags
    for (let i = 0; i < 6; i++) line('vegetation', C.brick, [P(260600, -300000 + i * 9000, 0), P(260600, -300000 + i * 9000, 700)], F({part: 'flag over a gopher trap on the levee, ' + (i + 1)}));
    sayT('alfalfa', 261800, -282500, 'setting a gopher trap in a fresh mound', 4.71);
    sayT('alfalfa', 262200, -264500, 'probing the levee for a gopher run', 4.71);
    // the irrigator opening the winter flood on the east check
    sayT('alfalfa', 308500, -244600, 'checking the winter flood with a shovel on his shoulder', 3.14);
    // idle equipment parked on the headland: a tractor with an offset disc for the spring
    line('vehicle', C.yellow, [[0, 0, 0], [2200, 0, 0], [2200, 4200, 0], [0, 4200, 0], [0, 0, 0], [0, 0, 2700], [2200, 0, 2700], [2200, 2200, 2700], [0, 2200, 2700], [0, 0, 2700]].map(([a, b, c]) => P(250500 + a, -312800 + b, c)), F({part: 'tractor parked on the south track for the winter'}));
    line('vehicle', C.struct, rect(253500, -313200, 259500, -311600, 600), F({part: 'offset disc parked behind the tractor'}), closed);
    sayT('alfalfa', 249200, -310200, 'greasing the disc bearings before spring', 1.57);
  }
  // every record placed on 3,-4 carries farm: true so the alfalfa keeps showing
  for (const c of k.calls) { const a = c.args; if (!a || !['place_line', 'place_symbol', 'place_hatch'].includes(c.tool)) continue;
    const p0 = a.at || a.pts[0]; if (k.ck(p0[0], p0[1]) === '3:-4') a.meta = Object.assign(a.meta || {}, {farm: true}); }

  // ================================================================= 0,0 Lupine Backyard Ham Radio Room, behind the Cinder Block Bungalow
  {
    const x0 = 60500, y0 = 28000, x1 = x0 + 6000, y1 = y0 + 3000, N = 'Lupine Backyard Ham Radio Room', H = 3048, CH = 2438;
    const {R, O, V, S: Sy, Ot, say: sy} = loc(N, x0, y0);
    wall(N, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], H, -610, true);
    hatch('structure', C.lot, vface(x0, y0, x1, y0, 0, H), 'lines', 300, 90, {building: N, part: 'teal painted board and batten, yard side'}, C.struct);
    hatch('structure', C.struct, vface(x1, y0, x1, y1, 0, 700), 'gradient', 300, 0, {building: N, part: 'dust at the base by the tower'}, C.curb);
    shed(N, x0, y0, x1, y1, H + 100, C.int, C.roof, false);
    door(N, x0 + 1000, y0, 'x', 864, 'radio room door', 1);
    sym('structure', C.sign, 'sign', P(x0 + 3200, y0 - 900), 0, {text: N + '. A call sign painted by hand, no license on file'});
    sym('electrical', C.elec, 'light', P(x0 + 1450, y0 - 300, 2300), 0, Object.assign({building: N, part: 'porch light over the radio room door'}, night));
    hatch('structure', 7, rect(x0 + 100, y0 + 100, x1 - 100, y1 - 100, CH), 'lines', 400, 0, {building: N, part: 'painted plywood ceiling', checks: [['ceiling_height', CH]]});
    hatch('structure', C.struct, rect(x0 + 100, y0 + 100, x1 - 100, y1 - 100, 10), 'dots', 400, 0, {building: N, part: 'gray painted slab floor'});
    R('operating desk along the north wall', C.struct, 2000, 2300, 5200, 2880, 762);
    R('HF transceiver on the desk', C.int, 2600, 2450, 3000, 2750, 900);
    O('HF tuning knob glowing amber', C.yellow, 2800, 2440, 40, 860, {anim: {type: 'blink', period: 2.5, duty: 0.8}});
    R('linear amplifier', C.int, 3100, 2400, 3500, 2800, 920);
    R('antenna tuner with a cross needle SWR meter', C.int, 3600, 2450, 3950, 2750, 880);
    O('beam rotator controller dial', C.curb, 4250, 2600, 120, 850, {n: 10});
    R('13.8 V power supply', C.int, 2100, 2400, 2450, 2800, 900);
    O('desk microphone on a stand', C.struct, 2800, 2380, 60, 980, {n: 8});
    R('paper logbook open to a blank page', C.curb, 4500, 2350, 4900, 2650, 780);
    R('VHF mobile rig on a shelf over the desk', C.int, 4300, 2700, 4800, 2880, 1200);
    V('wall of QSL cards from towns no one has seen', C.sign, 2000, 2880, 3900, 2880, 1350, 2050);
    V('world map with the time zones crossed out', C.lot, 5880, 600, 5880, 2400, 1200, 2000);
    R('workbench on the west wall', C.struct, 120, 400, 800, 2700, 914, {check: ['counter_height', 914]});
    R('soldering station', C.brick, 200, 1500, 500, 1800, 990);
    R('reel of RG-8 coax', C.struct, 200, 600, 600, 1000, 1000);
    V('parts drawer cabinet and shelf of spare tubes', C.brick, 3000, 120, 5000, 120, 300, 1829, {check: ['shelf_height', 1829]});
    R('deep cycle battery bank for the emergency net', C.int, 5300, 300, 5800, 900, 500);
    V('60 A subpanel', C.elec, 5300, 120, 5700, 120, 1100, 1700, {disc: 'electrical'});
    Sy('light', 'light over the operating desk', 3500, 2000, CH);
    Sy('light', 'light over the workbench', 900, 1500, CH);
    Sy('switch', 'switch by the door', 1600, 120, 1219);
    Ot('outlet strip outlet behind the desk', 3200, 2880, 1067);
    Ot('outlet over the workbench', 120, 2000, 1067);
    Ot('outlet for the battery charger', 5880, 400, 457);
    // a lattice tower east of the shed with a three element beam the rotator turns
    const tx = 67700, ty = 29500, TH = 12000;
    for (const [a, b] of [[0, 450], [390, -225], [-390, -225]]) line('structure', C.curb, [P(tx + a, ty + b, 0), P(tx + Math.round(a / 3), ty + Math.round(b / 3), TH)], {part: 'lattice tower leg'});
    line('structure', C.curb, [0, 2000, 4000, 6000, 8000, 10000].flatMap(z => { const f = 1 - z / TH * 0.66; return [P(tx, ty + Math.round(450 * f), z), P(tx + Math.round(390 * f), ty - Math.round(225 * f), z + 1000), P(tx - Math.round(390 * f), ty - Math.round(225 * f), z + 2000)]; }), {part: 'lattice tower zigzag bracing'});
    line('structure', C.struct, [P(tx, ty, TH - 500), P(tx, ty, TH + 1500)], {part: 'antenna mast above the rotator'});
    const bz = TH + 1200, beam = [];
    for (const [u, half] of [[-2400, 2900], [0, 2750], [2400, 2550]]) beam.push(P(tx + u, ty, bz), P(tx + u, ty + half, bz), P(tx + u, ty - half, bz), P(tx + u, ty, bz));
    line('structure', C.int, beam, {part: 'three element beam turning slowly toward the pass', anim: {type: 'spin', rpm: 1, pivot: [tx, ty, bz]}});
    run('electrical', C.struct, [P(x1 - 300, y0 + 2700, 900), P(x1 - 300, y0 + 2700, -300), P(tx - 300, y0 + 2700, -300), P(tx - 300, ty, -300), P(tx - 300, ty, TH)], {building: N, part: 'coax feed line from the tuner up the tower'});
    run('electrical', C.elec, [P(x0 + 5500, y0 + 200, 1100), P(x0 + 5500, y0 + 200, -760), P(85634, y0 + 200, -760), P(85634, 20288, -760), P(85634, 20288, 6400)], {building: N, part: 'underground feeder from the Palo Verde Avenue pole'});
    sy(3300, 1700, 'sitting', 'calling CQ on 40 meters and hearing only static', 1.57);
    sy(4600, 1800, 'standing', 'writing a call sign in the log with no reply beside it', 1.57);
    sy(1300, 1300, 'standing', 'soldering a PL-259 onto fresh coax', 3.14);
    sy(7000, 1200, 'standing', 'checking the tower guy anchor by hand', 1.57);
  }

  // ================================================================= 1,0 Fiddleneck Flower Stand, east of the Little Chuckwalla Diner on Arroyo Street
  {
    const x0 = 134200, y0 = 12300, x1 = x0 + 6000, y1 = y0 + 3000, N = 'Fiddleneck Flower Stand', H = 3353, CH = 2743;
    const {R, O, V, S: Sy, Ot, say: sy} = loc(N, x0, y0);
    wall(N, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], H, -610, true);
    hatch('structure', C.yellow, vface(x0, y0, x1, y0, 0, H), 'brick', 350, 0, {building: N, part: 'buttercream painted brick front, Arroyo Street side'}, C.curb);
    hatch('structure', C.plumb, vface(x0 + 600, y0, x0 + 4400, y0, 900, 2400), 'lines', 200, 0, {building: N, part: 'storefront glass with poinsettias in the window'});
    hatch('structure', C.struct, vface(x0, y1, x1, y1, 0, 800), 'gradient', 300, 0, {building: N, part: 'dust at the base, north side'}, C.curb);
    gableY(N, x0, y0, x1, y1, H + 100, C.brick, C.roof);
    door(N, x1, y0 + 1500, 'y', 914, 'flower stand door', 1);
    sym('structure', C.sign, 'sign', P(x0 + 2500, y0 - 1000), 0, {text: N + '. Cut flowers, poinsettias and desert bouquets. Prices on the tags are blank'});
    sym('electrical', C.elec, 'light', P(x1 + 300, y0 + 1950, 2400), 0, Object.assign({building: N, part: 'light over the flower stand door'}, night));
    hatch('structure', 7, rect(x0 + 100, y0 + 100, x1 - 100, y1 - 100, CH), 'cross', 610, 0, {building: N, part: 'white tin ceiling panels', checks: [['ceiling_height', CH]]});
    hatch('structure', C.brick, rect(x0 + 100, y0 + 100, x1 - 100, y1 - 100, 10), 'cross', 300, 0, {building: N, part: 'terracotta tile floor'});
    R('glass front flower cooler', C.plumb, 300, 2000, 2600, 2880, 2134);
    O('cooler condenser fan', C.struct, 1450, 2440, 180, 2250, {n: 10, anim: {type: 'spin', rpm: 60}});
    R('bucket of red roses in the cooler', C.brick, 500, 2200, 900, 2600, 450);
    R('bucket of white statice in the cooler', C.curb, 1100, 2200, 1500, 2600, 450);
    R('bucket of eucalyptus stems in the cooler', C.veg, 1700, 2200, 2100, 2600, 450);
    R('design counter', C.struct, 3200, 1900, 5200, 2600, 914, {check: ['counter_height', 914]});
    R('half built desert bouquet on the counter', C.veg, 3500, 2100, 3900, 2400, 1150);
    V('spools of ribbon on a wall rack', C.brick, 3300, 2880, 5000, 2880, 1300, 1900);
    R('roll of kraft wrapping paper on a stand', C.curb, 5300, 2100, 5800, 2700, 1000);
    R('sales counter by the door', C.struct, 4800, 400, 5400, 1300, 1067, {check: ['counter_height', 1067]});
    R('POS terminal on the sales counter', C.int, 4850, 450, 5100, 700, 1150);
    R('receipt printer', C.curb, 5150, 450, 5380, 700, 1170);
    R('cash drawer, empty', C.struct, 4820, 800, 5380, 1200, 1000);
    R('card reader', C.int, 4900, 1000, 5050, 1150, 1120);
    for (let i = 0; i < 5; i++) O(i % 2 ? 'pot of red poinsettias on the floor' : 'pot of white poinsettias on the floor', i % 2 ? C.brick : C.curb, 900 + i * 650, 700, 220, 350, {n: 10});
    R('tiered stand of potted desert marigolds', C.yellow, 300, 300, 700, 1500, 900);
    V('shelf of glass vases', C.plumb, 120, 1700, 120, 1950, 1219, 1900, {check: ['shelf_height', 1900]});
    R('hand sink', C.plumb, 2800, 2400, 3100, 2800, 900);
    V('100 A panel', C.elec, 5880, 2300, 5880, 2800, 1100, 1800, {disc: 'electrical'});
    Sy('light', 'light over the cooler', 1400, 1600, CH);
    Sy('light', 'light over the design counter', 4200, 1900, CH);
    Sy('light', 'light over the sales counter', 5000, 800, CH);
    Sy('switch', 'switch by the door', 5880, 2200, 1219);
    Ot('outlet behind the design counter', 4000, 2880, 1067);
    Ot('outlet by the sales counter', 5880, 400, 457);
    Ot('outlet for the cooler', 120, 2300, 457);
    run('electrical', C.elec, [P(x0 + 5700, y0 + 2550, 1100), P(x0 + 5700, y0 + 2550, -760), P(152110, y0 + 2550, -760), P(152110, 11500, -760), P(152110, 11500, 6400)], {building: N, part: 'underground service from the Saguaro Avenue pole'});
    run('plumbing', C.plumb, [P(x0 + 2950, y0 + 2600, 800), P(x0 + 2950, y0 + 2600, -1067), P(x0 + 2950, 1200, -1219)], {building: N, part: 'cold water from the Arroyo Street main to the hand sink'});
    run('plumbing', C.sewer, [P(x0 + 3150, y0 + 2600, -300), P(x0 + 3150, y0 + 2600, -600), P(x0 + 3150, 2400, -1829)], {building: N, part: 'sink drain to the Arroyo Street sewer'});
    sy(3700, 1500, 'standing', 'wiring a desert bouquet with eucalyptus and statice', 1.57);
    sy(4400, 900, 'standing', 'ringing up poinsettias on a drawer with nothing in it', 0);
    sy(1600, 1500, 'standing', 'misting the roses in the flower cooler', 1.57);
    sy(3000, 1250, 'standing', 'choosing a red poinsettia for the diner counter', 4.71);
    sy(7200, 1200, 'standing', 'carrying a bucket of marigolds out to the sidewalk', 3.14);
  }
  for (const c of k.calls) { const a = c.args; if (!a || !a.meta || !a.meta.farmStage) continue; a.meta.almanac = A.key; }

  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
