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
  var GOLD = [1, 2];                       // lá ngân hạnh chỉ có màu vàng
  var LIGHTEN = { light: 0, sepia: -0.07, dark: 0.1 };
  var ALPHA = { light: 0.92, sepia: 0.92, dark: 0.78 };
  var KINDS = ['elm', 'maple', 'ginkgo'];
  var PICK = [['elm', 0.4], ['maple', 0.32], ['ginkgo', 0.28]];

  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  // Nằm trên cùng để không làm lớp kính mờ của thanh trên phải vẽ lại mỗi khung hình
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1000;transform:translateZ(0);';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  var W = 0, H = 0, dpr = 1, alpha = 0.9;
  var leaves = [], byKind = {};
  var raf = 0, last = 0, clock = 0, dtS = 1 / 60;
  var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0 };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function currentTheme() {
    var t = root.getAttribute('data-theme') || root.getAttribute('data-reader-theme');
    return LIGHTEN.hasOwnProperty(t) ? t : 'light';
  }

  function shade(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var target = amount < 0 ? 0 : 255, k = Math.abs(amount);
    return 'rgb(' + Math.round(r + (target - r) * k) + ',' + Math.round(g + (target - g) * k) + ',' + Math.round(b + (target - b) * k) + ')';
  }

  // Thêm điểm giữa lệch nhẹ để mép lá không thẳng đơ
  function wobble(pts, amp) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      out.push(a, [(a[0] + b[0]) / 2 + rand(-amp, amp), (a[1] + b[1]) / 2 + rand(-amp, amp)]);
    }
    return out;
  }

  function profile(t) { return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.85); }

  var SHAPES = {
    // Lá du: nhọn đầu, mép răng cưa, hơi cong và lệch
    elm: function () {
      var h = 100, bend = rand(-6, 6), asym = rand(-0.07, 0.07), n = 26, R = [], L = [], i;
      for (i = 0; i <= n; i++) {
        var t = i / n, y = -h / 2 + t * h, xo = bend * Math.sin(Math.PI * t);
        var tooth = (i > 1 && i < n - 1) ? (i % 2 ? 1 : 0.92) : 1;
        var w = h * 0.36 * profile(t) * tooth;
        R.push([xo + w * (1 + asym), y]);
        L.push([xo - w * (1 - asym), y]);
      }
      return {
        base: h / 2 - 2, reach: h * 1.05,
        path: function (g) {
          g.beginPath(); g.moveTo(R[0][0], R[0][1]);
          for (var i = 1; i <= n; i++) g.lineTo(R[i][0], R[i][1]);
          for (i = n; i >= 0; i--) g.lineTo(L[i][0], L[i][1]);
          g.closePath();
        },
        veins: function (g) {
          g.moveTo(0, h / 2 + 2); g.quadraticCurveTo(bend * 2, 0, 0, -h / 2 + 5);
          for (var k = 1; k <= 7; k++) {
            var t = 0.16 + k * 0.105, y = -h / 2 + t * h, xo = bend * Math.sin(Math.PI * t), w = h * 0.36 * profile(t);
            for (var s = -1; s <= 1; s += 2) {
              g.moveTo(xo, y); g.quadraticCurveTo(xo + s * w * 0.45, y - h * 0.01, xo + s * w * 0.86, y - h * 0.11);
            }
          }
        }
      };
    },
    // Lá phong năm thùy
    maple: function () {
      var half = [[7, -27], [27, -40], [19, -17], [50, -15], [27, 1], [37, 23], [14, 14], [9, 32]];
      var sk = 1 + rand(-0.08, 0.08), pts = [[0, -52]], i;
      var right = half.map(function (p) { return [p[0] * (1 + rand(-0.04, 0.04)), p[1] + rand(-2.5, 2.5)]; });
      var left = half.map(function (p) { return [-p[0] * sk * (1 + rand(-0.04, 0.04)), p[1] + rand(-2.5, 2.5)]; });
      for (i = 0; i < right.length; i++) pts.push(right[i]);
      pts.push([0, 30]);
      for (i = left.length - 1; i >= 0; i--) pts.push(left[i]);
      pts = wobble(pts, 1.6);
      return {
        base: 26, reach: 88,
        path: function (g) {
          g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
          for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          g.closePath();
        },
        veins: function (g) {
          [[0, -50], right[1], right[3], right[5], left[1], left[3], left[5]].forEach(function (p) {
            g.moveTo(0, 28); g.quadraticCurveTo(p[0] * 0.35 + rand(-2, 2), 28 + (p[1] - 28) * 0.55, p[0] * 0.92, p[1] * 0.92);
          });
        }
      };
    },
    // Lá ngân hạnh hình quạt, có khía ở giữa
    ginkgo: function () {
      var n = 40, r = 64, base = 38, ph = rand(0, 6), pts = [], i;
      for (i = 0; i <= n; i++) {
        var th = -1.1 + 2.2 * i / n;
        var rr = r * (1 - 0.42 * Math.exp(-Math.pow(th / 0.09, 2))) * (1 + 0.022 * Math.sin(th * 17 + ph));
        pts.push([Math.sin(th) * rr, base - Math.cos(th) * rr]);
      }
      return {
        base: base, reach: 76,
        path: function (g) {
          g.beginPath(); g.moveTo(0, base);
          for (var i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
          g.closePath();
        },
        veins: function (g) {
          for (var i = 2; i < n; i += 2) {
            if (Math.abs(i - n / 2) < 2) continue;
            g.moveTo(0, base); g.lineTo(pts[i][0] * 0.94, base + (pts[i][1] - base) * 0.94);
          }
        }
      };
    }
  };

  function makeSprite(kind, tone, S) {
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d');
    g.scale(S / 120, S / 120);
    g.translate(60, 56);
    g.lineJoin = 'round'; g.lineCap = 'round';

    var geo = SHAPES[kind](), i;
    geo.path(g);
    var grad = g.createRadialGradient(0, geo.base, 2, 0, geo.base, geo.reach);
    grad.addColorStop(0, tone[0]); grad.addColorStop(0.45, tone[1]); grad.addColorStop(1, tone[2]);
    g.fillStyle = grad; g.fill();

    g.save(); g.clip();
    // Những mảng màu loang, như lá thật úa không đều
    for (i = 0; i < 9; i++) {
      var bx = rand(-42, 42), by = rand(-46, 40), br = rand(10, 24), light = Math.random() < 0.5;
      var rgb = light ? '255,214,120' : '70,24,8';
      var bg = g.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(' + rgb + ',' + (light ? 0.28 : 0.26) + ')');
      bg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = bg; g.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    // Đốm gỉ nhỏ li ti
    for (i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(60,20,6,' + rand(0.18, 0.42).toFixed(2) + ')';
      g.beginPath(); g.arc(rand(-46, 46), rand(-50, 42), rand(0.6, 1.8), 0, 6.283); g.fill();
    }
    // Chút ánh sáng và bóng cho có khối
    var vol = g.createLinearGradient(-50, -50, 50, 50);
    vol.addColorStop(0, 'rgba(255,240,200,0.16)'); vol.addColorStop(1, 'rgba(30,10,0,0.18)');
    g.fillStyle = vol; g.fillRect(-64, -64, 128, 128);
    // Gân lá: nét tối kèm nét sáng lệch một chút để nổi lên
    g.beginPath(); geo.veins(g); g.strokeStyle = 'rgba(48,16,4,0.34)'; g.lineWidth = 1.5; g.stroke();
    g.save(); g.translate(-0.9, -0.9);
    g.beginPath(); geo.veins(g); g.strokeStyle = 'rgba(255,230,180,0.2)'; g.lineWidth = 1; g.stroke();
    g.restore();
    // Viền trong sẫm lại, như mép lá khô và cuộn nhẹ
    geo.path(g); g.strokeStyle = 'rgba(50,16,4,0.32)'; g.lineWidth = 5; g.stroke();
    g.restore();

    geo.path(g); g.strokeStyle = 'rgba(60,22,6,0.26)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(0, geo.base); g.lineTo(rand(-2, 2), geo.base + 16);
    g.strokeStyle = shade(tone[2], 0.12); g.lineWidth = 2.3; g.stroke();
    return c;
  }

  function buildSprites() {
    var theme = currentTheme(), k = LIGHTEN[theme];
    alpha = ALPHA[theme];
    byKind = { elm: [], maple: [], ginkgo: [] };
    TONES.forEach(function (stops, i) {
      var tone = stops.map(function (c) { return shade(c, k); });
      KINDS.forEach(function (kind) {
        if (kind === 'ginkgo' && GOLD.indexOf(i) < 0) return;
        byKind[kind].push({ big: makeSprite(kind, tone, 128), small: makeSprite(kind, tone, 64) });
      });
    });
  }

  function leafCount() {
    var n = clamp(Math.round((W * H) / (W < 640 ? 36000 : 48000)), 14, 34);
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
    var z = rand(0.2, 1), r = Math.random(), kind = 'elm', acc = 0;
    for (var i = 0; i < PICK.length; i++) { acc += PICK[i][1]; if (r <= acc) { kind = PICK[i][0]; break; } }
    var l = {
      z: z, kind: kind, vi: (Math.random() * 100) | 0,
      size: 22 + z * 30, fall: 24 + z * 40,
      phase: rand(0, 6.283), swayRate: rand(0.7, 1.25), swayAmp: rand(14, 30) * (0.6 + z * 0.4),
      flip: rand(0, 6.283), flipRate: rand(0.45, 1.1),
      rot: rand(0, 6.283), spin: rand(-0.12, 0.12),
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
    ctx.imageSmoothingQuality = 'high';
  }

  // Gió đổi chậm theo thời gian, thỉnh thoảng một cơn lùa qua
  function wind(t) {
    return 14 + 16 * Math.sin(t * 0.21) + 9 * Math.sin(t * 0.57 + 1.3) + 5 * Math.sin(t * 1.3 + 0.4);
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (!last) last = now;
    var raw = Math.min((now - last) / 1000, 0.05);
    last = now;
    dtS += (raw - dtS) * 0.2;           // làm mượt nhịp khung hình để không bị giật cục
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

      // Lá lượn qua lại như con lắc, chậm lại ở hai đầu mỗi nhịp
      var target = w * (0.5 + l.z * 0.7) + Math.cos(l.phase) * l.swayAmp;
      l.vx += (target - l.vx) * follow;
      l.kick *= decay; l.kickY *= decay;
      l.x += (l.vx + l.kick) * dt;
      l.y += (l.fall * (1 - 0.3 * Math.cos(2 * l.phase + 0.6)) + l.kickY) * dt;

      if (l.y > H + l.size || l.x > W + l.size * 2 || l.x < -l.size * 3) {
        respawn(l, false);
        continue;
      }

      var fc = Math.cos(l.flip);
      var sy = Math.min(1, Math.sqrt(fc * fc + 0.06));    // xoay mặt lá mượt, không gập đột ngột
      var angle = l.rot + 0.5 * Math.cos(l.phase - 0.4);
      var fade = clamp(l.age / 1.6, 0, 1);
      ctx.globalAlpha = (0.6 + 0.4 * l.z) * alpha * fade * (0.86 + 0.14 * Math.abs(fc));

      var list = byKind[l.kind], v = list[l.vi % list.length];
      var px = l.size * dpr;
      var sprite = px > 56 ? v.big : v.small;
      var s = px / sprite.width;
      var cos = Math.cos(angle), sin = Math.sin(angle);
      ctx.setTransform(cos * s, sin * s, -sin * s * sy, cos * s * sy, l.x * dpr, l.y * dpr);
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
