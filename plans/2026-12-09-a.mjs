// Agent Orange 2026-12-09 a: rebuilds the dairy turn again (PRs 135 and 137 never merged; verify startup_failure). Claims 12,3 for Desert Trumpet Dairy, Zion's first dairy (milk room, double eight herringbone parlor, freestall barn, commodity barn, office),
// new calendar and almanac boards, yard boards redrawn for the day, and the 0,5 wheat crew's fixed gear tagged wheat:tillering.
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
  let seed = 1204; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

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
  sym('structure', C.sign, 'sign', P(613736, 171496), 0, {text: 'Zion almanac. ' + A.line + ' New on the east edge: milk, with nowhere yet to send it.', part: 'Zion almanac board'});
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
  // the winter wheat crew on 0,5 was drawn before tags; its fixed gear now carries wheat:tillering so it retires with the stage
  {
    const ids = new Set([37782, 37783, 37784, 37785, 37786, 37787, 37788, 37789, 37790, 37792, 37793, 37794, 37795, 37796, 37797, 37800, 37801, 37802, 37803, 37804, 37805, 37806, 37807, 37808, 37809]);
    let n = 0;
    for (const r of recsIn('0:5')) if (ids.has(r.id) && r.agent === 'agent-orange' && !r.meta.farmStage) {
      push('remove', {id: r.id}); n++;
      const meta = Object.assign({}, r.meta, tag('wheat'), {farm: true});
      if (r.kind === 'symbol') sym(r.discipline, r.color, r.type, r.at, r.rot || 0, meta);
      else line(r.discipline, r.color, r.pts, meta, Object.assign({closed: !!r.closed}, r.color2 !== undefined ? {color2: r.color2} : {}));
    }
    console.log('WHEAT RETAGGED ' + n);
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
  let s2 = 120431; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };

  // ---------------------------------------------------------------- movers with a seated driver
  const WHO = {wokenBy: "the first module through the gin", how: "woke to the roar of the gin stands"};
  function mover(type, col, label, pts, speed, riderText) {
    const id = nextIdNow();
    sym('vehicle', col, type, pts[0], 0, {part: label, anim: {type: 'path', speed, pts}});
    const rid = nextIdNow(), dp = driverPath(id, pts, rid), ck0 = k.ck(dp[0][0], dp[0][1]);
    const name = pool[ni++]; named.push(name + ': ' + riderText); usedIn(ck0).add(riderText);
    sym('activity', C.person, 'person', dp[0], 0, {pose: 'walking', activity: riderText, name, awake: true, wokenBy: WHO.wokenBy, how: WHO.how, layer: 1, driving: id, anim: {type: 'path', speed, pts: dp}});
  }
  // ================================================================= 12,3 Desert Trumpet Dairy
  // Zion's first dairy, on the outer east edge: north of the sauce packet works, east of the landfill, beside the farm belt.
  k.VSTREET[12] = 'Dropseed Avenue'; k.VSTREET[13] = 'Pickleweed Avenue'; k.HSTREET[3] = 'Agave Street'; k.HSTREET[4] = 'Chuparosa Street';
  const DN = 'Desert Trumpet Dairy';
  const ox3 = 12 * S, oy3 = 3 * S, A3 = ox3 + PL, Y3 = oy3 + PL;
  const B = block(12, 3, {n: true, e: true}, DN + ' grounds',
    [[600, 3000], [600, 18000], [600, 60360], [20000, 60360], [40000, 60360], [60360, 60360]],
    [[A3 + 4000, oy3 + CURB, A3 + 15000, Y3 + 600], [ox3 + S - PL - 600, Y3 + 24500, ox3 + S - CURB, Y3 + 30500]]);
  const {X, Y} = B;
  const sayZ = (x, y, z, pose, text, rot = 0) => { const set = usedIn(k.ck(x, y)); if (set.has(text)) { console.log('DUP ACTIVITY ' + text); return; } set.add(text); person(P(x, y, z), rot, pose, text); };
  const WHOD = {wokenBy: 'the first milking at Desert Trumpet', how: 'woke to the pulsators ticking in the dark'};
  function rigD(label, col, pts, speed, shape, riderText, disc = 'vehicle') {
    const id = nextIdNow(), [x, y, z] = pts[0];
    line(disc, col, shape.map(([a, b, c]) => P(x + a, y + b, z + c)), {part: label, anim: {type: 'path', speed, pts}});
    if (!riderText) return;
    const rid = nextIdNow(), dp = driverPath(id, pts, rid), ck0 = k.ck(dp[0][0], dp[0][1]);
    const name = pool[ni++]; named.push(name + ': ' + riderText); usedIn(ck0).add(riderText);
    sym('activity', C.person, 'person', dp[0], 0, {pose: 'walking', activity: riderText, name, awake: true, wokenBy: WHOD.wokenBy, how: WHOD.how, layer: 1, driving: id, anim: {type: 'path', speed, pts: dp}});
  }
  // a cow is a body box, a head and four legs, nose to +y. Black and white, or a red one now and then.
  const cowShape = (z0 = 0) => [[-300, -1100, 1450], [300, -1100, 1450], [300, 900, 1450], [-300, 900, 1450], [-300, -1100, 1450], [-300, -1100, 700], [-300, 900, 700], [-300, 900, 1450], [0, 1350, 1300], [300, 900, 1450], [300, 900, 700], [300, -1100, 700], [300, -1100, 1450], [300, -1100, 700], [300, -1100, 0], [300, -1100, 700], [-300, -1100, 700], [-300, -1100, 0], [-300, -1100, 700], [-300, 900, 700], [-300, 900, 0], [-300, 900, 700], [300, 900, 700], [300, 900, 0]].map(([a, b, c]) => [a, b, c + z0]);
  const lyingShape = [[-450, -1000, 700], [450, -1000, 700], [450, 900, 700], [-450, 900, 700], [-450, -1000, 700], [-450, -1000, 0], [450, -1000, 0], [450, -1000, 700], [0, 1300, 900], [-450, 900, 700]];
  const cow = (x, y, ang, label, shape, col) => { const c = Math.cos(ang), s = Math.sin(ang); line('activity', col, shape.map(([a, b, z]) => P(Math.round(x + a * c - b * s), Math.round(y + a * s + b * c), z)), {part: label}); };
  const hide = () => (r2() < 0.2 ? C.brick : r2() < 0.5 ? C.struct : C.white);
  const rs = (u0, v0, u1, v1) => [X(u0), Y(v0), X(u1), Y(v1)];

  // ---------------------------------------------------------------- the yard: gravel drives, the dairy sign, a windbreak
  hatch('paving', C.curb, rect(X(4000), Y(0), X(15000), Y(9200), 0), 'dots', 900, 0, {part: 'milk truck pad, gravel'}, C.struct);
  hatch('paving', C.struct, rect(X(1200), Y(24000), X(60960), Y(30500), 0), 'dots', 1400, 0, {part: 'feed lane, packed dirt'}, C.curb);
  hatch('paving', C.struct, rect(X(40500), Y(30500), X(44500), Y(52500), 0), 'dots', 1400, 0, {part: 'east feed lane, packed dirt'}, C.curb);
  sym('structure', C.sign, 'sign', P(X(3000), Y(-1200)), 0, {text: DN + '. Milk every morning at four. Tanker pickup every other day'});
  for (const v of [2500, 5500]) sym('vegetation', C.veg, 'tree', P(X(58800), Y(v)), 0, {part: 'athel tamarisk windbreak on the east line', anim: {type: 'sway', deg: 3, period: 6}});

  // ---------------------------------------------------------------- Desert Trumpet Dairy Milk Room
  const MN = DN + ' Milk Room';
  small(B, MN, X(3000), Y(10000), X(10000), Y(18000), 's', {H: 4267, ceil: 3048, fc: C.white, rc: C.curb, rc2: C.struct, roof: 'gableY', water: true, doorU: 1200, facade: 'lines', facadePart: 'white painted block, tanker side',
    items: [
      ['r', 'bulk milk tank, 6000 gallon stainless, top outline', C.curb, 1000, 3200, 5600, 6600, 2900],
      ['r', 'bulk tank shell at the belly line', C.curb, 1100, 3300, 5500, 6500, 1200],
      ['c', 'bulk tank agitator motor turning', C.int, 2600, 4900, 220, 3150, {n: 10, anim: {type: 'spin', rpm: 30}}],
      ['c', 'bulk tank manway lid', C.curb, 4300, 4900, 300, 2950, {n: 10}],
      ['r', 'bulk tank outlet valve and hose cap', C.struct, 3200, 3000, 3500, 3200, 500],
      ['r', 'tank temperature chart recorder, pen ticking', C.elec, 5700, 6800, 6100, 7100, 1500, {anim: {type: 'blink', period: 3, duty: 0.9}}],
      ['v', 'plate cooler on the west wall, well water side', C.plumb, 150, 3500, 150, 5000, 900, 1900],
      ['c', 'receiver jar, milk sloshing in from the parlor', C.plumb, 6400, 6000, 220, 1800, {n: 10}],
      ['r', 'milk pump under the receiver jar', C.int, 6200, 5300, 6700, 5700, 450],
      ['v', 'inline milk filter sock housing', C.curb, 6850, 4300, 6850, 4900, 1000, 1400],
      ['r', 'two compartment wash vat', C.curb, 400, 7000, 2200, 7650, 914, {check: ['counter_height', 914]}],
      ['c', 'drum of chlorinated alkaline detergent', C.elec, 2700, 7300, 280, 900, {n: 10}],
      ['c', 'drum of acid rinse', C.brick, 3400, 7300, 280, 900, {n: 10}],
      ['r', 'peristaltic chemical pumps on the wall', C.int, 3000, 7700, 3800, 7850, 1500],
      ['r', 'automatic wash controller for the pipeline', C.int, 4300, 7650, 5000, 7850, 1500],
      ['c', '120 gallon water heater', C.int, 5600, 7400, 320, 1800, {n: 10}],
      ['v', 'hose port in the south wall for the tanker', C.struct, 4600, 0, 5100, 0, 600, 1100],
      ['v', 'milk sample rack with a tanker log clipboard', C.sign, 6850, 1000, 6850, 2000, 1200, 1700],
      ['r', 'sample cooler for the hauler', C.plumb, 5800, 600, 6500, 1100, 800],
      ['c', 'floor drain', C.sewer, 3300, 2200, 120, 10, {n: 8, disc: 'plumbing'}],
      ['v', 'wash hose on a reel', C.plumb, 150, 1200, 150, 1700, 900, 1500],
      ['v', 'milk weight board with a blank column for the price', C.sign, 1800, 7850, 2600, 7850, 1300, 2000],
    ],
    people: [['standing', 'pulling a milk sample with a dipper for the hauler', 3500, 2400], ['standing', 'reading the tank thermometer at 38 degrees', 6200, 3200]]});

  // ---------------------------------------------------------------- Desert Trumpet Dairy Milking Parlor, a double eight herringbone
  const PN = DN + ' Milking Parlor', px0 = X(11500), py0 = Y(10000), PW = 18000, PD = 12000, PH = 4267;
  wall(PN, [[px0, py0], [px0 + PW, py0], [px0 + PW, py0 + PD], [px0, py0 + PD]], PH, -1829, true);
  hatch('structure', C.white, vface(px0, py0, px0 + PW, py0, 0, PH), 'lines', 600, 90, {building: PN, part: 'white insulated panel, south wall'}, C.curb);
  hatch('structure', C.struct, vface(px0, py0 + PD, px0 + PW, py0 + PD, 0, 900), 'gradient', 300, 0, {building: PN, part: 'manure splash at the base, north wall'}, C.curb);
  roofOf(PN, px0, py0, px0 + PW, py0 + PD, PH + 100, 'gableX', C.curb, C.struct);
  sym('structure', C.sign, 'sign', P(px0 + 6000, py0 - 1500), 0, {text: PN});
  door(PN, px0 + 2500, py0, 'x', 914, 'operator door, south', 1);
  line('structure', C.struct, [P(px0 + PW, py0 + 7400), P(px0 + PW, py0 + 7400, 2438), P(px0 + PW, py0 + 10400, 2438), P(px0 + PW, py0 + 10400)], {building: PN, part: 'cow entry from the holding pen, north side'});
  line('structure', C.struct, [P(px0 + PW, py0 + 1600), P(px0 + PW, py0 + 1600, 2438), P(px0 + PW, py0 + 4600, 2438), P(px0 + PW, py0 + 4600)], {building: PN, part: 'cow entry from the holding pen, south side'});
  for (const v of [0, PD]) line('structure', C.struct, [P(px0 + 3000, py0 + v), P(px0 + 3000, py0 + v, 2438), P(px0 + 15000, py0 + v, 2438), P(px0 + 15000, py0 + v)], {building: PN, part: v ? 'rapid exit gate to the return lane, north' : 'rapid exit gate to the return lane, south'});
  hatch('structure', 7, rect(px0 + 100, py0 + 100, px0 + PW - 100, py0 + PD - 100, 3048), 'lines', 600, 0, {building: PN, part: 'white washable ceiling panels', checks: [['ceiling_height', 3048]]});
  const pl = loc(PN, px0, py0);
  // the pit, 1067 below the cow platforms
  pl.R('operator pit floor, grooved concrete', C.curb, 2000, 5000, 16000, 7000, -1067);
  pl.R('pit curb at the platform edge', C.struct, 2000, 5000, 16000, 7000, 0);
  for (let i = 0; i < 7; i++) line('interior', C.struct, rect(px0 + 16000 + i * 280, py0 + 5000, px0 + 16280 + i * 280, py0 + 7000, -1067 + (i + 1) * 152), Object.assign({building: PN, part: 'pit stair tread ' + (i + 1)}, {checks: [['stair_riser', 152], ['stair_tread', 280]]}), closed);
  pl.R('butt rail along the north platform', C.curb, 2000, 7100, 16000, 7250, 1100);
  pl.R('butt rail along the south platform', C.curb, 2000, 4750, 16000, 4900, 1100);
  // herringbone stall dividers, angled so each cow stands at 35 degrees to the pit
  for (let i = 0; i < 8; i++) {
    const u = 3000 + i * 1600;
    line('interior', C.curb, [P(px0 + u, py0 + 7300, 1000), P(px0 + u + 1800, py0 + 10200, 1000), P(px0 + u + 1800, py0 + 10200, 0)], {building: PN, part: 'north stall divider ' + (i + 1)});
    line('interior', C.curb, [P(px0 + u, py0 + 4700, 1000), P(px0 + u + 1800, py0 + 1800, 1000), P(px0 + u + 1800, py0 + 1800, 0)], {building: PN, part: 'south stall divider ' + (i + 1)});
    pl.O('milking claw on cow ' + (i + 1) + ' north', C.curb, u + 900, 7500, 120, 350, {n: 8});
    pl.O('milking claw on cow ' + (i + 1) + ' south', C.curb, u + 900, 4500, 120, 350, {n: 8});
    pl.V('milk meter and detacher, stall ' + (i + 1) + ' north', C.int, u + 200, 6950, u + 600, 6950, -300, 300);
    if (i % 2 === 0) pl.V('pulsator light, stall ' + (i + 1) + ' north', C.elec, u + 700, 6950, u + 800, 6950, 350, 450, {anim: {type: 'blink', period: 1, duty: 0.6}});
    pl.V('milk meter and detacher, stall ' + (i + 1) + ' south', C.int, u + 200, 5050, u + 600, 5050, -300, 300);
    if (i % 2 === 1) pl.V('pulsator light, stall ' + (i + 1) + ' south', C.elec, u + 700, 5050, u + 800, 5050, 350, 450, {anim: {type: 'blink', period: 1, duty: 0.6}});
    cow(px0 + u + 1730, py0 + 8800, -0.61, 'cow in the north stalls being milked, ' + (i + 1), cowShape(), hide());
    cow(px0 + u + 1730, py0 + 3200, Math.PI + 0.61, 'cow in the south stalls being milked, ' + (i + 1), cowShape(), hide());
  }
  line('plumbing', C.curb, [P(px0 + 2000, py0 + 6900, -200), P(px0 + 16000, py0 + 6900, -200)], {building: PN, part: 'stainless milk line, north side'});
  line('plumbing', C.curb, [P(px0 + 2000, py0 + 5100, -200), P(px0 + 16000, py0 + 5100, -200)], {building: PN, part: 'stainless milk line, south side'});
  line('plumbing', C.int, [P(px0 + 2000, py0 + 6000, 2400), P(px0 + 16000, py0 + 6000, 2400)], {building: PN, part: 'pulsation vacuum line over the pit'});
  run('plumbing', C.curb, [P(px0 + 2000, py0 + 6000, -200), P(px0 - 2100, py0 + 6000, 1200), P(X(9400), Y(16000), 1800)], {building: PN, part: 'milk line from the pit to the receiver jar'});
  pl.R('vacuum pump with a variable speed drive', C.int, 500, 9500, 1700, 11500, 900);
  pl.R('vacuum balance tank', C.plumb, 500, 8300, 1300, 9100, 1500);
  pl.R('pit wash hose station', C.plumb, 2100, 5100, 2400, 5400, -200);
  pl.R('teat dip cups on a shelf in the pit', C.yellow, 9000, 5100, 9600, 5300, -100);
  pl.R('towel bin of clean cloth towels', C.white, 12000, 5100, 12600, 5400, -500);
  pl.V('parlor control panel with cow number display', C.elec, 16000, 6000, 16000, 6800, 200, 900, {disc: 'electrical'});
  pl.V('cow ID antenna at the entry, north', C.elec, 17800, 7600, 17800, 10200, 400, 600, {disc: 'electrical'});
  pl.R('main panel for the parlor', C.elec, 300, 150, 1100, 400, 1800, {disc: 'electrical'});
  for (const [u, v] of [[4000, 6000], [8000, 6000], [12000, 6000], [4000, 2000], [12000, 10000]]) sym('electrical', C.elec, 'light', P(px0 + u, py0 + v, 3000), 0, {building: PN, part: 'vapor tight LED light'});
  for (const [u, v, z] of [[150, 3000, 1067], [150, 8000, 1067], [PW - 150, 6000, 457], [9000, PD - 150, 1067]]) pl.Ot('wet location outlet', u, v, z);
  pl.O('parlor exhaust fan, east gable', C.int, 16500, 11400, 450, 2800, {n: 10, anim: {type: 'spin', rpm: 45}});
  pl.O('parlor exhaust fan, west gable', C.int, 1500, 11400, 450, 2800, {n: 10, anim: {type: 'spin', rpm: 45}});
  run('electrical', C.elec, [P(X(600), Y(18000), 6400), P(px0 + 700, py0 + PD + 400, 4200), P(px0 + 700, py0 + PD + 400, 1800), P(px0 + 700, py0 + 300, 1800)], {building: PN, part: 'service drop to the parlor panel'});
  run('plumbing', C.plumb, [P(X(600), Y(6000), -1219), P(px0 + 2250, Y(6000), -1219), P(px0 + 2250, py0 + 5250, -1219), P(px0 + 2250, py0 + 5250, -200)], {building: PN, part: 'wash water to the pit hose station'});
  run('plumbing', C.sewer, [P(px0 + 9000, py0 + 6000, -1300), P(px0 + 9000, py0 + 6000, -1700), P(px0 + 9000, Y(1700), -1900)], {building: PN, part: 'pit drain to the manure line'});
  sayZ(px0 + 5200, py0 + 6000, -1067, 'standing', 'dipping teats down the north side of the pit', 1.57);
  sayZ(px0 + 10300, py0 + 6000, -1067, 'standing', 'hanging a milking claw on cow number 214', 4.71);
  sayZ(px0 + 14200, py0 + 6200, -1067, 'standing', 'stripping a quarter into the strip cup', 1.57);
  // holding pen east of the parlor with a crowd gate and a shade
  const hx = X(30000), hy = Y(10000);
  line('structure', C.curb, [P(hx, hy + 12000, 1300), P(hx + 8000, hy + 12000, 1300), P(hx + 8000, hy, 1300), P(hx, hy, 1300)], {part: 'holding pen pipe fence'});
  hatch('structure', C.veg2, rect(hx, hy, hx + 8000, hy + 12000, 4300), 'cross', 900, 0, {part: 'shade cloth over the holding pen'});
  for (const [a, b] of [[0, 0], [8000, 0], [0, 12000], [8000, 12000]]) line('structure', C.struct, [P(hx + a, hy + b, 0), P(hx + a, hy + b, 4300)], {part: 'shade post'});
  line('plumbing', C.plumb, [P(hx + 4000, hy + 300, 3000), P(hx + 4000, hy + 11700, 3000)], {part: 'cow cooling soaker line over the pen'});
  line('structure', C.yellow, [P(hx + 7000, hy + 300, 1300), P(hx + 7000, hy + 11700, 1300)], {part: 'crowd gate easing the cows toward the parlor', anim: {type: 'path', speed: 120, pts: [P(hx + 7000, hy + 6000, 1300), P(hx + 5000, hy + 6000, 1300), P(hx + 7000, hy + 6000, 1300)]}});
  for (let i = 0; i < 12; i++) { const u = 800 + (i % 3) * 1700 + r2() * 300, v = 1300 + Math.floor(i / 3) * 2700 + r2() * 300; cow(hx + Math.round(u), hy + Math.round(v), Math.PI / 2 + (r2() - 0.5) * 0.6, 'cow waiting her turn in the holding pen', cowShape(), hide()); }
  say(hx + 8900, hy + 4000, 'standing', 'pushing up the last cows with a sorting stick', 4.71);
  // cows walking single file: out the rapid exit, up the return lane to the barn, across to the pen, into the parlor
  { const lp = [P(X(16000), Y(23200)), P(X(16000), Y(31000)), P(X(36000), Y(31000)), P(X(36000), Y(22800)), P(X(29200), Y(20800)), P(X(16000), Y(20800)), P(X(16000), Y(23200))];
    for (let i = 0; i < 4; i++) rigD('cow walking the return lane, ' + (i + 1), i === 2 ? C.brick : C.struct, lp, 500, cowShape(), null, 'activity'); }

  // ---------------------------------------------------------------- Desert Trumpet Dairy Freestall Barn: open sides, a drive through feed alley
  const FN = DN + ' Freestall Barn', fx = X(3000), fy = Y(32000), FW = 37000, FD = 20000, FH = 4877;
  wall(FN, [[fx, fy], [fx + FW, fy], [fx + FW, fy + FD], [fx, fy + FD]], FH, -610, true);
  hatch('structure', C.veg2, vface(fx, fy, fx + FW, fy, 1200, 3600), 'lines', 400, 0, {building: FN, part: 'roll up side curtain, rolled up, south'}, C.curb);
  hatch('structure', C.veg2, vface(fx, fy + FD, fx + FW, fy + FD, 1200, 3600), 'lines', 400, 0, {building: FN, part: 'roll up side curtain, rolled up, north'}, C.curb);
  roofOf(FN, fx, fy, fx + FW, fy + FD, FH + 100, 'gableX', C.curb, C.struct);
  line('structure', C.struct, [P(fx + 9000, fy + FD / 2 + 1, FH + 100 + Math.round(FD / 2 * 0.25)), P(fx + 28000, fy + FD / 2 + 1, FH + 100 + Math.round(FD / 2 * 0.25) + 600)], {building: FN, part: 'open ridge vent over the stalls'});
  sym('structure', C.sign, 'sign', P(fx - 1500, fy + 3000), 0, {text: FN});
  for (const x of [fx, fx + FW]) line('structure', C.struct, [P(x, fy + 8000), P(x, fy + 8000, 4267), P(x, fy + 12300, 4267), P(x, fy + 12300)], {building: FN, part: x === fx ? 'drive through door, west end of the feed alley' : 'drive through door, east end of the feed alley'});
  const fl = loc(FN, fx, fy);
  fl.R('feed alley, concrete, 4.3 m', C.curb, 300, 8000, FW - 300, 12300, 0);
  fl.R('north feed bunk, smooth concrete', C.curb, 300, 12300, FW - 300, 13000, 450);
  fl.R('south feed bunk, smooth concrete', C.curb, 300, 7300, FW - 300, 8000, 450);
  fl.R('north self locking headlocks', C.yellow, 300, 13000, FW - 300, 13150, 1300);
  fl.R('south self locking headlocks', C.yellow, 300, 7150, FW - 300, 7300, 1300);
  fl.R('feed windrow on the north bunk, total mixed ration', C.veg, 600, 12350, FW - 600, 12900, 600);
  fl.R('feed windrow on the south bunk, pushed up', C.veg, 600, 7400, FW - 600, 7950, 600);
  // freestall beds in groups along the outer walls, with loops for the dividers
  for (const [v0, v1, side] of [[400, 2800, 'south'], [17200, 19600, 'north']]) for (let g = 0; g < 4; g++) {
    const u0 = 600 + g * 9000, pts = [];
    for (let s = 0; s <= 7; s++) { const u = u0 + s * 1219; pts.push(P(fx + u, fy + v0, 1100), P(fx + u, fy + v1, 1100), P(fx + u, fy + v1, 700), P(fx + u, fy + v0, 700)); }
    line('interior', C.curb, pts, {building: FN, part: 'freestall loop dividers, ' + side + ' row group ' + (g + 1)});
    hatch('structure', C.veg2, [P(fx + u0, fy + v0, 200), P(fx + u0 + 8533, fy + v0, 200), P(fx + u0 + 8533, fy + v1, 200), P(fx + u0, fy + v1, 200)], 'dots', 500, 0, {building: FN, part: 'sand bedding in the stalls, ' + side + ' group ' + (g + 1)});
    line('interior', C.struct, [P(fx + u0, fy + (side === 'south' ? v1 + 200 : v0 - 200), 100), P(fx + u0 + 8533, fy + (side === 'south' ? v1 + 200 : v0 - 200), 100)], {building: FN, part: 'brisket board, ' + side + ' group ' + (g + 1)});
  }
  fl.R('scrape alley, south pen, grooved concrete', C.struct, 300, 3200, FW - 300, 7000, 10);
  fl.R('scrape alley, north pen, grooved concrete', C.struct, 300, 13300, FW - 300, 16800, 10);
  for (const u of [9000, 27000]) { fl.R('stainless water trough, ' + (u < 20000 ? 'west' : 'east') + ' crossover', C.plumb, u, 3400, u + 2400, 4000, 750); fl.R('stainless water trough, north pen ' + (u < 20000 ? 'west' : 'east'), C.plumb, u, 16000, u + 2400, 16600, 750); }
  fl.O('rotating cow brush, south pen', C.brick, 18500, 4500, 350, 1300, {n: 10, anim: {type: 'spin', rpm: 20}});
  for (let i = 0; i < 6; i++) fl.O('72 inch circulation fan over the stalls ' + (i + 1), C.int, 4000 + i * 6000, i % 2 ? 2000 : 18000, 900, 3500, {n: 12, anim: {type: 'spin', rpm: 60}});
  line('plumbing', C.plumb, [P(fx + 300, fy + 7600, 2900), P(fx + FW - 300, fy + 7600, 2900)], {building: FN, part: 'feedline sprinkler soaker, south'});
  line('plumbing', C.plumb, [P(fx + 300, fy + 12700, 2900), P(fx + FW - 300, fy + 12700, 2900)], {building: FN, part: 'feedline sprinkler soaker, north'});
  for (const u of [6000, 18000, 30000]) for (const v of [5000, 15000]) sym('electrical', C.elec, 'light', P(fx + u, fy + v, 4200), 0, {building: FN, part: 'barn LED high bay'});
  fl.R('fan and soaker controller with a thermostat', C.elec, 200, 5000, 600, 5600, 1500, {disc: 'electrical'});
  fl.Ot('outlet by the controller', 150, 6000, 1067);
  fl.Ot('outlet by the east trough', FW - 150, 4200, 1067);
  run('electrical', C.elec, [P(X(20000), Y(60360), 6400), P(fx + 17000, fy + FD + 400, 4200), P(fx + 17000, fy + FD + 400, 4000), P(fx + 17000, fy + FD - 500, 4000)], {building: FN, part: 'service drop to the barn fan circuits'});
  run('plumbing', C.plumb, [P(X(600), fy + 3700, -1219), P(fx + 9000, fy + 3700, -1219), P(fx + 9000, fy + 3700, 600)], {building: FN, part: 'water line to the troughs'});
  // cows lying in the beds and at the headlocks
  for (let i = 0; i < 18; i++) { if (r2() < 0.25) continue; const g = Math.floor(i / 4.5), side = i % 2, u = 600 + (i % 9) * 3900 + 600, v = side ? 18400 : 1600; cow(fx + u, fy + v, side ? -Math.PI / 2 : Math.PI / 2, 'cow lying in a sand bedded stall chewing her cud', lyingShape, hide()); }
  for (let i = 0; i < 10; i++) { const u = 1500 + i * 3500 + Math.round(r2() * 800), side = i % 2; cow(fx + u, fy + (side ? 14300 : 6000), side ? Math.PI : 0, side ? 'cow with her head through the north headlocks eating' : 'cow with her head through the south headlocks eating', cowShape(), hide()); }
  // the feed mixer wagon: down the alley, out the east door, south past the silage face, back west on the feed lane
  { const t = [[-1300, -4000, 0], [1300, -4000, 0], [1300, 2000, 0], [-1300, 2000, 0], [-1300, -4000, 0], [-1300, -4000, 3000], [1300, -4000, 3000], [1300, 2000, 3000], [-1300, 2000, 3000], [-1300, -4000, 3000], [-1300, 2000, 3000], [-1300, 2000, 0]];
    rigD('vertical mixer feed truck dropping a ration down the bunks', C.brick, [P(X(1700), Y(42150)), P(X(42500), Y(42150)), P(X(42500), Y(27200)), P(X(1700), Y(27200)), P(X(1700), Y(42150))], 1600, t, 'driving the mixer truck down the feed alley'); }
  say(fx + 1600, fy + 9800, 'standing', 'pushing up feed with a rubber tire scraper', 1.57);
  say(fx + 22000, fy + 5200, 'standing', 'checking a cow tag number against the vet list', 3.14);
  say(fx + 33000, fy + 15000, 'standing', 'scraping the north alley toward the flush gutter', 0);

  // ---------------------------------------------------------------- Desert Trumpet Dairy Commodity Barn, open to the west, three push wall bays
  const CN = DN + ' Commodity Barn', cx0 = X(45000), cy0 = Y(32000), CW = 14500, CD = 18000, CH = 7315;
  wall(CN, [[cx0, cy0], [cx0 + CW, cy0], [cx0 + CW, cy0 + CD], [cx0, cy0 + CD]], CH, -610, true);
  hatch('structure', C.curb, vface(cx0 + CW, cy0, cx0 + CW, cy0 + CD, 0, CH), 'lines', 914, 90, {building: CN, part: 'galvanized corrugated back wall, east'}, C.struct);
  roofOf(CN, cx0, cy0, cx0 + CW, cy0 + CD, CH + 100, 'shedN', C.curb, C.struct);
  sym('structure', C.sign, 'sign', P(cx0 - 1800, cy0 + 1000), 0, {text: CN});
  line('structure', C.struct, [P(cx0, cy0 + 300), P(cx0, cy0 + 300, 6100), P(cx0, cy0 + CD - 300, 6100), P(cx0, cy0 + CD - 300)], {building: CN, part: 'open front of the bays, west'});
  const cl = loc(CN, cx0, cy0);
  for (const v of [6000, 12000]) line('interior', C.curb, [P(cx0 + 200, cy0 + v, 0), P(cx0 + CW - 200, cy0 + v, 0), P(cx0 + CW - 200, cy0 + v, 2438), P(cx0 + 200, cy0 + v, 2438), P(cx0 + 200, cy0 + v, 0)], {building: CN, part: 'precast push wall between bays'});
  line('interior', C.white, blob(cx0 + 8000, cy0 + 3000, 2400, 14, 2, 1800), {building: CN, part: 'pile of fuzzy whole cottonseed from the Pepperweed Flat gin'}, closed);
  line('interior', C.white, blob(cx0 + 8200, cy0 + 3100, 1200, 10, 4, 2700), {building: CN, part: 'top of the cottonseed pile'}, closed);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) cl.R('stack of alfalfa hay, 3 by 4 bales', C.veg2, 3000 + j * 2500, 6600 + i * 1700, 5400 + j * 2500, 8200 + i * 1700, 3600 - i * 600);
  line('interior', C.yellow, blob(cx0 + 8000, cy0 + 15000, 2000, 14, 6, 1500), {building: CN, part: 'pile of rolled barley'}, closed);
  cl.R('mineral and vitamin premix totes on pallets', C.int, 12500, 14000, 14000, 16500, 1300);
  cl.V('bay board, cottonseed, hay, barley, weights in pencil and no prices', C.sign, CW - 150, 2000, CW - 150, 4000, 1300, 2100);
  cl.R('feed scale indicator on a post', C.elec, 500, 12600, 900, 13000, 1500, {disc: 'electrical'});
  cl.R('panel for the bay lights', C.elec, CW - 450, 16500, CW - 150, 17300, 1500, {disc: 'electrical'});
  for (const v of [3000, 9000, 15000]) sym('electrical', C.elec, 'light', P(cx0 + 7000, cy0 + v, 6000), 0, {building: CN, part: 'bay LED flood'});
  cl.Ot('outlet on the back wall', CW - 150, 10000, 1067);
  run('electrical', C.elec, [P(X(60360), Y(60360), 6400), P(cx0 + CW - 300, cy0 + CD + 400, 4200), P(cx0 + CW - 300, cy0 + CD + 400, 1500), P(cx0 + CW - 300, cy0 + 16900, 1500)], {building: CN, part: 'service drop to the bay panel'});
  sym('vehicle', C.yellow, 'cart', P(cx0 + 1500, cy0 + 9500), Math.PI / 2, {part: 'wheel loader parked at the hay bay'});
  say(cx0 + 1200, cy0 + 13500, 'standing', 'writing the barley weight on the bay board in pencil', 4.71);
  say(cx0 + 1000, cy0 + 4800, 'standing', 'scooping cottonseed into a bucket to show the nutritionist', 3.14);
  // silage pile south of the commodity barn, under black plastic held by tires
  { const sx0 = X(45000), sy0 = Y(9000), sx1 = X(59500), sy1 = Y(23000);
    line('lot', C.struct, [P(sx0, sy0, 0), P(sx1, sy0, 0), P(sx1, sy1, 0), P(sx0, sy1, 0), P(sx0, sy0, 0), P(sx0 + 3000, sy0 + 2500, 3600), P(sx1 - 3000, sy0 + 2500, 3600), P(sx1 - 3000, sy1 - 2500, 3600), P(sx0 + 3000, sy1 - 2500, 3600), P(sx0 + 3000, sy0 + 2500, 3600)], {part: 'sorghum silage pile under black plastic'});
    hatch('lot', C.struct, [P(sx0 + 3000, sy0 + 2500, 3600), P(sx1 - 3000, sy0 + 2500, 3600), P(sx1 - 3000, sy1 - 2500, 3600), P(sx0 + 3000, sy1 - 2500, 3600)], 'dots', 1200, 0, {part: 'old tires holding the silage plastic down'}, C.curb);
    hatch('lot', C.veg2, [P(sx0, sy0 + 500, 0), P(sx0, sy1 - 500, 0), P(sx0 + 3000, sy1 - 2500, 3600), P(sx0 + 3000, sy0 + 2500, 3600)], 'lines', 300, 0, {part: 'open silage face, cut clean by the facer'}, C.veg);
    say(sx0 - 1500, sy0 + 6000, 'standing', 'peeling back the plastic for today\'s silage face', 1.57); }

  // ---------------------------------------------------------------- Desert Trumpet Dairy Office, with a counter at the gate
  small(B, DN + ' Office', X(19000), Y(1500), X(27000), Y(7500), 's', {H: 3658, fc: C.brick, rc: C.brick, rc2: C.roof, roof: 'hip', water: true, doorU: 1500, facade: 'brick', facadePart: 'red brick front facing Agave Street',
    items: [
      ['r', 'front counter', C.brick, 400, 1800, 4000, 2300, 1067, {check: ['counter_height', 1067]}],
      ['r', 'POS terminal on the counter', C.int, 800, 1900, 1100, 2200, 1350],
      ['r', 'receipt printer', C.int, 1400, 1900, 1700, 2200, 1100],
      ['r', 'card reader on a swivel', C.int, 2000, 1850, 2200, 2050, 1150],
      ['r', 'cash drawer under the counter, empty', C.struct, 2500, 1900, 3100, 2250, 900],
      ['r', 'glass door cooler of milk in jugs', C.plumb, 5300, 300, 7700, 1000, 1981],
      ['r', 'milk ticket printer for the tanker', C.int, 3400, 1900, 3800, 2200, 1100],
      ['r', 'herd records desk', C.struct, 4800, 3800, 6800, 4600, 760],
      ['r', 'herd management computer with the cow list', C.int, 5200, 3900, 5700, 4300, 1150],
      ['v', 'wall chart of cow numbers and fresh dates', C.sign, 7850, 2500, 7850, 4500, 1100, 2000],
      ['v', 'Zion calendar copied from Marisol\'s board, milk weights on each day', C.sign, 400, 5850, 2200, 5850, 1200, 2000],
      ['r', 'filing cabinet of tanker slips with blank destinations', C.struct, 300, 4600, 800, 5100, 1320],
      ['r', 'crew lockers', C.int, 2600, 5300, 4400, 5850, 1830],
      ['r', 'coffee counter with a pot on', C.brick, 4800, 5300, 6400, 5850, 914, {check: ['counter_height', 914]}],
      ['r', 'hand sink', C.plumb, 6600, 5300, 7200, 5750, 864, {check: ['counter_height', 864]}],
      ['r', 'boot wash tub by the door', C.plumb, 400, 400, 900, 900, 400],
    ],
    people: [['standing', 'ringing up a gallon of milk with no price on the screen', 2000, 1200], ['sitting', 'entering this morning\'s milk weights cow by cow', 5600, 3200], ['standing', 'pouring coffee after the four o\'clock milking', 5600, 4900]]});

  // ---------------------------------------------------------------- the milk tanker at the milk room, with nowhere yet to haul
  line('vehicle', C.curb, [P(X(4200), Y(5200), 2850), P(X(14200), Y(5200), 2850), P(X(14200), Y(5200), 550), P(X(4200), Y(5200), 550), P(X(4200), Y(5200), 2850)], {part: 'milk tanker, stainless barrel, 6000 gallons'});
  sym('vehicle', C.brick, 'truck', P(X(16200), Y(5200)), -Math.PI / 2, {part: 'tanker tractor, bill of lading with the destination left blank'});
  line('plumbing', C.curb, [P(X(7900), Y(5800), 900), P(X(7900), Y(8000), 300), P(X(7900), Y(10000), 800)], {part: 'tanker hose run to the milk room port'});
  say(X(6200), Y(7800), 'standing', 'hooking the tanker hose to the milk room port', 0);
  say(X(12500), Y(7200), 'standing', 'staring at the blank destination line on the bill of lading', 0);

  // ---------------------------------------------------------------- calf hutches and the manure settling basin on the north line
  for (let i = 0; i < 12; i++) {
    const u = 3500 + i * 2900, x = X(u), y = Y(54500);
    line('structure', C.white, [P(x, y, 0), P(x + 1200, y, 0), P(x + 1200, y + 2400, 0), P(x, y + 2400, 0), P(x, y, 0), P(x, y + 300, 1300), P(x + 1200, y + 300, 1300), P(x + 1200, y + 2400, 0), P(x + 1200, y + 300, 1300), P(x + 1200, y, 0)], {part: 'white poly calf hutch ' + (i + 1)});
    line('structure', C.curb, [P(x, y, 900), P(x, y - 1800, 900), P(x + 1200, y - 1800, 900), P(x + 1200, y, 900)], {part: 'wire pen in front of hutch ' + (i + 1)});
    if (i % 3 !== 2) cow(x + 600, y - 900, Math.PI + (r2() - 0.5), 'heifer calf in her pen', cowShape().map(([a, b, c]) => [Math.round(a * 0.6), Math.round(b * 0.55), Math.round(c * 0.6)]), hide());
  }
  say(X(14250), Y(53300), 'standing', 'carrying two buckets of milk replacer down the hutch row', 1.57);
  say(X(27000), Y(51400), 'standing', 'bottle feeding a calf born at three this morning', 0);
  line('lot', C.struct, blob(X(52000), Y(56000), 3200, 18, 3, -1500), {part: 'manure settling basin, clay lined'}, closed);
  hatch('lot', C.veg2, blob(X(52000), Y(56000), 2500, 16, 3, -1200), 'gradient', 600, 0, {part: 'brown water in the settling basin'}, C.struct);
  line('plumbing', C.sewer, [P(X(39000), Y(42000), -900), P(X(44000), Y(53500), -1200), P(X(48600), Y(55500), -1200)], {part: 'flush line from the barn gutters to the basin'});
  sym('structure', C.sign, 'sign', P(X(46000), Y(51500)), 0, {text: 'Settling basin. No swimming, no dogs, no garbage'});
  for (const c of k.calls) { const a = c.args; if (!a || !a.meta || !a.meta.farmStage) continue; a.meta.almanac = A.key; }
  if (ni) console.log('NAMED ' + named.length + ' ' + named.join(' / '));
  if (missing) console.log('MISSING ' + missing);
}
