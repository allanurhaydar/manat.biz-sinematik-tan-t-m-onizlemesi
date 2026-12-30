{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), ramp = (x, a, b) => ease(clamp((x - a) / (b - a)));
const PHONE = '905488256666'; // the WhatsApp number already published on manat.biz

// ---- language ----------------------------------------------------------------
let lang = 'tk', T = COPY.tk;
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
function setLang(l) {
  lang = COPY[l] ? l : 'tk'; T = COPY[lang]; root.lang = lang;
  document.title = T.title;
  $$('[data-t]').forEach(e => e.textContent = T[e.dataset.t]);
  $$('[data-a]').forEach(e => e.alt = T[e.dataset.a]);
  $$('[data-l]').forEach(e => e.setAttribute('aria-label', T[e.dataset.l]));
  $$('[data-p]').forEach(e => e.placeholder = T[e.dataset.p]);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('#shot').src = `img/app-${lang}.webp`;
  $$('.out').forEach(o => { if (!o.hidden) o.make(); });
  $$('.err').forEach(e => e.textContent = '');
  motionLabel(); if (world) measure();
}
$$('[data-lang]').forEach(b => b.onclick = () => { keep('manat-lang', b.dataset.lang); setLang(b.dataset.lang); });

// ---- motion preference ---------------------------------------------------------
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let still = false;
const motionLabel = () => $('#motion').setAttribute('aria-label', still ? T.motionOn : T.motionOff);
function setStill(v) {
  // stay in the same scene when the layout changes
  const old = scenes.findLast(s => scrollY >= s.y0 - 2), id = old && old.el.id;
  still = v; root.classList.toggle('still', v); motionLabel();
  if (v) $$('.beat,.horse,.phone,.world,.half,.half figcaption').forEach(e => { e.removeAttribute("style"); e._v = undefined; });
  measure(); if (id && scrollY > 10) { document.getElementById(id).scrollIntoView(); }
  cur = scrollY; lastKey = ''; wake();
}
$('#motion').onclick = () => { const v = !still; keep('manat-motion', v ? 'off' : 'on'); setStill(v); };
reduce.addEventListener('change', () => setStill(reduce.matches));

// ---- timeline ------------------------------------------------------------------
// Every keyframe is [scene, progress 0..1 within the scene, value]
const MEET = [0, 2.9, 4];
const HUB = {hasyl: [-4, 0, -4], app: [4, 0, -8], you: [0, 0, 4]};
const K = {
  pos: [[0,0,[0,1.25,7.2]],[0,1,[0,1.5,5.4]],[1,.45,[1.7,2.3,4.3]],[1,1,[0,1.75,5]],[2,.35,[-2.9,1.35,6.1]],[2,1,[4.3,1.9,5.6]],[3,.32,[8.6,3.6,8.6]],[3,.6,[5.2,2.2,4.6]],[3,.8,[.5,.35,.9]],[3,1,[.02,.9,.05]],[4,.2,[.02,3,.05]],[4,.5,[0,3.4,15]],[4,1,[0,3.4,15]],[5,.12,[0,1.5,9]],[5,.34,[0,1.8,9.5]],[5,.62,[0,5.2,17]],[5,1,[0,6.2,20]],[6,.55,[0,2.5,13]],[7,1,[0,2.2,12]]],
  tgt: [[0,0,[0,1.55,0]],[0,1,[0,1.8,0]],[1,1,[0,1.8,0]],[2,.35,[0,1.05,0]],[2,1,[0,1.25,0]],[3,.32,[0,3.5,0]],[3,.6,[0,4.4,0]],[3,.8,[0,8,0]],[3,1,[0,9,0]],[4,.2,[0,11,0]],[4,.5,[0,1.4,-4]],[4,1,[0,1.4,-4]],[5,.12,[0,1.9,-2]],[5,.34,[0,2,-2]],[5,.62,[0,1.3,-8]],[5,1,[0,1.3,-8]],[6,.55,[0,2.6,-6]],[7,1,[0,3.2,-6]]],
  up: [[3,.6,[0,1,0]],[3,.82,[0,.4,-1]],[3,1,[0,.05,-1]],[4,.3,[0,.05,-1]],[4,.31,[0,1,0]]],
  light: [[0,0,[0,1.75,0]],[2,0,[0,1.9,0]],[2,.4,[0,1.35,0]],[3,.04,[0,1.35,0]],[3,.12,[0,.3,0]],[3,.58,[0,8.8,0]],[4,.3,[0,8.8,0]],[4,.31,MEET],[4,.75,MEET],[4,.9,[0,1.2,4]],[5,1,[0,1.2,4]],[6,.55,[0,2.5,4]],[7,.5,[0,3.2,-2]],[7,1,[0,4.6,-6]]],
  I: [[0,0,1],[0,1,1.1],[1,1,1.25],[2,.35,2.1],[2,1,2.1],[3,.1,1.2],[3,1,1.5],[4,.3,1.5],[4,.31,1.5],[4,.75,1.7],[4,.9,.5],[5,.2,.5],[5,.8,.9],[6,0,.55],[6,1,.7],[7,.5,1.2],[7,1,1.6]],
  draw: [[0,.45,0],[1,.72,1]], m2: [[1,.82,0],[2,.36,1]], m3: [[2,.9,0],[3,.6,1]], m4: [[4,.3,0],[4,.301,1]],
  people: [[2,.12,0],[2,.36,1],[2,.92,1],[3,.12,0]], thread: [[1,0,1],[1,.8,1],[2,.12,0]], frame: [[2,1,0],[3,.05,1],[4,.3,1],[4,.301,0]], build: [[3,0,0],[3,.6,1.02]],
  eco: [[4,.3,0],[4,.301,1]], grow: [[4,.4,.12],[4,.88,.2],[5,.3,.3],[5,.7,1]], arc: [[5,.44,0],[5,.78,1]], dawn: [[4,.3,0],[4,.301,.5],[5,.1,.5],[5,.9,1],[7,.4,.8],[7,1,1]],
  halo: [[0,0,2.6],[1,.4,1.7],[2,.3,2.4],[3,.6,2.4],[4,.31,2],[6,0,2.2],[7,1,5]],
  shift: [[0,0,[0,.24]],[0,.8,[0,.2]],[1,.2,[.42,0]],[1,.86,[.42,0]],[2,.2,[0,-.26]],[2,.95,[0,-.26]],[3,.16,[-.44,-.05]],[3,.55,[-.44,-.05]],[3,.78,[0,0]],[4,.4,[0,0]],[5,0,[0,-.1]],[5,.34,[0,-.08]],[5,.62,[0,-.2]],[5,1,[0,-.12]],[6,.4,[.45,.1]],[6,.8,[.45,.1]],[7,.4,[0,.1]],[7,1,[0,.1]]],
  shiftM: [[0,0,[0,.22]],[1,.2,[0,.3]],[1,.86,[0,.3]],[2,.2,[0,-.3]],[2,.95,[0,-.3]],[3,.16,[0,.22]],[3,.55,[0,.22]],[3,.78,[0,0]],[4,.4,[0,0]],[5,0,[0,-.16]],[5,1,[0,-.1]],[6,.4,[0,.3]],[7,.4,[0,.24]],[7,1,[0,.36]]],
  run: [[5,.02,-15],[5,.4,11],[5,.55,19],[7,.45,17],[7,.92,4.6]], runM: [[5,.02,-10],[5,.4,8],[5,.55,14],[7,.45,12],[7,.92,1.3]],
  dim: [[0,0,1],[5,1,1],[6,.3,.6],[7,1,.8]]
};
const scenes = $$('.scene').map(el => ({el})); scenes.push({el: $('#share'), flow: 1}, {el: $('#partners'), flow: 1});
const beats = $$('.beat').map(el => { const [a, b] = el.dataset.b.split(' ').map(Number); return {el, a, b, i: scenes.findIndex(s => s.el.contains(el))}; });
let flow = 1e9, vh = 1, vw = 1, max = 1, tall = false;
function measure() {
  vh = $('.stage').clientHeight || innerHeight; if (still) vh = innerHeight; vw = root.clientWidth; tall = vw <= 760 || vw <= innerHeight;
  const y = scrollY; flow = $('#vision').getBoundingClientRect().top + y; max = Math.max(1, root.scrollHeight - innerHeight);
  scenes.forEach((s, i) => { const r = s.el.getBoundingClientRect(), t = r.top + y; s.y0 = s.flow ? t - vh : t; s.y1 = i === scenes.length - 1 ? max : t + r.height - vh; if (s.y1 <= s.y0) s.y1 = s.y0 + 1; });
  world?.resize(); wake();
}
const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
const track = (k, y) => {
  const at = f => scenes[f[0]].y0 + f[1] * (scenes[f[0]].y1 - scenes[f[0]].y0);
  if (y <= at(k[0])) return k[0][2];
  for (let i = 1; i < k.length; i++) { const b = at(k[i]); if (y < b) { const a = at(k[i - 1]); return lerp(k[i - 1][2], k[i][2], ease((y - a) / (b - a))); } }
  return k[k.length - 1][2];
};
const prog = (i, y) => (y - scenes[i].y0) / (scenes[i].y1 - scenes[i].y0);

// ---- star-shaped window ----------------------------------------------------------
const starClip = (cx, cy, r, rot) => 'polygon(' + Array.from({length: 16}, (_, k) => { const q = r * (k % 2 ? .7654 : 1), a = k * Math.PI / 8 + rot; return `${(cx + Math.cos(a) * q).toFixed(1)}px ${(cy + Math.sin(a) * q).toFixed(1)}px`; }).join() + ')';

const hasyl = $('#hasyl'), app = $('#app'), duo = $('#duo'), horse = $('.horse'), ray = $('.ray'), frames = $$('.frames img'), halves = $$('.half'), caps = $$('.half figcaption'), phone = $('.phone'), nodes = $$('.nodes span'), bar = $('#bar');
const show = (el, v) => { if (el._v !== v) { el._v = v; el.style.visibility = v ? 'visible' : 'hidden'; } };
let covered = false, docked = false;
// where the page scrolls as text, the menu gets a solid ground so nothing reads through it
const dock = () => { const v = still ? scrollY > 10 : cur > flow - 72 && scrollY < max - 2; if (v !== docked) root.classList.toggle('docked', docked = v); };
function worlds(q) {
  const diag = Math.hypot(vw, vh) * .72, cx = vw / 2, cy = vh / 2;
  const inH = q > 0 && q < .575, inD = q > .53 && q < .735, inA = q > .655 && q < .995;
  show(hasyl, inH); show(duo, inD); show(app, inA); covered = q > .135 && q < .495 || q > .735 && q < .925;
  // the point of light both worlds close into and open from
  const sun = !covered && world && q > .5 && q < .74 ? world.at(MEET) : {x: cx, y: cy};
  if (inH) {
    const o = clamp(q / .13), e = clamp((q - .5) / .07);
    hasyl.style.clipPath = e > 0 ? starClip(cx + (sun.x - cx) * ease(e), cy + (sun.y - cy) * ease(e), diag * 1.1 * Math.pow(1 - e, 2.2), .5 * e) : o < 1 ? starClip(cx, cy, 14 + diag * Math.pow(o, 2.4), .3 * (1 - o)) : 'none';
    hasyl.style.opacity = ramp(q, 0, .02) * (1 - ramp(e, .85, 1));
    horse.style.transform = `scale(${(1.5 - .44 * ramp(q, 0, .3) + .25 * ramp(q, .34, .56)).toFixed(4)})`;
    horse.style.opacity = 1 - .9 * ramp(q, .33, .38) + .9 * ramp(q, .47, .515);
    ray.style.transform = `translate3d(${((q - .2) * 90).toFixed(2)}%,0,0)`;
    // two memories drift through the dark hall
    frames.forEach((f, i) => { const t = clamp((q - .33 - i * .06) / .13), x = i ? 1 : -1;
      f.style.opacity = ramp(t, 0, .3) * (1 - ramp(t, .7, .95));
      f.style.transform = `translate3d(${(x * (-4 + t * 8)).toFixed(2)}vw,0,${(-260 + t * 380).toFixed(0)}px) rotateY(${(-x * (7 - t * 10)).toFixed(2)}deg)`; });
  }
  if (inD) {
    // creator and brand come out of the night toward the same light
    const m = ramp(q, .54, .625), z = clamp((q - .62) / .11);
    halves.forEach((h, i) => { const s = i ? 1 : -1; h.style.transform = `translate3d(${(s * ((1 - m) * 34 - z * 2)).toFixed(2)}vw,0,0) scale(${(.94 + m * .06 + z * .05).toFixed(4)})`; h.style.opacity = m; caps[i].style.opacity = ramp(q, .59, .63); });
  }
  if (inA) {
    const p = ramp(q, .665, .775), t = q - .8, w = clamp((q - .655) / .08);
    phone.style.visibility = ''; phone.style.opacity = ramp(q, .658, .69);
    phone.style.transform = `perspective(1400px) translate3d(0,${((1 - p) * (tall ? 30 : 60)).toFixed(2)}%,${(-600 * (1 - p)).toFixed(0)}px) rotateY(${(-34 * (1 - p) - 14 - t * 90).toFixed(2)}deg) rotateX(${(8 * (1 - p) + 3).toFixed(2)}deg)`;
    const c = clamp((q - .91) / .08);
    if (c > 0) { const n = world ? world.at([HUB.app[0], .1, HUB.app[2]]) : {x: cx, y: cy}; app.style.clipPath = starClip(cx + (n.x - cx) * ease(c), cy + (n.y - cy) * ease(c), diag * 1.1 * Math.pow(1 - c, 2.2), .5 * c); app.style.opacity = 1 - ramp(c, .85, 1); }
    else { app.style.clipPath = w < 1 ? starClip(sun.x, sun.y, 8 + diag * 1.45 * Math.pow(w, 2.2), .4 * (1 - w)) : 'none'; app.style.opacity = ramp(w, 0, .12); }
  }
}

// ---- frame -----------------------------------------------------------------------
let cur = scrollY, idea = 0, ideaTo = 0, burst = 0, raf = 0, last = 0, clock = 0, slow = 0, count = 0, before = 0, tune = true, lastKey = '';
const mouse = [0, 0], mc = [0, 0];
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mouse[0] = e.clientX / innerWidth - .5; mouse[1] = e.clientY / innerHeight - .5; }, {passive: true});

const world = (() => { try { return createWorld($('#film')); } catch (e) { console.warn(e); return null; } })();

// The horse follows the scroll at its own pace: it gallops to catch up, slows, then stands.
const steed = {x: null, yaw: 0, gait: 0, phase: 0, pos: [0, 0, 0], size: 1.5, a: 0};
function ride(y, dt) {
  const to = still && prog(5, y) > .5 && prog(7, y) < 0 ? (tall ? 2.2 : 6.5) : track(tall ? K.runM : K.run, y), h = steed, fin = ramp(prog(7, y), .3, .5);
  if (h.x === null || y < scenes[5].y0 - vh || still) { h.x = to; h.gait = 0; h.yaw = fin > .5 ? Math.PI : 0; }
  const want = (to - h.x) * 1.5, v = clamp(want, -10, 10); h.x += v * dt;
  const sp = Math.abs(v); h.gait += (ramp(sp, .15, 3.2) - h.gait) * (1 - Math.exp(-dt * 5)); h.phase += dt * (.5 + sp * .17) * ramp(sp, .05, .6);
  if (sp > .25) { const a = v > 0 ? 0 : Math.PI; h.yaw += (a - h.yaw) * (1 - Math.exp(-dt * 6)); }
  else if (fin > .9) h.yaw += (Math.PI - h.yaw) * (1 - Math.exp(-dt * 2.5)); // at the end it rests facing the light
  h.pos = [h.x, 0, fin > 0 ? (tall ? -5 : -1.5) : -.5]; h.size = tall ? 1.25 : 1.5; h.a = ramp(prog(5, y), 0, .03) * (1 - .5 * ramp(prog(6, y), .1, .5) * (1 - fin)) * (1 + 1.1 * fin);
}
function paint(y, t) {
  const g = n => track(K[n], y), uD = g('draw'), pos = [...g('pos')], tgt = [...g('tgt')];
  if (tall && y < scenes[4].y0) { const k = 1 + .12 * (1 - ramp(prog(3, y), .55, .8)); pos[0] *= k; pos[2] *= k; }
  if (tall) { const k = ramp(prog(2, y), .05, .35) * (1 - ramp(prog(3, y), 0, .25)); pos[0] *= 1 + .42 * k; pos[2] *= 1 + .42 * k; pos[1] += 2.3 * k; }
  const chase = ramp(prog(5, y), .0, .1) * (1 - ramp(prog(5, y), .32, .5)); // the camera runs beside the horse
  pos[0] += steed.x * .62 * chase; tgt[0] += steed.x * .85 * chase;
  pos[0] += mc[0] * .5; pos[1] = Math.max(.15, pos[1] - mc[1] * .25);
  let light = [...g('light')], I = g('I');
  // while drawing, the light is the head of the thread
  const on = ramp(uD, 0, .05) * (1 - ramp(prog(1, y), .74, .98));
  if (on > 0) light = lerp(light, world.thread(Math.min(1, uD * 1.0)), on);
  if (!still) light[1] += Math.sin(t * .8) * .03;
  const write = ramp(y, scenes[6].y0, scenes[6].y0 + vh * .7) * (1 - ramp(prog(7, y), .15, .6));
  I += (idea * 1.5 + burst * 1.4) * write; light[1] += (idea * .5 + burst * 1.2) * write;
  const build = g('build');
  if (y > scenes[3].y0 && prog(3, y) < 1) { const h = clamp(build) * world.H; if (build > 0) light[1] = Math.max(light[1], h + .15); }
  const off = [...g(tall ? 'shiftM' : 'shift')];
  if (!tall && vh < 480) off[1] += .2 * (1 - ramp(prog(0, y), .6, 1)) - .24 * ramp(prog(4, y), .92, 1) * (1 - ramp(prog(6, y), 0, .4)); // phones held sideways
  // on short screens the closing words sit higher, so the horse and the light move up to stay clear of them
  off[1] += ramp(prog(7, y), .3, .9) * (tall ? Math.max(0, 510 / vh - .51) * 2 : vh < 480 ? .46 : 0);
  const focus = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]);
  world.draw({t, pos, tgt, up: g('up'), light, I, m: [uD, g('m2'), g('m3'), g('m4')], people: g('people'), thread: g('thread'), horse: steed, frame: g('frame'), build, eco: g('eco'), grow: g('grow'), arc: g('arc'), dawn: g('dawn'), halo: g('halo') + idea * write * 1.6, focus, off, dim: g('dim')});
}
function labels(q) {
  [HUB.hasyl, HUB.app, HUB.you].forEach((h, i) => { const n = nodes[i], a = still ? 1 : ramp(q, .54 + i * .08, .62 + i * .08) * (1 - ramp(q, .97, 1.0)); n.style.opacity = a;
    if (a > 0 && world) { const p = world.at([h[0], i === 2 ? 1.6 : .3, h[2]]), w = n._w || (n._w = n.offsetWidth); n.style.transform = `translate(${clamp(p.x - w / 2, 8, vw - w - 8).toFixed(1)}px,${(p.y - 66).toFixed(1)}px)`; } });
}
function frame(now) {
  raf = 0;
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
  if (document.hidden) return;
  if (still) return paintStill();
  clock += dt;
  cur += (scrollY - cur) * (1 - Math.exp(-dt * 9)); if (Math.abs(scrollY - cur) < .3) cur = scrollY;
  idea += (ideaTo - idea) * (1 - Math.exp(-dt * 3)); burst *= Math.exp(-dt * .9);
  mc[0] += (mouse[0] - mc[0]) * dt * 2; mc[1] += (mouse[1] - mc[1]) * dt * 2;
  bar.style.transform = `scaleX(${clamp(cur / max)})`;
  dock();
  worlds(prog(4, cur));
  beats.forEach(b => { const q = prog(b.i, cur), o = ramp(q, b.a, b.a + .1) * (1 - ramp(q, b.b - .1, b.b)); if (o === b.o) return; b.o = o; const out = q > (b.a + b.b) / 2; b.el.style.opacity = o; b.el.style.transform = `translate3d(0,${((1 - o) * (out ? -36 : 36)).toFixed(1)}px,0) scale(${(out ? 1 + (1 - o) * .04 : .97 + o * .03).toFixed(4)})`; b.el.style.pointerEvents = o > .5 ? '' : 'none'; b.el.querySelectorAll('a').forEach(a => a.style.pointerEvents = o > .5 ? 'auto' : 'none'); });
  if (world && !covered) {
    // step the resolution down if the device cannot keep up
    // (but not when the browser itself caps the frame rate, as iPhone low-power mode does)
    if (tune) { slow += dt; if (++count === 60) { const avg = slow / 60; if (before && avg > before * .92) { world.raise(); tune = false; } else if (avg > .023) { before = avg; tune = world.lower(); } else before = 0; slow = count = 0; } }
    // draw after a resolution change: resizing wipes the canvas
    ride(cur, dt); paint(cur, clock); labels(prog(5, cur));
  }
  raf = requestAnimationFrame(frame);
}
// Still mode: one composed frame per scene, no continuous motion
const POSE = [0, .6, .5, .44, .6, .8, .5, .94];
function paintStill() {
  bar.style.transform = `scaleX(${clamp(scrollY / max)})`;
  dock();
  if (!world) return;
  let i = 0; scenes.forEach((s, k) => { if (s.el.getBoundingClientRect().top < innerHeight * .5) i = k; });
  const key = [i, vw, innerHeight, ideaTo.toFixed(2)].join(); if (key === lastKey) return; lastKey = key; idea = ideaTo; burst = 0; mc[0] = mc[1] = 0;
  const py = scenes[i].y0 + POSE[i] * (scenes[i].y1 - scenes[i].y0); ride(py, 0); paint(py, 3); labels(i === 5 ? .8 : 0);
}
const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
addEventListener('scroll', () => { if (still) wake(); }, {passive: true});
document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
let rw = 0; addEventListener('resize', () => { nodes.forEach(n => n._w = 0); if (innerWidth !== rw || !matchMedia('(pointer:coarse)').matches || still) { rw = innerWidth; measure(); } });
$('#film').addEventListener('webglcontextlost', e => { e.preventDefault(); }); $('#film').addEventListener('webglcontextrestored', () => location.reload());

// keyboard users who tab to a link inside a scene are taken to the moment it is visible
beats.forEach(b => b.el.addEventListener('focusin', e => { if (!still && (b.o ?? 1) < .5 && e.target.matches(':focus-visible')) { const s = scenes[b.i]; scrollTo(0, s.y0 + (b.a + b.b) / 2 * (s.y1 - s.y0)); } }));
$$('a[href^="#"]:not([href="#top"])').forEach(a => a.onclick = e => { const to = $(a.getAttribute('href')); e.preventDefault(); to.scrollIntoView(); if (Math.abs(cur - scrollY) > vh * 3) cur = scrollY - Math.sign(scrollY - cur) * vh; (to.id === 'share' ? $('#idea') : to).focus({preventScroll: true}); });
$$('a[href="#top"]').forEach(a => a.onclick = e => { e.preventDefault(); scrollTo(0, 0); cur = Math.min(cur, vh); });

// ---- messages: prepared here, sent by the visitor -----------------------------------
const el = (n, t, o = {}) => Object.assign(document.createElement(n), {textContent: t}, o);
function wire(form, field, err, needKey, text) {
  const out = form.querySelector('.out'), f = $(field), er = $(err);
  out.make = () => {
    const m = text(), copy = el('button', T.copy, {type: 'button'}), row = el('div', '');
    copy.onclick = async () => { try { await navigator.clipboard.writeText(m); copy.textContent = T.copied; } catch { const r = document.createRange(); r.selectNodeContents(out.querySelector('blockquote')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } };
    row.append(el('a', T.wa, {href: `https://wa.me/${PHONE}?text=${encodeURIComponent(m)}`, target: '_blank', rel: 'noopener'}), copy);
    out.replaceChildren(el('b', T.ready), el('blockquote', m), el('p', T.note), row);
  };
  form.addEventListener('submit', e => { e.preventDefault();
    if (!f.value.trim()) { er.textContent = T[needKey]; f.setAttribute('aria-invalid', 'true'); f.focus(); return; }
    out.make(); out.hidden = false; out.focus({preventScroll: true}); out.scrollIntoView({block: 'nearest', behavior: still ? 'auto' : 'smooth'}); burst = 1; measure(); });
  form.addEventListener('input', () => { er.textContent = ''; f.removeAttribute('aria-invalid'); if (!out.hidden) { out.hidden = true; measure(); } });
}
const line = (k, v) => v.trim() ? `\n\n${k}: ${v.trim()}` : '';
wire($('#ideaForm'), '#idea', '#ideaErr', 'need', () => `${T.mIdea}\n\n${$('#idea').value.trim()}${line(T.mName, $('#ideaName').value)}`);
wire($('#partForm'), '#msg', '#msgErr', 'needMsg', () => `${T.mPart}\n${T.mRole}: ${T[$('[name=who]:checked').value]}\n\n${$('#msg').value.trim()}${line(T.mName, $('#org').value)}`);
$('#idea').addEventListener('input', e => { ideaTo = 1 - Math.exp(-e.target.value.trim().length / 70); if (still) wake(); });

// ---- start -------------------------------------------------------------------------
rw = innerWidth; const saved = keep('manat-motion');
still = saved ? saved === 'off' : reduce.matches; root.classList.toggle('still', still);
setLang(keep('manat-lang') || 'tk'); measure(); cur = scrollY; wake();
document.fonts?.ready.then(() => { nodes.forEach(n => n._w = 0); measure(); });
addEventListener('load', measure);
window.__film = {scenes, measure};
}
