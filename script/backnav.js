/* Nút quay lại thông minh.
 * Hiện đúng tên trang mà người đọc vừa đến từ đó (trang chủ, Chín Đại Lục, Lyra, truyện ngắn...).
 * Script nhớ "chuỗi trang đã đi qua" trong tab (sessionStorage). Quay lại một trang đã có trong chuỗi
 * thì cắt bỏ các trang phía sau, nên chuỗi luôn là một đường thẳng, không bao giờ bị lặp A <-> B.
 *
 * Ba quy tắc:
 *  1. Đi từ trang A sang trang B trong site  -> nút ở B quay về A.
 *  2. Vào thẳng một trang từ bên ngoài (liên kết ngoài, gõ URL, bookmark, trình duyệt ẩn referrer)
 *     -> chuỗi được đặt lại, nút luôn quay về TRANG CHỦ, bất kể trang đó là trang con nào.
 *  3. Chính việc bấm nút quay lại không được tính là "đi tới" một trang mới. Khi bấm, script ghi một
 *     cờ ngắn hạn; trang đích đọc cờ này và chỉ lùi chuỗi, không thêm trang vừa rời vào chuỗi
 *     (đây là chỗ trước đây gây vòng lặp Lyra <-> Chín Đại Lục).
 * Trang chủ cũng nạp script này (không có nút) để chuỗi luôn được đặt lại về trang chủ.
 */
(function () {
  var btn = document.getElementById('mastBack');
  if (!document.currentScript) return;

  var root = document.documentElement;
  var base;
  try { base = new URL('../', document.currentScript.src); } catch (e) { return; }

  var PAGES = {
    home: {
      path: '',
      vi: 'Trang chủ', en: 'Home',
      fullVi: 'Trang chủ ruii9326', fullEn: 'ruii9326 home'
    },
    world: {
      path: 'theworldofninecontinents/',
      vi: 'Chín Đại Lục', en: 'Nine Continents',
      fullVi: 'Hồ sơ Chín Đại Lục', fullEn: 'Nine Continents lore'
    },
    lyra: {
      path: 'theworldofninecontinents/stories/lyra/',
      vi: 'Lyra', en: 'Lyra',
      fullVi: 'Hành Trình Của Lyra', fullEn: 'The Journey of Lyra'
    },
    silicon: {
      path: 'truyen-ngan/ky-nguyen-silicon/',
      vi: 'Kỷ Nguyên Silicon', en: 'The Silicon Age',
      fullVi: 'Kỷ Nguyên Silicon', fullEn: 'The Silicon Age'
    },
    islands: {
      path: 'truyen-ngan/nhung-hon-dao-bang-muc-in/',
      vi: 'Hòn đảo mực in', en: 'Islands of Ink',
      fullVi: 'Những hòn đảo bằng mực in', fullEn: 'Islands Made of Ink'
    },
    death: {
      path: 'truyen-ngan/tat-ca-chung-ta-deu-dang-tien-ve-phia-cai-chet-tat-yeu/',
      vi: 'Cái chết tất yếu', en: 'Inevitable Death',
      fullVi: 'Tất cả chúng ta đều đang tiến về phía cái chết tất yếu',
      fullEn: 'We Are All Moving Toward Inevitable Death'
    },
    lighthouse: {
      path: 'truyen-ngan/ngon-hai-dang-cuoi-cung/',
      vi: 'Ngọn hải đăng', en: 'The Lighthouse',
      fullVi: 'Ngọn hải đăng cuối cùng', fullEn: 'The Last Lighthouse'
    }
  };

  function keyFor(loc) {
    var rel = loc.pathname;
    if (rel.indexOf(base.pathname) !== 0) return null;
    rel = rel.slice(base.pathname.length).replace(/index\.html$/, '');
    if (rel && rel.charAt(rel.length - 1) !== '/') rel += '/';
    for (var k in PAGES) {
      if (PAGES[k].path === rel) return k;
    }
    return null;
  }

  var TRAIL = 'ruii9326-trail';
  function readTrail() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TRAIL) || '[]');
      return Array.isArray(t) ? t.filter(function (k) { return PAGES[k]; }) : [];
    } catch (e) { return []; }
  }
  function saveTrail(t) { try { sessionStorage.setItem(TRAIL, JSON.stringify(t)); } catch (e) {} }

  // Cờ "vừa bấm nút quay lại": { to: trang đích, t: thời điểm bấm }.
  var BACK_FLAG = 'ruii9326-back';
  var BACK_FLAG_TTL = 15000;
  function setBackFlag(to) {
    try { sessionStorage.setItem(BACK_FLAG, JSON.stringify({ to: to, t: Date.now() })); } catch (e) {}
  }
  // Đọc rồi xóa ngay; chỉ hợp lệ nếu đúng trang đích và còn mới.
  function takeBackFlag(current) {
    try {
      var raw = sessionStorage.getItem(BACK_FLAG);
      if (raw === null) return false;
      sessionStorage.removeItem(BACK_FLAG);
      var f = JSON.parse(raw);
      return !!f && f.to === current && Date.now() - f.t >= 0 && Date.now() - f.t < BACK_FLAG_TTL;
    } catch (e) { return false; }
  }

  // 'navigate' | 'reload' | 'back_forward' | 'prerender' (mặc định 'navigate' nếu trình duyệt không hỗ trợ).
  function navType() {
    try {
      var e = performance.getEntriesByType('navigation')[0];
      if (e && e.type) return e.type;
    } catch (err) {}
    return 'navigate';
  }

  var current = keyFor(location);
  if (!current) return;

  var ref = null;
  try {
    if (document.referrer) {
      var r = new URL(document.referrer);
      if (r.origin === location.origin) ref = keyFor(r);
    }
  } catch (e) {}

  var returned = takeBackFlag(current);   // vừa đến đây bằng nút quay lại của trang khác
  var type = navType();
  // Vào từ bên ngoài: mở mới (không phải tải lại / tiến-lùi của trình duyệt) mà không có trang trước
  // thuộc site này.
  var external = !ref && type !== 'reload' && type !== 'back_forward';

  var trail = readTrail();
  var at = trail.indexOf(current);

  if (returned) {
    // Quay lại bằng nút: chỉ lùi chuỗi, không thêm trang vừa rời đi.
    trail = at >= 0 ? trail.slice(0, at + 1) : [current];
  } else if (external) {
    // Vào từ ngoài: bỏ chuỗi cũ của tab, nút sẽ quay về trang chủ.
    trail = [current];
  } else if (at >= 0) {
    // Đã từng ghé trang này trong chuỗi: quay về đúng vị trí đó, bỏ các trang phía sau.
    trail = trail.slice(0, at + 1);
  } else if (ref && ref !== current) {
    if (trail.length && trail[trail.length - 1] === ref) trail.push(current);
    else trail = [ref, current];
  } else {
    trail = [current];
  }
  saveTrail(trail);

  if (!btn) return;

  // Không biết trang trước (vào từ ngoài, v.v.) thì luôn về trang chủ.
  var from = trail.length > 1 ? trail[trail.length - 2] : 'home';
  if (!PAGES[from] || from === current) from = 'home';

  function render() {
    var lang = root.lang === 'en' ? 'en' : 'vi';
    var p = PAGES[from];
    var full = lang === 'en' ? p.fullEn : p.fullVi;
    var aria = (lang === 'en' ? 'Back to ' : 'Quay lại ') + full;

    btn.href = new URL(p.path, base).href;
    btn.setAttribute('aria-label', aria);
    btn.setAttribute('data-aria-vi', 'Quay lại ' + p.fullVi);
    btn.setAttribute('data-aria-en', 'Back to ' + p.fullEn);
    btn.title = full;

    var label = btn.querySelector('[data-back-label]');
    if (label) {
      label.setAttribute('data-vi', p.vi);
      label.setAttribute('data-en', p.en);
      label.textContent = lang === 'en' ? p.en : p.vi;
    }
  }

  render();

  // Bấm nút (chuột trái, không phím bổ trợ) = đang quay lại, không phải đi tới.
  btn.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    setBackFlag(from);
  });

  if (window.MutationObserver) {
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
})();
