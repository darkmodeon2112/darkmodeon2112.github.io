/* Nút quay lại.
 * Mỗi trang có đúng một "trang cha" cố định, không phụ thuộc người đọc đến từ đâu:
 *   - Các trang chủ con (Tác giả, Chín Đại Lục, Hành Trình Của Lyra, Truyện ngắn) -> Trang chủ chính.
 *   - Trang đọc Lyra -> trang chủ con Hành Trình Của Lyra.
 *   - Các trang đọc truyện ngắn -> trang chủ con Truyện ngắn.
 * Nhờ vậy không còn liên kết chéo giữa các trang và không bao giờ có vòng lặp quay lại.
 */
(function () {
  var btn = document.getElementById('mastBack');
  if (!btn || !document.currentScript) return;

  var root = document.documentElement;
  var base;
  try { base = new URL('../', document.currentScript.src); } catch (e) { return; }

  var PAGES = {
    home: {
      path: '', parent: null,
      vi: 'Trang chủ', en: 'Home',
      fullVi: 'Trang chủ ruii9326', fullEn: 'ruii9326 home'
    },
    author: {
      path: 'tac-gia/', parent: 'home',
      vi: 'Tác giả', en: 'Author',
      fullVi: 'Trang Tác giả', fullEn: 'The author'
    },
    world: {
      path: 'theworldofninecontinents/', parent: 'home',
      vi: 'Chín Đại Lục', en: 'Nine Continents',
      fullVi: 'Hồ sơ Chín Đại Lục', fullEn: 'Nine Continents lore'
    },
    lyra: {
      path: 'hanh-trinh-cua-lyra/', parent: 'home',
      vi: 'Tiền truyện Lyra', en: 'Lyra prequel',
      fullVi: 'Giới thiệu Hành Trình Của Lyra', fullEn: 'About The Journey of Lyra'
    },
    stories: {
      path: 'truyen-ngan/', parent: 'home',
      vi: 'Truyện ngắn', en: 'Short Stories',
      fullVi: 'Danh sách truyện ngắn', fullEn: 'Short stories'
    },
    lyraReader: {
      path: 'theworldofninecontinents/stories/lyra/', parent: 'lyra'
    },
    silicon: { path: 'truyen-ngan/ky-nguyen-silicon/', parent: 'stories' },
    islands: { path: 'truyen-ngan/nhung-hon-dao-bang-muc-in/', parent: 'stories' },
    death: { path: 'truyen-ngan/tat-ca-chung-ta-deu-dang-tien-ve-phia-cai-chet-tat-yeu/', parent: 'stories' },
    lighthouse: { path: 'truyen-ngan/ngon-hai-dang-cuoi-cung/', parent: 'stories' }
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

  var current = keyFor(location);
  var from = (current && PAGES[current] && PAGES[current].parent) || 'home';
  var p = PAGES[from];

  function render() {
    var lang = root.lang === 'en' ? 'en' : 'vi';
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

  if (window.MutationObserver) {
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
})();
