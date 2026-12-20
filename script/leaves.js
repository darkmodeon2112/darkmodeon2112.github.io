(function () {
  'use strict';

  if (window.__twoncLeaves) return;
  window.__twoncLeaves = true;

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var isReader = !!document.querySelector('script[data-reader]');

  // Ba sắc độ cho mỗi lá: gần cuống, giữa lá, mép lá
  var TONES = [
    ['#dcab3e', '#c9531d', '#7a2a12'],
    ['#e6b744', '#da842b', '#8a4519'],
    ['#ecd25c', '#dba630', '#9a6a1c'],
    ['#cf9140', '#ad5820', '#5e2c12'],
    ['#bda848', '#8e6e22', '#4f3a16'],
    ['#d6853a', '#ac3a1e', '#5a1a10']
  ];
  var UNDERSIDE = '#d2bc88';               // mặt sau lá nhạt và ngả vàng hơn
  var LIGHTEN = { light: 0, sepia: -0.07, dark: 0.1 };
  var ALPHA = { light: 0.92, sepia: 0.92, dark: 0.78 };
  var SIZE_SCALE = 0.8;                    // lá nhỏ hơn 20%

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d', { desynchronized: true });
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  // Nằm trên cùng để lớp kính mờ của thanh trên không phải vẽ lại mỗi khung hình
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1000;transform:translateZ(0);';

  var W = 0, H = 0, dpr = 1, alpha = 0.9;
  var leaves = [], sprites = [];
  var raf = 0, last = 0, clock = 0, dtS = 1 / 60;
  var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0 };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function currentTheme() {
    var t = root.getAttribute('data-theme') || root.getAttribute('data-reader-theme');
    return LIGHTEN.hasOwnProperty(t) ? t : 'light';
  }

  function channels(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function toHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, k) { var x = channels(a), y = channels(b); return toHex(x.map(function (v, i) { return v + (y[i] - v) * k; })); }
  function shade(hex, amount) {
    var c = channels(hex), target = amount < 0 ? 0 : 255, k = Math.abs(amount);
    return 'rgb(' + c.map(function (v) { return Math.round(v + (target - v) * k); }).join(',') + ')';
  }

  // Hình lá phong năm thùy, dựng một lần rồi dùng chung cho mặt trước và mặt sau
  function mapleShape() {
    var half = [[7, -27], [27, -40], [19, -17], [50, -15], [27, 1], [37, 23], [14, 14], [9, 32]];
    var sk = 1 + rand(-0.08, 0.08), i;
    var right = half.map(function (p) { return [p[0] * (1 + rand(-0.04, 0.04)), p[1] + rand(-2.5, 2.5)]; });
    var left = half.map(function (p) { return [-p[0] * sk * (1 + rand(-0.04, 0.04)), p[1] + rand(-2.5, 2.5)]; });
    var raw = [[0, -52]];
    for (i = 0; i < right.length; i++) raw.push(right[i]);
    raw.push([0, 30]);
    for (i = left.length - 1; i >= 0; i--) raw.push(left[i]);

    var pts = [];   // thêm điểm giữa lệch nhẹ để mép lá không thẳng đơ
    for (i = 0; i < raw.length; i++) {
      var a = raw[i], b = raw[(i + 1) % raw.length];
      pts.push(a, [(a[0] + b[0]) / 2 + rand(-1.6, 1.6), (a[1] + b[1]) / 2 + rand(-1.6, 1.6)]);
    }
    var tips = [[0, -50], right[1], right[3], right[5], left[1], left[3], left[5]];
    var bends = tips.map(function () { return rand(-2, 2); });
    var stem = rand(-2, 2);

    return {
      base: 26, reach: 88, stem: stem,
      path: function (g) {
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.closePath();
      },
      veins: function (g) {
        tips.forEach(function (p, i) {
          g.moveTo(0, 28);
          g.quadraticCurveTo(p[0] * 0.35 + bends[i], 28 + (p[1] - 28) * 0.55, p[0] * 0.92, p[1] * 0.92);
        });
      }
    };
  }

  function drawFace(geo, tone, S, back) {
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d');
    g.scale(S / 120, S / 120);
    g.translate(60, 56);
    if (back) g.scale(-1, 1);                 // mặt sau là ảnh phản chiếu của mặt trước
    g.lineJoin = 'round'; g.lineCap = 'round';
    var i;

    geo.path(g);
    var grad = g.createRadialGradient(0, geo.base, 2, 0, geo.base, geo.reach);
    grad.addColorStop(0, tone[0]); grad.addColorStop(0.45, tone[1]); grad.addColorStop(1, tone[2]);
    g.fillStyle = grad; g.fill();

    g.save(); g.clip();
    for (i = 0; i < (back ? 5 : 9); i++) {       // mảng màu loang như lá thật úa không đều
      var bx = rand(-42, 42), by = rand(-46, 40), br = rand(10, 24), light = Math.random() < 0.5;
      var rgb = light ? '255,214,120' : '70,24,8';
      var bg = g.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(' + rgb + ',0.26)'); bg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = bg; g.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    for (i = 0; i < (back ? 6 : 16); i++) {      // đốm gỉ nhỏ li ti
      g.fillStyle = 'rgba(60,20,6,' + rand(0.18, 0.42).toFixed(2) + ')';
      g.beginPath(); g.arc(rand(-46, 46), rand(-50, 42), rand(0.6, 1.8), 0, 6.283); g.fill();
    }
    var vol = g.createLinearGradient(-50, -50, 50, 50);
    vol.addColorStop(0, 'rgba(255,240,200,0.16)'); vol.addColorStop(1, 'rgba(30,10,0,0.18)');
    g.fillStyle = vol; g.fillRect(-64, -64, 128, 128);

    g.beginPath(); geo.veins(g);                 // gân: nét tối kèm nét sáng lệch một chút cho nổi
    g.strokeStyle = back ? 'rgba(48,16,4,0.5)' : 'rgba(48,16,4,0.34)'; g.lineWidth = back ? 2 : 1.5; g.stroke();
    g.save(); g.translate(-0.9, -0.9);
    g.beginPath(); geo.veins(g); g.strokeStyle = 'rgba(255,230,180,0.2)'; g.lineWidth = 1; g.stroke();
    g.restore();

    geo.path(g); g.strokeStyle = 'rgba(50,16,4,0.32)'; g.lineWidth = 5; g.stroke();   // viền trong sẫm lại
    g.restore();

    geo.path(g); g.strokeStyle = 'rgba(60,22,6,0.26)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(0, geo.base); g.lineTo(geo.stem, geo.base + 16);
    g.strokeStyle = shade(toHex(channels(UNDERSIDE)), -0.45); g.lineWidth = 2.3; g.stroke();
    return c;
  }

  function buildSprites() {
    var theme = currentTheme(), k = LIGHTEN[theme];
    alpha = ALPHA[theme];
    sprites = TONES.map(function (stops) {
      var geo = mapleShape();
      var front = stops.map(function (c) { return shade(c, k); });
      var back = stops.map(function (c) { return shade(mix(c, UNDERSIDE, 0.5), k); });
      return {
        front: { big: drawFace(geo, front, 96, false), small: drawFace(geo, front, 48, false) },
        back:  { big: drawFace(geo, back, 96, true),   small: drawFace(geo, back, 48, true) }
      };
    });
  }

  function leafCount() {
    var n = clamp(Math.round((W * H) / (W < 640 ? 34000 : 44000)), 14, 36);
    if (isReader) n = Math.max(9, Math.round(n * 0.55));
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) n = Math.round(n * 0.65);
    return n;
  }

  function respawn(l, scatter) {
    l.x = rand(-0.2 * W, 1.0 * W);
    l.y = scatter ? rand(-0.1 * H, H) : -l.size * 1.3 - rand(0, H * 0.2);
    l.age = scatter ? rand(0.5, 1.5) : 0;
    l.kick = 0; l.kickY = 0;
  }

  function makeLeaf(scatter) {
    var z = rand(0.2, 1);
    var l = {
      z: z, tone: (Math.random() * TONES.length) | 0,
      size: (22 + z * 30) * SIZE_SCALE, fall: 24 + z * 40,
      phase: rand(0, 6.283), swayRate: rand(0.7, 1.25), swayAmp: rand(14, 30) * (0.6 + z * 0.4),
      flip: rand(0, 6.283), flipRate: rand(1.0, 2.2) * (Math.random() < 0.5 ? -1 : 1),
      rot: rand(0, 6.283), spin: rand(-0.45, 0.45),
      vx: 0, kick: 0, kickY: 0, age: 0, x: 0, y: 0
    };
    respawn(l, scatter);
    return l;
  }

  function populate() {
    leaves = [];
    for (var i = 0, n = leafCount(); i < n; i++) leaves.push(makeLeaf(true));
    leaves.sort(function (a, b) { return a.z - b.z; });
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.75 : 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';       // lá đã vẽ sẵn đúng cỡ nên không cần lọc nặng
  }

  // Gió đổi chậm theo thời gian, thỉnh thoảng một cơn lùa qua
  function wind(t) {
    return 14 + 16 * Math.sin(t * 0.21) + 9 * Math.sin(t * 0.57 + 1.3) + 5 * Math.sin(t * 1.3 + 0.4);
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (!last) last = now;
    dtS += (Math.min((now - last) / 1000, 0.05) - dtS) * 0.2;   // làm mượt nhịp khung hình
    last = now;
    var dt = dtS;
    clock += dt;

    var w = wind(clock);
    var pointerLive = now - pointer.t < 120;
    var decay = Math.exp(-dt * 2.4);
    var follow = Math.min(1, dt * 2.2);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < leaves.length; i++) {
      var l = leaves[i];
      l.phase += l.swayRate * dt;
      l.flip += l.flipRate * dt;
      l.rot += l.spin * dt;
      l.age += dt;

      if (pointerLive) {
        var dx = l.x - pointer.x, dy = l.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 22500) {
          var f = 1 - Math.sqrt(d2) / 150;
          l.kick += (pointer.vx * 0.9 + (dx > 0 ? 40 : -40)) * f * dt * 6;
          l.kickY += (pointer.vy * 0.5 - 20) * f * dt * 4;
        }
      }

      var target = w * (0.5 + l.z * 0.7) + Math.cos(l.phase) * l.swayAmp;
      l.vx += (target - l.vx) * follow;
      l.kick *= decay; l.kickY *= decay;
      l.x += (l.vx + l.kick) * dt;
      l.y += (l.fall * (1 - 0.3 * Math.cos(2 * l.phase + 0.6)) + l.kickY) * dt;

      if (l.y > H + l.size || l.x > W + l.size * 2 || l.x < -l.size * 3) {
        respawn(l, false);
        continue;
      }

      // Lá lật quanh trục dọc: cos > 0 là mặt trước, cos < 0 là mặt sau
      var fc = Math.cos(l.flip), afc = Math.abs(fc);
      var sx = afc < 0.07 ? 0.07 : afc;
      var angle = l.rot + 0.45 * Math.cos(l.phase - 0.4);
      var fade = l.age < 1.6 ? l.age / 1.6 : 1;
      ctx.globalAlpha = (0.6 + 0.4 * l.z) * alpha * fade * (0.78 + 0.22 * afc);

      var face = sprites[l.tone][fc >= 0 ? 'front' : 'back'];
      var px = l.size * dpr;
      var sprite = px > 48 ? face.big : face.small;
      var s = px / sprite.width;
      var cos = Math.cos(angle) * s, sin = Math.sin(angle) * s;
      ctx.setTransform(cos * sx, sin * sx, -sin, cos, l.x * dpr, l.y * dpr);
      ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    if (raf || reduceMotion.matches || document.hidden) return;
    if (!canvas.parentNode) document.body.appendChild(canvas);
    last = 0;
    raf = requestAnimationFrame(step);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function applyMotionPreference() {
    if (reduceMotion.matches) {
      stop();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    } else start();
  }

  function init() {
    resize(); buildSprites(); populate();

    var timer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var before = leaves.length;
        resize();
        if (Math.abs(leafCount() - before) > 3) populate();
      }, 160);
    });

    new MutationObserver(buildSprites).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-reader-theme'] });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var now = performance.now(), dtp = Math.max(16, now - pointer.t) / 1000, fresh = pointer.x > -9000;
      pointer.vx = fresh ? clamp((e.clientX - pointer.x) / dtp, -900, 900) * 0.12 : 0;
      pointer.vy = fresh ? clamp((e.clientY - pointer.y) / dtp, -900, 900) * 0.12 : 0;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyMotionPreference);
    else if (reduceMotion.addListener) reduceMotion.addListener(applyMotionPreference);

    applyMotionPreference();
  }

  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
