/* TandemTek opening graphic.
   One loop, about 51 seconds, four vantage points:
     the mark — thousands of dots placed at random depths so that, from exactly this
                angle and nowhere else, they line up into the TandemTek mark (anamorphic)
     above    — the camera swings away, the mark falls apart into a scattered cloud,
                and the dots settle into flat concentric rings
     side     — the rings loosen into a tangle; dots multiply at random along each
                thread until it is solid; the tangle combs into a striped globe
     quarter  — the globe loosens and re-forms as a knot: all the threads side by side
                as one flat ribbon
   then the knot turns to sand: the threads thin back out to dots, which fall like grains
   onto a flat floor; the floor tips up to face the mark's vantage point as the grains slide
   across it into the mark, arriving as the camera does. */
(function () {
  var box = document.getElementById('scene');
  if (!box) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ok = false;
  try { ok = !!window.THREE && !!document.createElement('canvas').getContext('webgl'); } catch (e) {}
  if (!ok) return;
  var T = THREE;
  var INK = new T.Color(0x231F20), BLUE = new T.Color(0x1B9BD1);
  var TCOL = [0x231F20, 0x878283, 0xA29D9E];
  var DPR = Math.min(devicePixelRatio || 1, 2);
  // three.js multiplies dot size by the screen's pixel ratio; divide it back out so a dot
  // is exactly one screen pixel, the same width as a thread, on every screen
  var DOT = 1 / DPR;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(DPR);
  box.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  var world = new T.Group(); scene.add(world);

  var seed = 11;
  function rnd(a, b) { a = a || 0; b = b === undefined ? 1 : b; seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); }
  function sm(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  function ease(t) { return t <= 0 ? 0 : t >= 1 ? 1 : (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function eo(t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3); }   // starts at full speed, eases to a stop
  var ZA = 1.0;
  function ramp(t, a, b) { return sm((t - a) / (b - a)); }
  // dots multiplying: each step doubles the count, nine doublings from a few to all
  function grow(x) { x = x <= 0 ? 0 : x >= 1 ? 1 : x; return (Math.pow(2, 9 * x) - 1) / 511; }

  var R = 1.7, NT = 15, NP = 240, MID = 7, D = 11.5, LOOP = 45.2, TAU = Math.PI * 2;
  var LOGO_SCALE = 0.6;   // the mark fills the middle 60% of the box, same as the still image

  // ---- vantage points [time, elevation, azimuth]; azimuth only ever increases, one turn per loop
  var STR = 1, AZH = Math.PI / 2, LOWEL = 0.072, ZD = 7.0, ZF = 40, ZY = 1.2, Z0 = 37.0, Z1 = 37.8, FA = 24;
  var VIEW = [
    [0, 0.28, 3.6], [3, 0.28, 3.6],          // the mark
    [6.5, 1.52, 6.6], [14, 1.52, 6.6],       // above (same heading as the side view, so tipping down doesn't spin)
    [19, 0.10, 6.9], [26.5, 0.10, 6.9],      // side
    [31.5, 0.62, 8.5], [37.0, 0.62, 8.5],      // three-quarters: the knot, then the sand falling
    [37.8, LOWEL, 3.6 + TAU - AZH],          // down on the ground at the "t", looking straight down the word
    [40.5, LOWEL, 3.6 + TAU - AZH],
    [44.0, 0.28, 3.6 + TAU]                  // and down to the mark's angle as the floor tips up to face it
  ];
  // the move down to the ground shares the zoom's timing (eo), so it swings and closes in at once
  function view(t) {
    for (var i = 0; i < VIEW.length - 1; i++) {
      var a = VIEW[i], b = VIEW[i + 1];
      if (t <= b[0]) { var u = (t - a[0]) / (b[0] - a[0] || 1), k = a[0] === Z0 ? eo(u) : ease(u); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
    }
    return [VIEW[0][1], VIEW[0][2]];
  }


  // ---- third form, chosen per page: data-third="cloth" | "knot" | "hourglass"
  var THIRD = box.getAttribute('data-third') || 'knot';
  // woven cloth: 8 threads run one way and 7 the other, each making two passes with a
  // small U-turn at the edge. Where two cross, one goes over and the other under, and
  // the whole square rolls in a gentle wave.
  function cloth(i, j) {
    var SP = 0.27, A = 0.011, warp = i < 8, n = warp ? 16 : 14, base = warp ? 2 * i : 2 * (i - 8);
    var h = (n - 1) * SP / 2, span = warp ? 13 * SP / 2 + 0.25 : 15 * SP / 2 + 0.25;
    var P1 = 110, TURN = 20, along, line, x, z, y;
    if (j < P1) { line = base; along = lerp(-span, span, j / (P1 - 1)); }
    else if (j < P1 + TURN) {
      var k = (j - P1 + 1) / (TURN + 1), ang = Math.PI * k, mid = -h + (base + 0.5) * SP;
      var a1 = span + Math.sin(ang) * SP / 2, c1 = mid - Math.cos(ang) * SP / 2;
      if (warp) { x = a1; z = c1; } else { z = a1; x = c1; }
      return [x, 0.3 * Math.sin(0.8 * x + 0.55 * z), z];
    } else { line = base + 1; along = lerp(span, -span, (j - P1 - TURN) / (240 - P1 - TURN - 1)); }
    var cross = -h + line * SP, sgn = line % 2 ? -1 : 1;
    if (warp) { x = along; z = cross; y = A * sgn * Math.cos(Math.PI * (x + 13 * SP / 2) / SP); }
    else { z = along; x = (line - 6.5) * SP; y = -A * sgn * Math.cos(Math.PI * (z + 15 * SP / 2) / SP); }
    return [x, y + 0.3 * Math.sin(0.8 * x + 0.55 * z), z];
  }
  // knot: all fifteen threads side by side as one flat ribbon, tied in a three-loop knot
  function knot(i, j) {
    var u = j / (NP - 1) * TAU, S = 0.58, e = 0.001;
    function c(u) { return [Math.sin(u) + 2 * Math.sin(2 * u), Math.cos(u) - 2 * Math.cos(2 * u), -Math.sin(3 * u)]; }
    var p = c(u), q = c(u + e), tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2];
    var bx = ty * p[2] - tz * p[1], by = tz * p[0] - tx * p[2], bz = tx * p[1] - ty * p[0], bl = Math.hypot(bx, by, bz) || 1;
    var w = (i - MID) * 0.052;
    // stood on end so its three loops face the three-quarter view
    return [p[0] * S + bx / bl * w, p[2] * S + bz / bl * w, p[1] * S + by / bl * w];
  }

  // ---- ordered forms
  function orderFor(p, i, j) {
    var u = j / (NP - 1);
    if (p === 0) {                       // flat concentric rings
      var rr = lerp(0.3, 2.3, i / (NT - 1)), a = u * TAU + i * 0.7;
      return [Math.cos(a) * rr, 0, Math.sin(a) * rr];
    }
    if (p === 1) {                       // lines of latitude: a striped globe
      var lat = lerp(-1.22, 1.22, i / (NT - 1)), a1 = u * TAU, r = Math.cos(lat) * R;
      return [Math.cos(a1) * r, Math.sin(lat) * R, Math.sin(a1) * r];
    }
    if (THIRD === 'cloth') return cloth(i, j);
    if (THIRD === 'knot') return knot(i, j);
    // string art: each thread zig-zags four straight chords between a top and a bottom
    // circle of nails, a quarter turn per chord, and ends where it started. Thirty nails
    // a circle, every chord different; together they make an hourglass of straight lines.
    var HH = 1.55, RR = 1.85, Q = TAU / 4, seg = Math.min(3, Math.floor(u * 4)), f = u * 4 - seg;
    var phi = i * TAU / 30, a0 = phi + seg * Q, a2 = a0 + Q, y0 = seg % 2 === 0 ? -HH : HH;
    return [lerp(Math.cos(a0) * RR, Math.cos(a2) * RR, f), lerp(y0, -y0, f), lerp(Math.sin(a0) * RR, Math.sin(a2) * RR, f)];
  }
  function tangle() {
    var f = [], ph = [];
    for (var k = 0; k < 6; k++) { f.push(k < 3 ? rnd(1, 3) : rnd(2, 5)); ph.push(rnd(0, 6.28)); }
    return function (j) {
      var a = j / (NP - 1) * TAU;
      return [1.3 * Math.sin(f[0] * a + ph[0]) + 0.45 * Math.sin(f[3] * a + ph[3]),
              1.2 * Math.sin(f[1] * a + ph[1]) + 0.4 * Math.sin(f[4] * a + ph[4]),
              1.3 * Math.sin(f[2] * a + ph[2]) + 0.45 * Math.sin(f[5] * a + ph[5])];
    };
  }
  // which form the threads are in, and how far along: [order, tangle, K], K=1 ordered, 0 tangled
  function form(t) {
    if (t < 14) return [0, 0, 1];
    if (t < 18) return [0, 0, 1 - ramp(t, 14, 18)];
    if (t < 20.5) return [1, 0, 0];
    if (t < 25) return [1, 0, ramp(t, 20.5, 25)];
    if (t < 26.5) return [1, 0, 1];      // the globe only holds briefly
    if (t < 30) return [1, 1, 1 - ramp(t, 26.5, 30)];
    if (t < 34.5) return [2, 1, ramp(t, 30, 34.5)];
    return [2, 1, 1];                    // the knot holds until it crumbles into dots
  }
  // how much of each thread is filled in: 0 = only the base dots, 1 = solid thread
  function fill(t) {
    if (t < 17) return 0;
    if (t < 20.5) return grow((t - 17) / 3.5);
    return 1;                            // from 38s every dot of the knot falls as sand
  }
  // how far the base dots have left the mark for the threads: 0 = making the mark
  function gather(t) {
    if (t < 6) return 0;
    if (t < 10.5) return (t - 6) / 4.5;
    return 1;                            // from 38s the dots fall as sand instead
  }

  // how far the dots have drifted off their lines of sight: none while the mark is showing
  function wander(t) {
    return ramp(t, 3, 5.5);
  }

  // ---- threads
  var threads = [];
  for (var i = 0; i < NT; i++) {
    var col = i === MID ? 0x1B9BD1 : TCOL[i % 3];
    var order = [0, 1, 2].map(function (p) { var a = new Float32Array(NP * 3); for (var j = 0; j < NP; j++) a.set(orderFor(p, i, j), j * 3); return a; });
    var chaos = [0, 1, 2].map(function () { var f = tangle(), a = new Float32Array(NP * 3); for (var j = 0; j < NP; j++) a.set(f(j), j * 3); return a; });
    // the first scribble is the rings themselves, bent and lifted by slow waves, so the
    // circles warp into it instead of every point heading off somewhere unrelated
    chaos[0] = (function (ring) {
      var fq = [], ph = [], am = [0.85, 1.05, 0.85];
      for (var k = 0; k < 6; k++) { fq.push(1 + Math.floor(rnd(0, k < 3 ? 3 : 4))); ph.push(rnd(0, TAU)); }
      var a = new Float32Array(NP * 3);
      for (var j = 0; j < NP; j++) {
        var u = j / (NP - 1) * TAU;
        for (var ax = 0; ax < 3; ax++)
          a[j * 3 + ax] = ring[j * 3 + ax] * 0.66 + am[ax] * (0.75 * Math.sin(fq[ax] * u + ph[ax]) + 0.4 * Math.sin(fq[ax + 3] * u + ph[ax + 3]));
      }
      return a;
    })(order[0]);
    var pos = new Float32Array(NP * 3);
    var lgeo = new T.BufferGeometry(); lgeo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var line = new T.Line(lgeo, new T.LineBasicMaterial({ color: col, transparent: true, depthWrite: false, depthTest: false })); line.frustumCulled = false; world.add(line);
    // the fill: dots spread evenly along the thread, but switched on in random order
    var K = 3000, s = new Float32Array(K), ord = [];
    for (var k = 0; k < K; k++) ord.push(k);
    for (k = K - 1; k > 0; k--) { var r = Math.floor(rnd() * (k + 1)), tmp = ord[k]; ord[k] = ord[r]; ord[r] = tmp; }
    for (k = 0; k < K; k++) s[k] = (ord[k] + rnd(0.15, 0.85)) / K;
    var ppos = new Float32Array(K * 3);
    var pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.BufferAttribute(ppos, 3));
    var pool = new T.Points(pgeo, new T.PointsMaterial({ color: col, size: DOT, sizeAttenuation: false, transparent: true, depthWrite: false, depthTest: false })); pool.frustumCulled = false; world.add(pool);
    threads.push({ order: order, chaos: chaos, pos: pos, off: new Float32Array(NP * 3), tmp: new Float32Array(NP * 3), len: new Float32Array(NP),
      lgeo: lgeo, line: line, K: K, s: s, ppos: ppos, pgeo: pgeo, pool: pool, col: new T.Color(col),
      n: Math.round((40 + 340 * (i / (NT - 1))) * 3), delay: Math.abs(i - MID) / MID * 0.3,
      ripple: (1 - i / (NT - 1)) * 0.3 });   // rings loosen from the centre outward
  }

  // ---- base dots: they make the mark, then the rings, then ride the threads
  var NB = 2135, RING = 0.9964, NC = 1800;
  var raw = atob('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'), logo = [];
  for (var q = 0; q < raw.length; q += 4) {
    var x = (raw.charCodeAt(q) | raw.charCodeAt(q + 1) << 8) / 65535 * 2 - 1;
    var y = (raw.charCodeAt(q + 2) | raw.charCodeAt(q + 3) << 8) / 65535 * 2 - 1;
    logo.push([x, y, q / 4 < NB ? 1 : 0, 0]);
  }
  for (q = 0; q < NC; q++) { var a = q / NC * TAU; logo.push([Math.cos(a) * RING, Math.sin(a) * RING, 0, 1]); }
  for (q = logo.length - 1; q > 0; q--) { var r2 = Math.floor(rnd() * (q + 1)), t2 = logo[q]; logo[q] = logo[r2]; logo[r2] = t2; }

  // place each dot on its line of sight from the mark's vantage point, at a random depth
  var cam0 = new T.PerspectiveCamera(30, 1, 0.1, 100);
  function aim(cam, el, az, dd, ty) { dd = dd || D; ty = ty || 0; cam.position.set(Math.cos(el) * Math.sin(az) * dd, ty + Math.sin(el) * dd, Math.cos(el) * Math.cos(az) * dd); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(); }
  aim(cam0, VIEW[0][1], VIEW[0][2]); cam0.updateProjectionMatrix();
  var ND = 0; threads.forEach(function (th) { ND += th.n; });
  // the floor the sand lands on, and the flat face of the mark it tips up into
  var SAND0 = 37.0, FLOOR = -1.75, GRAV = 26.0, HOVER = 0.8, FLIP0 = 40.5, FLIP1 = 44.0;
  var HW = D * Math.tan(15 * Math.PI / 180);              // half the view's height at the centre
  var cR = new T.Vector3().setFromMatrixColumn(cam0.matrixWorld, 0);
  var cU = new T.Vector3().setFromMatrixColumn(cam0.matrixWorld, 1);
  var cB = new T.Vector3().setFromMatrixColumn(cam0.matrixWorld, 2);
  var fX = new T.Vector3(cR.x, 0, cR.z).normalize(), fY = new T.Vector3(-cB.x, 0, -cB.z).normalize();
  var qFloor = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(fX, fY, new T.Vector3().crossVectors(fX, fY)));
  var qFace = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(cR, cU, new T.Vector3().crossVectors(cR, cU)));
  var qNow = new T.Quaternion(), pX = new T.Vector3(), pY = new T.Vector3();
  var anam = new Float32Array(ND * 3), drift = new Float32Array(ND * 3), dcol = new Float32Array(ND * 3), lcol = new Float32Array(ND * 3), tcol = new Float32Array(ND * 3);
  var dth = new Uint8Array(ND), darc = new Float32Array(ND), dlag = new Float32Array(ND), ab = new Float32Array(ND * 2), dcirc = new Uint8Array(ND), doff = new Float32Array(ND * 3);
  var v = new T.Vector3(), d = 0;
  threads.forEach(function (th, ti) {
    for (var m = 0; m < th.n; m++, d++) {
      var L = logo[d % logo.length];
      v.set(L[0] * LOGO_SCALE, L[1] * LOGO_SCALE, 0.5).unproject(cam0).sub(cam0.position).normalize();
      // anywhere along the stretch of that sight line that passes through a ball round the
      // middle, so from any other angle the dots fill a round, random cloud rather than a slab
      var cp = cam0.position, bq = cp.x * v.x + cp.y * v.y + cp.z * v.z, disc = Math.sqrt(Math.max(0, bq * bq - (cp.lengthSq() - 2.45 * 2.45)));
      var depth = lerp(-bq - disc, -bq + disc, rnd());
      anam[d * 3] = cp.x + v.x * depth; anam[d * 3 + 1] = cp.y + v.y * depth; anam[d * 3 + 2] = cp.z + v.z * depth;
      // and a drift of its own, which only starts once the view has left the mark's angle
      var u1 = rnd(-1, 1), th1 = rnd(0, TAU), rr1 = Math.sqrt(1 - u1 * u1), mag = rnd(0.25, 1.05);
      drift[d * 3] = rr1 * Math.cos(th1) * mag; drift[d * 3 + 1] = u1 * mag; drift[d * 3 + 2] = rr1 * Math.sin(th1) * mag;
      var c = L[2] ? BLUE : INK;
      lcol[d * 3] = c.r; lcol[d * 3 + 1] = c.g; lcol[d * 3 + 2] = c.b;
      tcol[d * 3] = th.col.r; tcol[d * 3 + 1] = th.col.g; tcol[d * 3 + 2] = th.col.b;
      dth[d] = ti; darc[d] = (m + 0.5) / th.n; dlag[d] = rnd(0, 0.45);
      ab[d * 2] = L[0] * LOGO_SCALE * HW; ab[d * 2 + 1] = L[1] * LOGO_SCALE * HW; dcirc[d] = L[3];
    }
  });
  var dpos = new Float32Array(ND * 3);
  var dgeo = new T.BufferGeometry();
  dgeo.setAttribute('position', new T.BufferAttribute(dpos, 3));
  dgeo.setAttribute('color', new T.BufferAttribute(dcol, 3));
  var dots = new T.Points(dgeo, new T.PointsMaterial({ size: DOT, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, depthTest: false }));
  dots.frustumCulled = false; world.add(dots);

  // ---- sand: every dot the knot is drawn with (its base dots and every fill dot) becomes a
  // grain, so nothing vanishes. Each grain is bound for one dot of the mark: word grains land
  // roughly where their letter is, circle grains land in a loose halo round the word. When
  // the floor tips up the word tightens and the halo pulls into the circle; by the end every
  // grain sits exactly on a base dot, so handing back to the base dots at the loop is invisible.
  var KP = threads[0].K, NG = ND + NT * KP, RC = RING * LOGO_SCALE * HW;
  var asg = new Uint32Array(NG), asgLoop = -1, gth = new Uint8Array(NG), gs = new Float32Array(NG), gt = new Uint16Array(NG), grel = new Float32Array(NG), gflag = new Float32Array(NG), gland = new Float32Array(NG * 2);
  // only the word "tandemtek" lands; INDUSTRIES (below it in the mark) and the circle
  // are made of grains that land inside the word and pull out of it as the floor tips up
  var WCUT = -0.11 * LOGO_SCALE * HW, word = [];
  for (var w = 0; w < ND; w++) if (!dcirc[w] && ab[w * 2 + 1] > WCUT) word.push(w);
  // the word lands loose: most grains near their letter, a good share blown well wide
  // (a little less spread up-and-down, since the floor is seen at a slant)
  // the word lands at twice the mark's size (centred on the word, not the mark), so its letters are big and thick
  var WBIG = 2, WMID = 0;   // STR: stretched front-to-back, like a word painted on a road, so it reads from the low camera
  for (w = 0; w < word.length; w++) WMID += ab[word[w] * 2 + 1] / word.length;
  function jit(k) { return (rnd() + rnd() + rnd() - 1.5) * (rnd() < 0.4 ? 0.5 : 0.22) * k; }   // the wide share pulled in, so the camera can come close
  for (var g = 0; g < NG; g++) {
    if (g < ND) { gth[g] = dth[g]; gs[g] = darc[g]; gt[g] = g; }
    else { var pi2 = g - ND, pt = Math.floor(pi2 / KP); gth[g] = pt; gs[g] = threads[pt].s[pi2 % KP]; gt[g] = Math.floor(rnd() * ND); }
    grel[g] = SAND0 + rnd(0, 0.05);   // the bottom drops out: every grain lets go at once
    gflag[g] = rnd(0, 0.8);
    if (g >= ND) {
      // the extra grains (the ones that made the knot look solid) land exactly on top of one
      // of the main grains and follow it from then on: sand piling up, so the ground shows
      // separate dots rather than a solid mass, and nothing vanishes
      var tw = gt[g]; gland[g * 2] = gland[tw * 2]; gland[g * 2 + 1] = gland[tw * 2 + 1]; gflag[g] = gflag[tw];
      continue;
    }
    var tg = gt[g], lw = (!dcirc[tg] && ab[tg * 2 + 1] > WCUT) ? tg : word[Math.floor(rnd() * word.length)];
    gland[g * 2] = WBIG * ab[lw * 2] + jit(1) - ab[tg * 2]; gland[g * 2 + 1] = STR * (WBIG * (ab[lw * 2 + 1] - WMID) + jit(0.7)) - ab[tg * 2 + 1];
  }
  // how each landing spot is reached: the grain hits the ground a little short of it, bounces
  // (each bounce lower) and rolls the rest of the way, slowing to a stop. Pool grains share
  // their slot's roll, so they still pile up on the same spot. A hash, not rnd(), so the rest
  // of the scene's random draws are unchanged.
  function hsh(n) { var q = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return q - Math.floor(q); }
  var groll = new Float32Array(NG * 2), gtr = new Float32Array(NG), gres = new Float32Array(NG);
  for (g = 0; g < NG; g++) {
    if (g >= ND) { var tw2 = gt[g]; groll[g * 2] = groll[tw2 * 2]; groll[g * 2 + 1] = groll[tw2 * 2 + 1]; gtr[g] = gtr[tw2]; gres[g] = gres[tw2]; continue; }
    var ra = hsh(g * 3 + 1) * TAU, rd = 0.12 + 0.6 * Math.pow(hsh(g * 3 + 2), 1.6);
    groll[g * 2] = Math.cos(ra) * rd; groll[g * 2 + 1] = Math.sin(ra) * rd;
    gtr[g] = 0.55 + 0.75 * hsh(g * 3 + 3); gres[g] = 0.38 + 0.2 * hsh(g * 7 + 5);
  }
  var gpos = new Float32Array(NG * 3), gcol = new Float32Array(NG * 3);
  var ggeo = new T.BufferGeometry();
  ggeo.setAttribute('position', new T.BufferAttribute(gpos, 3));
  ggeo.setAttribute('color', new T.BufferAttribute(gcol, 3));
  var grains = new T.Points(ggeo, new T.PointsMaterial({ size: DOT, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, depthTest: false }));
  grains.frustumCulled = false; grains.visible = false; world.add(grains);

  // ---- pointer: a light push that bends things and lets them spring back
  var tx = 0, ty = 0, cx = 0, cy = 0;
  var touch = { x: 0, y: 0, on: false, fade: 0 }, camR = new T.Vector3(), camU = new T.Vector3();
  function at(e) { var b = box.getBoundingClientRect(); touch.x = e.clientX - b.left; touch.y = e.clientY - b.top; return b; }
  box.addEventListener('pointermove', function (e) { var b = at(e); touch.on = true; tx = (touch.x / b.width - 0.5) * 0.35; ty = (touch.y / b.height - 0.5) * 0.25; });
  box.addEventListener('pointerdown', function (e) { at(e); touch.on = true; });
  function lift() { if (touch.on) touch.fade = 1; touch.on = false; tx = ty = 0; }
  box.addEventListener('pointerleave', lift);
  box.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') lift(); });
  box.addEventListener('pointercancel', lift);

  var STILL = 26, tmp3 = new Float32Array(3);
  function size() { var w = box.clientWidth; renderer.setSize(w, w, false); camera.aspect = 1; camera.updateProjectionMatrix(); }
  var ro = new ResizeObserver(function () { size(); if (still) draw(STILL); }); ro.observe(box);
  size();
  var visible = true;
  var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }); io.observe(box);

  function push(x, y, z, W, reach, power, out, o) {
    v.set(x, y, z).applyMatrix4(world.matrixWorld).project(camera);
    var sx = (v.x + 1) / 2 * W - touch.x, sy = (1 - v.y) / 2 * W - touch.y, dd = Math.hypot(sx, sy);
    if (dd < reach && dd > 0.001) {
      var qq = dd / reach, f = Math.exp(-qq * qq * 4) * 0.0675 * power, nx = sx / dd, ny = -sy / dd;
      out[o] += (camR.x * nx + camU.x * ny) * f; out[o + 1] += (camR.y * nx + camU.y * ny) * f; out[o + 2] += (camR.z * nx + camU.z * ny) * f;
    }
  }
  // the point a fraction s of the way along a thread. Pinned to the thread's own points,
  // not to distance along it: as a ring stretches into a scribble the distances change
  // unevenly, and dots placed by distance slide back and forth along the thread.
  function along(th, s, out, o) {
    var f = s * (NP - 1), lo = Math.min(NP - 2, Math.floor(f)), u = f - lo, a = lo * 3, b = a + 3, p = th.pos;
    out[o] = lerp(p[a], p[b], u); out[o + 1] = lerp(p[a + 1], p[b + 1], u); out[o + 2] = lerp(p[a + 2], p[b + 2], u);
  }

  // the knot as sand: grains fall from it onto a floor in the rough shape of the word, then
  // the floor tips up to face the mark's vantage point while the word tightens and the
  // circle gathers. Worked out in the room's fixed frame (the floor doesn't turn with the
  // knot), then turned into the knot's slowly rotating frame to draw.
  // each loop, as the knot lets go, pair every grain with a spot in the word so that the
  // grain on the left gets a spot on the left, the near one a near spot, and so on: then no
  // grain has to cross the others, and it only eases a short way out before dropping
  var pk = new Float64Array(NG), aIdx = new Uint32Array(NG), bIdx = new Uint32Array(NG), ka = new Float32Array(NG), kb = new Float32Array(NG), sa = new Float32Array(NG), sb = new Float32Array(NG);
  // the work is split into small steps, one per frame, done while the thread is still fading
  // and before any grain moves, so no single frame has to carry it all
  var C = 90, per = Math.ceil(NG / C), step = 0, STEPS = 6 + 6;
  function sortBy(key, idx, from, to) {
    // sort by packing each key and its grain number into one number: the browser's built-in
    // number sort is many times faster than sorting with a compare function
    var n = to - from;
    for (var i = 0; i < n; i++) { var g = idx[from + i]; pk[i] = Math.round((key[g] + 50) * 2000) * 65536 + g; }
    var v = pk.subarray(0, n).sort();
    for (i = 0; i < n; i++) idx[from + i] = v[i] % 65536;
  }
  function assignStep(t, rot) {
    if (step < 4) {
      var g0 = Math.floor(NG * step / 4), g1 = Math.floor(NG * (step + 1) / 4);
      for (var g = g0; g < g1; g++) {
        along(threads[gth[g]], gs[g], tmp3, 0);
        var r1 = rot + 0.04 * (grel[g] - t), c1 = Math.cos(r1), s1 = Math.sin(r1);
        var x = tmp3[0] * c1 + tmp3[2] * s1, z = -tmp3[0] * s1 + tmp3[2] * c1;
        ka[g] = x * fX.x + z * fX.z; kb[g] = x * fY.x + z * fY.z;
        var t2 = gt[g] * 2; sa[g] = ab[t2] + gland[g * 2]; sb[g] = ab[t2 + 1] + gland[g * 2 + 1];
        aIdx[g] = g; bIdx[g] = g;
      }
    } else if (step === 4) sortBy(ka, aIdx, 0, NG);
    else if (step === 5) sortBy(sa, bIdx, 0, NG);
    else {
      var c = step - 6, cs = Math.ceil(C / 6);
      for (var ci = c * cs; ci < Math.min(C, (c + 1) * cs); ci++) {
        var c0 = ci * per, e = Math.min(NG, c0 + per);
        if (c0 >= e) continue;
        sortBy(kb, aIdx, c0, e); sortBy(sb, bIdx, c0, e);
        for (var i = c0; i < e; i++) asg[aIdx[i]] = bIdx[i];
      }
    }
    step++;
  }
  function sand(t, rot) {
    var f = ease((t - FLIP0) / (FLIP1 - FLIP0));
    qNow.copy(qFloor).slerp(qFace, f);
    pX.set(1, 0, 0).applyQuaternion(qNow); pY.set(0, 1, 0).applyQuaternion(qNow);
    var oy = lerp(FLOOR, 0, f), cr = Math.cos(rot), sr = Math.sin(rot), flip = t > FLIP0;
    // grains are lighter while loose on the floor, so the piled-up word reads as sand, not ink;
    // they are back to full strength by the time they sit exactly on the mark
    grains.material.opacity = 1;   // full strength: a faded dot reads as grey
    for (var g = 0; g < NG; g++) {
      var sl = asg[g], o = g * 3, o2 = sl * 2, tg = gt[sl], t2 = tg * 2, tau = t - grel[g], x, y, z, m = 0;
      if (flip) {
        m = ease((t - FLIP0 - gflag[sl]) / (FLIP1 - FLIP0 - 0.8));
        var a = ab[t2] + gland[o2] * (1 - m), b = ab[t2 + 1] + gland[o2 + 1] * (1 - m);
        x = pX.x * a + pY.x * b; y = oy + pX.y * a + pY.y * b; z = pX.z * a + pY.z * b;
      } else {
        var la = ab[t2] + gland[o2], lb = ab[t2 + 1] + gland[o2 + 1];
        var fx = fX.x * la + fY.x * lb, fz = fX.z * la + fY.z * lb;
        if (tau > 2.6) { x = fx; y = FLOOR; z = fz; }
        else {
          along(threads[gth[g]], gs[g], tmp3, 0);
          var y0 = tmp3[1];
          // where it was on the knot when it let go, in the room's frame
          var r0 = rot - 0.04 * Math.max(0, tau), c0 = Math.cos(r0), s0 = Math.sin(r0);
          var x0 = tmp3[0] * c0 + tmp3[2] * s0, z0 = -tmp3[0] * s0 + tmp3[2] * c0;
          if (tau <= 0) { x = x0; y = y0; z = z0; }
          else {
            // it falls, gathering speed, in a straight line to a point a little short of its spot,
            // then bounces (each bounce lower) and rolls the rest of the way, slowing to a stop
            var rx = groll[o2], rz = groll[o2 + 1], ix = fx - rx, iz = fz - rz;
            var tl = Math.sqrt(2 * Math.max(0, y0 - FLOOR) / GRAV);
            if (tau < tl) {
              y = y0 - 0.5 * GRAV * tau * tau;
              var k = (y0 - y) / Math.max(0.001, y0 - FLOOR);
              x = lerp(x0, ix, k); z = lerp(z0, iz, k);
            } else {
              var u = tau - tl, tr = gtr[sl], q = Math.min(1, u / tr), rr = 1 - (1 - q) * (1 - q);
              x = ix + rx * rr; z = iz + rz * rr; y = FLOOR;
              // bounces: each leaves at e times the speed it arrived with
              var vb = GRAV * tl * gres[sl], ub = u;
              for (var nb = 0; nb < 3 && vb > 0.05; nb++) {
                var db = 2 * vb / GRAV;
                if (ub < db) { y = FLOOR + vb * ub - 0.5 * GRAV * ub * ub; break; }
                ub -= db; vb *= gres[sl];
              }
            }
          }
        }
      }
      gpos[o] = x * cr - z * sr; gpos[o + 1] = y; gpos[o + 2] = x * sr + z * cr;
      var tc = threads[gth[g]].col, l3 = tg * 3;
      // grey while on the knot; as it falls it takes its colour in the mark (ink, or blue for
      // "tek"), so nothing on the ground is grey
      var cw = flip || tau > 0.45 ? 1 : tau <= 0 ? 0 : sm(tau / 0.45);
      gcol[o] = lerp(tc.r, lcol[l3], cw); gcol[o + 1] = lerp(tc.g, lcol[l3 + 1], cw); gcol[o + 2] = lerp(tc.b, lcol[l3 + 2], cw);
    }
    ggeo.attributes.position.needsUpdate = true; ggeo.attributes.color.needsUpdate = true;
  }

  function draw(T0) {
    var t = ((T0 % LOOP) + LOOP) % LOOP;
    var fm = form(t), F = fill(t), G = gather(t), vw = view(t);
    var rot = T0 * 0.04; world.rotation.y = rot;
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    var el = Math.max(0.05, Math.min(1.53, vw[0] + cy)), az = vw[1] + cx;
    // while the big word lies on the floor the camera moves in close with a wide lens, so the
    // near letters loom and the far ones shrink away; it eases back out as the mark forms
    // no pull-back: the moment the bottom drops out the camera swings and drops, in one move,
    // down to the ground and in close and low with a wide lens, so the near letters loom and
    // the far ones shrink away; it all eases back as the floor tips up into the mark
    var back = ramp(t, 40.8, 43.4), zA = eo((t - Z0) / (Z1 - Z0)) - back, zB = zA;
    aim(camera, el, az, D - ZD * zB, -ZY * zA + (ZY + FLOOR) * zB); world.updateMatrixWorld();
    var fv = 30 + FA * zA + (ZF - FA) * zB;
    if (Math.abs(camera.fov - fv) > 1e-6) { camera.fov = fv; camera.updateProjectionMatrix(); }
    var W = box.clientWidth, touching = touch.on || touch.fade > 0.01;
    if (touching) {
      camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
      var cs = Math.cos(-rot), sn = Math.sin(-rot);
      camR.set(camR.x * cs + camR.z * sn, camR.y, -camR.x * sn + camR.z * cs);
      camU.set(camU.x * cs + camU.z * sn, camU.y, -camU.x * sn + camU.z * cs);
    }
    var reach = Math.max(70, W * 0.16), power = touch.on ? 1 : touch.fade;
    touch.fade *= 0.9;
    var sandOn = t >= SAND0 - 1.6;
    var solid = F >= 0.999, filling = F > 0 && !solid && !sandOn;
    // handover: the line fades in underneath once the dots are dense, and the dots fade
    // out only at the very end, so there is never a frame where one swaps for the other
    var xF = Math.log(F * 511 + 1) / Math.LN2 / 9;   // back to time: 0 at the first dot, 1 when full
    var lineA = sm((xF - 0.68) / 0.32), dotA = 1 - sm((xF - 0.9) / 0.1);
    if (sandOn) lineA = 1 - sm((t - (SAND0 - 1.6)) / 0.7);   // the grains sit on the thread, the thread fades off them
    var showLine = lineA > 0.001;
    dots.material.opacity = dotA;

    for (var ti = 0; ti < NT; ti++) {
      var th = threads[ti], kk = sm((fm[2] - (fm[0] === 0 ? th.ripple : th.delay)) / 0.7), O = th.order[fm[0]], Ch = th.chaos[fm[1]], p = th.pos, off = th.off, wob = 1 - fm[2];
      for (var j = 0; j < p.length; j += 3) {
        var w = Math.sin(T0 * 0.5 + j * 0.0133) * 0.08 * wob;
        var bx = lerp(Ch[j] + w, O[j], kk), by = lerp(Ch[j + 1] - w, O[j + 1], kk), bz = lerp(Ch[j + 2] + w, O[j + 2], kk);
        if (touching && G > 0.5) push(bx + off[j], by + off[j + 1], bz + off[j + 2], W, reach, power, off, j);
        p[j] = bx; p[j + 1] = by; p[j + 2] = bz;
      }
      // smooth the push along the thread so it bends rather than kinks, then let it spring back
      var tm = th.tmp, last = p.length - 3;
      for (j = 0; j < p.length; j++) { var a = j < 3 ? j : j - 3, b = j >= last ? j : j + 3; tm[j] = (off[a] + 2 * off[j] + off[b]) * 0.25; }
      for (j = 0; j < p.length; j++) { off[j] = tm[j] * 0.96; p[j] += off[j]; }
      var L = 0; th.len[0] = 0;
      for (j = 1; j < NP; j++) { var a3 = j * 3, b3 = a3 - 3; L += Math.hypot(p[a3] - p[b3], p[a3 + 1] - p[b3 + 1], p[a3 + 2] - p[b3 + 2]); th.len[j] = L; }
      th.line.visible = showLine; th.line.material.opacity = lineA;
      if (showLine) th.lgeo.attributes.position.needsUpdate = true;
      th.pool.visible = filling; th.pool.material.opacity = dotA;
      if (filling) {
        var cnt = Math.round(F * th.K);
        for (var k = 0; k < cnt; k++) along(th, th.s[k], th.ppos, k * 3);
        th.pgeo.setDrawRange(0, cnt); th.pgeo.attributes.position.needsUpdate = true;
      }
    }

    grains.visible = sandOn;
    if (sandOn) {
      var lp = Math.floor(T0 / LOOP);
      if (lp !== asgLoop) { asgLoop = lp; step = 0; }
      if (step < STEPS) { assignStep(t, rot); while (step < STEPS && t >= SAND0 - HOVER - 0.05) assignStep(t, rot); }
      sand(t, rot);
    }
    dots.visible = !solid && !sandOn;
    if (dots.visible) {
      var cr = Math.cos(rot), sr = Math.sin(rot), Wd = wander(t);
      {
      // at the start of the loop the dots arrive as a flat face; while the view holds still
      // each one slides along its own line of sight to its scattered depth, which looks
      // identical from here and is what makes the mark fall apart when the view swings
      var unflat = sm((t - 0.3) / 2.4);
      for (var dd = 0; dd < ND; dd++) {
        var o = dd * 3, o2 = dd * 2, g = sm((G - dlag[dd]) / 0.55);
        var fx = cR.x * ab[o2] + cU.x * ab[o2 + 1], fy = cR.y * ab[o2] + cU.y * ab[o2 + 1], fz = cR.z * ab[o2] + cU.z * ab[o2 + 1];
        var ax = lerp(fx, anam[o], unflat) + drift[o] * Wd, ay = lerp(fy, anam[o + 1], unflat) + drift[o + 1] * Wd, az2 = lerp(fz, anam[o + 2], unflat) + drift[o + 2] * Wd;
        var lx = ax * cr - az2 * sr, lz = ax * sr + az2 * cr;   // the mark is fixed to the camera, not to the turning world
        along(threads[dth[dd]], darc[dd], tmp3, 0);
        var x = lerp(lx, tmp3[0], g), y = lerp(ay, tmp3[1], g), z = lerp(lz, tmp3[2], g);
        if (touching && g < 0.99) push(x + doff[o], y + doff[o + 1], z + doff[o + 2], W, reach, power * 1.4, doff, o);
        doff[o] *= 0.94; doff[o + 1] *= 0.94; doff[o + 2] *= 0.94;
        var loose = 1 - g;
        dpos[o] = x + doff[o] * loose; dpos[o + 1] = y + doff[o + 1] * loose; dpos[o + 2] = z + doff[o + 2] * loose;
        dcol[o] = lerp(lcol[o], tcol[o], g); dcol[o + 1] = lerp(lcol[o + 1], tcol[o + 1], g); dcol[o + 2] = lerp(lcol[o + 2], tcol[o + 2], g);
      }
      }
      dgeo.attributes.position.needsUpdate = true; dgeo.attributes.color.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  var t0 = performance.now();
  function loop(now) { if (visible && !document.hidden) draw((now - t0) / 1000); requestAnimationFrame(loop); }
  if (still) draw(STILL); else requestAnimationFrame(loop);
  box.classList.add('live');
  window.__ttScene = { draw: draw, LOOP: LOOP, dots: dpos, grains: grains, camera: camera };
})();
