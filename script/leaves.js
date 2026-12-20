(function () {
  'use strict';

  if (window.__twoncLeaves) return;
  window.__twoncLeaves = true;

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var isReader = !!document.querySelector('script[data-reader]');

  // Màu lá theo từng giao diện của trang
  var palettes = {
    light: { alpha: 0.86, colors: ['#b5541a', '#c9791f', '#d79a2b', '#9a3f16', '#8c6a1c', '#a8632a'] },
    sepia: { alpha: 0.86, colors: ['#a8481a', '#bd7219', '#c98d28', '#8e3a14', '#7e5f1c', '#9a5a22'] },
    dark:  { alpha: 0.72, colors: ['#e8913a', '#d9772a', '#f0b04a', '#c4612a', '#b58a3a', '#e2a15a'] }
  };

  var SPRITE = 96;
  var SHAPES = 2;
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:3;';

  var W = 0, H = 0, dpr = 1;
  var leaves = [];
  var sprites = [];
  var palette = palettes.light;
  var raf = 0;
  var last = 0;
  var clock = 0;
  var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0 };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function currentTheme() {
    var t = root.getAttribute('data-theme') || root.getAttribute('data-reader-theme');
    return palettes[t] ? t : 'light';
  }

  function shade(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var target = amount < 0 ? 0 : 255;
    var k = Math.abs(amount);
    r = Math.round(r + (target - r) * k);
    g = Math.round(g + (target - g) * k);
    b = Math.round(b + (target - b) * k);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Vẽ sẵn mỗi chiếc lá một lần, về sau chỉ việc dán lên canvas
  function makeSprite(color, shape) {
    var c = document.createElement('canvas');
    c.width = c.height = SPRITE;
    var g = c.getContext('2d');
    var h = 76;
    var w = shape === 0 ? 0.5 : 0.64;

    g.translate(SPRITE / 2, SPRITE / 2 - 3);

    g.beginPath();
    g.moveTo(0, -h / 2);
    g.bezierCurveTo(h * w, -h * 0.3, h * w * 0.92, h * 0.3, 0, h / 2);
    g.bezierCurveTo(-h * w * 0.92, h * 0.3, -h * w, -h * 0.3, 0, -h / 2);
    g.closePath();

    var grad = g.createLinearGradient(-h * w, -h / 2, h * w, h / 2);
    grad.addColorStop(0, shade(color, 0.2));
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, shade(color, -0.24));
    g.fillStyle = grad;
    g.fill();

    g.lineCap = 'round';
    g.strokeStyle = 'rgba(48, 20, 6, 0.38)';
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(0, -h / 2 + 5);
    g.lineTo(0, h / 2 + 9);
    g.stroke();

    g.lineWidth = 1;
    g.strokeStyle = 'rgba(48, 20, 6, 0.22)';
    for (var i = -3; i <= 3; i++) {
      var y = i * h * 0.12 + h * 0.04;
      var spread = (1 - Math.abs(i) / 4.4) * h * w * 0.62;
      g.beginPath();
      g.moveTo(0, y);
      g.quadraticCurveTo(spread * 0.6, y - h * 0.05, spread, y - h * 0.13);
      g.moveTo(0, y);
      g.quadraticCurveTo(-spread * 0.6, y - h * 0.05, -spread, y - h * 0.13);
      g.stroke();
    }
    return c;
  }

  function buildSprites() {
    palette = palettes[currentTheme()];
    sprites = palette.colors.map(function (color) {
      var row = [];
      for (var s = 0; s < SHAPES; s++) row.push(makeSprite(color, s));
      return row;
    });
  }

  function leafCount() {
    var n = clamp(Math.round((W * H) / (W < 640 ? 34000 : 46000)), 16, 38);
    if (isReader) n = Math.max(10, Math.round(n * 0.55));
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) n = Math.round(n * 0.65);
    return n;
  }

  function respawn(l, scatter) {
    l.x = rand(-0.2 * W, 1.0 * W);
    l.y = scatter ? rand(-0.1 * H, H) : -l.size - rand(0, H * 0.18);
    l.age = 0;
    l.kick = 0;
    l.kickY = 0;
  }

  function makeLeaf(scatter) {
    var z = rand(0.2, 1);
    var l = {
      z: z,
      size: 17 + z * 29,
      fall: 26 + z * 44,
      color: (Math.random() * palette.colors.length) | 0,
      shape: (Math.random() * SHAPES) | 0,
      phase: rand(0, Math.PI * 2),
      swayRate: rand(0.55, 1.25),
      swayAmp: rand(10, 26) * (0.55 + z * 0.45),
      flip: rand(0, Math.PI * 2),
      flipRate: rand(0.7, 1.9),
      rot: rand(0, Math.PI * 2),
      spin: rand(-0.35, 0.35),
      vx: 0,
      kick: 0,
      kickY: 0,
      age: 0,
      x: 0,
      y: 0
    };
    respawn(l, scatter);
    l.age = scatter ? rand(0.4, 1.2) : 0;
    return l;
  }

  function populate() {
    var n = leafCount();
    leaves = [];
    for (var i = 0; i < n; i++) leaves.push(makeLeaf(true));
    leaves.sort(function (a, b) { return a.z - b.z; });
  }

  function resize() {
    W = window.innerWidth;
    dpr = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.75 : 2);
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }

  // Gió thay đổi chậm theo thời gian, thỉnh thoảng có một cơn gió lùa qua
  function wind(t) {
    return 14 + 16 * Math.sin(t * 0.21) + 9 * Math.sin(t * 0.57 + 1.3) + 6 * Math.sin(t * 1.3 + 0.4);
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (!last) last = now;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;

    var w = wind(clock);
    var pointerLive = now - pointer.t < 120;
    var decay = Math.exp(-dt * 2.4);
    var follow = Math.min(1, dt * 1.7);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < leaves.length; i++) {
      var l = leaves[i];

      l.phase += l.swayRate * dt;
      l.flip += l.flipRate * dt;
      l.rot += l.spin * dt;
      l.age += dt;

      if (pointerLive) {
        var dx = l.x - pointer.x, dy = l.y - pointer.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 22500) {
          var f = 1 - Math.sqrt(d2) / 150;
          l.kick += (pointer.vx * 0.9 + (dx > 0 ? 40 : -40)) * f * dt * 6;
          l.kickY += (pointer.vy * 0.5 - 20) * f * dt * 4;
        }
      }

      var target = w * (0.55 + l.z * 0.65) + Math.sin(l.phase) * l.swayAmp;
      l.vx += (target - l.vx) * follow;
      l.kick *= decay;
      l.kickY *= decay;

      l.x += (l.vx + l.kick) * dt;
      l.y += (l.fall + Math.cos(l.phase * 2) * 7 + l.kickY) * dt;

      if (l.y > H + l.size || l.x > W + l.size * 2 || l.x < -l.size * 3) {
        respawn(l, false);
        l.age = 0;
        continue;
      }

      var fade = clamp(l.age / 1.4, 0, 1);
      var flipCos = Math.cos(l.flip);
      var sy = 0.42 + 0.58 * Math.abs(flipCos);
      var angle = l.rot + Math.sin(l.phase) * 0.55 + (l.vx + l.kick) * 0.004;

      ctx.globalAlpha = (0.52 + 0.48 * l.z) * palette.alpha * fade * (0.86 + 0.14 * Math.abs(flipCos));

      var s = (l.size / SPRITE) * dpr;
      var cos = Math.cos(angle), sin = Math.sin(angle);
      ctx.setTransform(cos * s, sin * s, -sin * s * sy, cos * s * sy, l.x * dpr, l.y * dpr);
      ctx.drawImage(sprites[l.color][l.shape], -SPRITE / 2, -SPRITE / 2);
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    if (raf || reduceMotion.matches || document.hidden) return;
    if (!canvas.parentNode) document.body.appendChild(canvas);
    last = 0;
    raf = requestAnimationFrame(step);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function applyMotionPreference() {
    if (reduceMotion.matches) {
      stop();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    } else {
      start();
    }
  }

  function init() {
    resize();
    buildSprites();
    populate();

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var oldCount = leaves.length;
        resize();
        if (Math.abs(leafCount() - oldCount) > 3) populate();
      }, 160);
    });

    new MutationObserver(buildSprites).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-reader-theme'] });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var now = performance.now();
      var dtp = Math.max(16, now - pointer.t) / 1000;
      var fresh = pointer.x > -9000;
      pointer.vx = fresh ? clamp((e.clientX - pointer.x) / dtp, -900, 900) * 0.12 : 0;
      pointer.vy = fresh ? clamp((e.clientY - pointer.y) / dtp, -900, 900) * 0.12 : 0;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.t = now;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyMotionPreference);
    else if (reduceMotion.addListener) reduceMotion.addListener(applyMotionPreference);

    applyMotionPreference();
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
