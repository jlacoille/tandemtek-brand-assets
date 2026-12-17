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
   then the knot crumbles: the threads thin back out to dots, the dots peel away round
   the ribbon and drift back to where they make the mark, arriving as the camera does. */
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
  function ramp(t, a, b) { return sm((t - a) / (b - a)); }
  // dots multiplying: each step doubles the count, nine doublings from a few to all
  function grow(x) { x = x <= 0 ? 0 : x >= 1 ? 1 : x; return (Math.pow(2, 9 * x) - 1) / 511; }

  var R = 1.7, NT = 15, NP = 240, MID = 7, D = 11.5, LOOP = 51, TAU = Math.PI * 2;
  var LOGO_SCALE = 0.6;   // the mark fills the middle 60% of the box, same as the still image

  // ---- vantage points [time, elevation, azimuth]; azimuth only ever increases, one turn per loop
  var VIEW = [
    [0, 0.28, 3.6], [3, 0.28, 3.6],          // the mark
    [6.5, 1.52, 6.6], [14, 1.52, 6.6],       // above (same heading as the side view, so tipping down doesn't spin)
    [19, 0.10, 6.9], [29, 0.10, 6.9],        // side
    [34, 0.62, 8.5], [44, 0.62, 8.5],        // three-quarters
    [51, 0.28, 3.6 + TAU]                    // back to the mark
  ];
  function view(t) {
    for (var i = 0; i < VIEW.length - 1; i++) {
      var a = VIEW[i], b = VIEW[i + 1];
      if (t <= b[0]) { var k = ease((t - a[0]) / (b[0] - a[0] || 1)); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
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
    if (t < 29) return [1, 0, 1];
    if (t < 32.5) return [1, 1, 1 - ramp(t, 29, 32.5)];
    if (t < 37) return [2, 1, ramp(t, 32.5, 37)];
    return [2, 1, 1];                    // the knot holds until it crumbles into dots
  }
  // how much of each thread is filled in: 0 = only the base dots, 1 = solid thread
  function fill(t) {
    if (t < 17) return 0;
    if (t < 20.5) return grow((t - 17) / 3.5);
    if (t < 41) return 1;
    if (t < 43.5) return grow(1 - (t - 41) / 2.5);
    return 0;
  }
  // how far the base dots have left the mark for the threads: 0 = making the mark
  function gather(t) {
    if (t < 6) return 0;
    if (t < 10.5) return (t - 6) / 4.5;
    if (t < 42.5) return 1;
    if (t < 48.5) return 1 - (t - 42.5) / 6;
    return 0;
  }

  // how far the dots have drifted off their lines of sight: none while the mark is showing
  function wander(t) {
    if (t < 45.5) return ramp(t, 3, 5.5);
    return 1 - ramp(t, 45.5, 50.5);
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
    var line = new T.Line(lgeo, new T.LineBasicMaterial({ color: col })); line.frustumCulled = false; world.add(line);
    // the fill: dots spread evenly along the thread, but switched on in random order
    var K = 1600, s = new Float32Array(K), ord = [];
    for (var k = 0; k < K; k++) ord.push(k);
    for (k = K - 1; k > 0; k--) { var r = Math.floor(rnd() * (k + 1)), tmp = ord[k]; ord[k] = ord[r]; ord[r] = tmp; }
    for (k = 0; k < K; k++) s[k] = (ord[k] + rnd(0.15, 0.85)) / K;
    var ppos = new Float32Array(K * 3);
    var pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.BufferAttribute(ppos, 3));
    var pool = new T.Points(pgeo, new T.PointsMaterial({ color: col, size: 1, sizeAttenuation: false })); pool.frustumCulled = false; world.add(pool);
    threads.push({ order: order, chaos: chaos, pos: pos, off: new Float32Array(NP * 3), tmp: new Float32Array(NP * 3), len: new Float32Array(NP),
      lgeo: lgeo, line: line, K: K, s: s, ppos: ppos, pgeo: pgeo, pool: pool, col: new T.Color(col),
      n: Math.round((40 + 340 * (i / (NT - 1))) * 1.5), delay: Math.abs(i - MID) / MID * 0.3,
      ripple: (1 - i / (NT - 1)) * 0.3 });   // rings loosen from the centre outward
  }

  // ---- base dots: they make the mark, then the rings, then ride the threads
  var NB = 1086, RING = 0.9964, NC = 900;
  var raw = atob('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'), logo = [];
  for (var q = 0; q < raw.length; q += 4) {
    var x = (raw.charCodeAt(q) | raw.charCodeAt(q + 1) << 8) / 65535 * 2 - 1;
    var y = (raw.charCodeAt(q + 2) | raw.charCodeAt(q + 3) << 8) / 65535 * 2 - 1;
    logo.push([x, y, q / 4 < NB ? 1 : 0]);
  }
  for (q = 0; q < NC; q++) { var a = q / NC * TAU; logo.push([Math.cos(a) * RING, Math.sin(a) * RING, 0]); }
  for (q = logo.length - 1; q > 0; q--) { var r2 = Math.floor(rnd() * (q + 1)), t2 = logo[q]; logo[q] = logo[r2]; logo[r2] = t2; }

  // place each dot on its line of sight from the mark's vantage point, at a random depth
  var cam0 = new T.PerspectiveCamera(30, 1, 0.1, 100);
  function aim(cam, el, az) { cam.position.set(Math.cos(el) * Math.sin(az) * D, Math.sin(el) * D, Math.cos(el) * Math.cos(az) * D); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); }
  aim(cam0, VIEW[0][1], VIEW[0][2]); cam0.updateProjectionMatrix();
  var ND = 0; threads.forEach(function (th) { ND += th.n; });
  var anam = new Float32Array(ND * 3), drift = new Float32Array(ND * 3), dcol = new Float32Array(ND * 3), lcol = new Float32Array(ND * 3), tcol = new Float32Array(ND * 3);
  var dth = new Uint8Array(ND), darc = new Float32Array(ND), dlag = new Float32Array(ND), dsweep = new Float32Array(ND), doff = new Float32Array(ND * 3);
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
      // leaving the knot, dots peel off in a wave that runs round the ribbon, so it crumbles
      dsweep[d] = 0.36 * darc[d] + rnd(0, 0.09);
    }
  });
  var dpos = new Float32Array(ND * 3);
  var dgeo = new T.BufferGeometry();
  dgeo.setAttribute('position', new T.BufferAttribute(dpos, 3));
  dgeo.setAttribute('color', new T.BufferAttribute(dcol, 3));
  var dots = new T.Points(dgeo, new T.PointsMaterial({ size: 1, sizeAttenuation: false, vertexColors: true }));
  dots.frustumCulled = false; world.add(dots);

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

  var STILL = 27, tmp3 = new Float32Array(3);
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

  function draw(T0) {
    var t = ((T0 % LOOP) + LOOP) % LOOP;
    var fm = form(t), F = fill(t), G = gather(t), vw = view(t);
    var rot = T0 * 0.04; world.rotation.y = rot;
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    var el = Math.max(0.05, Math.min(1.53, vw[0] + cy)), az = vw[1] + cx;
    aim(camera, el, az); world.updateMatrixWorld();
    var W = box.clientWidth, touching = touch.on || touch.fade > 0.01;
    if (touching) {
      camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
      var cs = Math.cos(-rot), sn = Math.sin(-rot);
      camR.set(camR.x * cs + camR.z * sn, camR.y, -camR.x * sn + camR.z * cs);
      camU.set(camU.x * cs + camU.z * sn, camU.y, -camU.x * sn + camU.z * cs);
    }
    var reach = Math.max(70, W * 0.16), power = touch.on ? 1 : touch.fade;
    touch.fade *= 0.9;
    var solid = F >= 0.999, filling = F > 0 && !solid;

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
      th.line.visible = solid;
      if (solid) th.lgeo.attributes.position.needsUpdate = true;
      th.pool.visible = filling;
      if (filling) {
        var cnt = Math.round(F * th.K);
        for (var k = 0; k < cnt; k++) along(th, th.s[k], th.ppos, k * 3);
        th.pgeo.setDrawRange(0, cnt); th.pgeo.attributes.position.needsUpdate = true;
      }
    }

    dots.visible = !solid;
    if (!solid) {
      var cr = Math.cos(rot), sr = Math.sin(rot), Wd = wander(t);
      for (var dd = 0; dd < ND; dd++) {
        var o = dd * 3, g = sm((G - (t > 30 ? dsweep[dd] : dlag[dd])) / 0.55);
        var ax = anam[o] + drift[o] * Wd, ay = anam[o + 1] + drift[o + 1] * Wd, az2 = anam[o + 2] + drift[o + 2] * Wd;
        var lx = ax * cr - az2 * sr, lz = ax * sr + az2 * cr;   // the mark is fixed to the camera, not to the turning world
        along(threads[dth[dd]], darc[dd], tmp3, 0);
        var x = lerp(lx, tmp3[0], g), y = lerp(ay, tmp3[1], g), z = lerp(lz, tmp3[2], g);
        if (touching && g < 0.99) push(x + doff[o], y + doff[o + 1], z + doff[o + 2], W, reach, power * 1.4, doff, o);
        doff[o] *= 0.94; doff[o + 1] *= 0.94; doff[o + 2] *= 0.94;
        var loose = 1 - g;
        dpos[o] = x + doff[o] * loose; dpos[o + 1] = y + doff[o + 1] * loose; dpos[o + 2] = z + doff[o + 2] * loose;
        dcol[o] = lerp(lcol[o], tcol[o], g); dcol[o + 1] = lerp(lcol[o + 1], tcol[o + 1], g); dcol[o + 2] = lerp(lcol[o + 2], tcol[o + 2], g);
      }
      dgeo.attributes.position.needsUpdate = true; dgeo.attributes.color.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  var t0 = performance.now();
  function loop(now) { if (visible && !document.hidden) draw((now - t0) / 1000); requestAnimationFrame(loop); }
  if (still) draw(STILL); else requestAnimationFrame(loop);
  box.classList.add('live');
  window.__ttScene = { draw: draw, LOOP: LOOP, dots: dpos };
})();
