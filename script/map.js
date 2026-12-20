/* Bản đồ cõi viết (nút có biểu tượng la bàn) dùng chung cho mọi trang.
 *
 * Muốn thêm một trang vào bản đồ: thêm một dòng vào MAP bên dưới, không cần sửa HTML.
 *   path      đường dẫn tính từ gốc site ('' là trang chủ, thư mục kết thúc bằng '/')
 *   vi / en   tên hiển thị
 *   noteVi / noteEn   một dòng giới thiệu
 *   children  các trang con (nếu có)
 * Trang đang mở được tự nhận ra từ địa chỉ; trang nào không có trong MAP thì bản đồ vẫn mở bình thường.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  var btn = document.getElementById('mapToggleBtn');
  if (!script || !btn) return;

  var root = document.documentElement;
  var base;
  try { base = new URL('../', script.src); } catch (e) { return; }

  var COPY = {
    title: { vi: 'Bản đồ cõi viết', en: 'Map of the Writing Realm' },
    intro: {
      vi: 'Nơi đây lưu giữ vài mảnh ký ức cũ và những cõi mộng đi qua con chữ. Chạm vào từng điểm dừng để khám phá hành trình.',
      en: 'Here I keep a few old memories and the dreamlands that passed through words. Tap each stop to explore the journey.'
    },
    here: { vi: 'Bạn đang ở đây', en: 'You are here' },
    motto: {
      vi: 'Lạc đường cũng không sao, bản đồ vẫn ở đây.',
      en: 'Getting lost is fine. The map stays right here.'
    },
    close: { vi: 'Đóng bản đồ', en: 'Close the map' }
  };

  var MAP = {
    path: '', vi: 'Trang chủ', en: 'Home',
    noteVi: 'Nơi mình để lại mọi thứ đã viết.',
    noteEn: 'Where I keep everything I’ve written.',
    children: [
      {
        path: 'theworldofninecontinents/',
        vi: 'The World of Nine Continents', en: 'The World of Nine Continents',
        noteVi: 'Chín đại lục, ma pháp và những tộc người sống ở đó.',
        noteEn: 'Nine continents, magic, and the peoples who live there.',
        children: [
          {
            path: 'hanh-trinh-cua-lyra/',
            vi: 'Hành Trình Của Lyra', en: 'The Journey of Lyra',
            noteVi: 'Khúc dạo đầu 18 chương về cô gái mồ côi và chú cún Pippi.',
            noteEn: 'An 18-chapter prequel about an orphan girl and her pup, Pippi.',
            children: [
              {
                path: 'theworldofninecontinents/stories/lyra/',
                vi: 'Theo chân Lyra', en: 'Follow Lyra',
                noteVi: 'Đọc từ chương 1 đến chương 18.',
                noteEn: 'Read chapters 1 to 18.'
              }
            ]
          }
        ]
      },
      {
        path: 'truyen-ngan/',
        vi: 'Truyện ngắn', en: 'Short Stories',
        noteVi: 'Bốn truyện về gia đình, ly biệt và những đời người hữu hạn.',
        noteEn: 'Four stories about family, parting, and finite lives.',
        children: [
          {
            path: 'truyen-ngan/ky-nguyen-silicon/',
            vi: 'Kỷ Nguyên Silicon', en: 'The Silicon Age',
            noteVi: 'Cuộc chạy đua AI bốn năm, bắt đầu từ một khung chat trắng.',
            noteEn: 'Four years of the AI race, starting from a blank chat box.'
          },
          {
            path: 'truyen-ngan/nhung-hon-dao-bang-muc-in/',
            vi: 'Những hòn đảo bằng mực in', en: 'Islands Made of Ink',
            noteVi: 'Những hòn đảo chưa từng có mà hải đồ vẽ suốt nhiều thế kỷ.',
            noteEn: 'Islands that never existed, drawn on sea charts for centuries.'
          },
          {
            path: 'truyen-ngan/tat-ca-chung-ta-deu-dang-tien-ve-phia-cai-chet-tat-yeu/',
            vi: 'Tất cả chúng ta đều đang tiến về phía cái chết tất yếu',
            en: 'We Are All Moving Toward Inevitable Death',
            noteVi: 'Mười lăm mảnh đời trên một chuyến tàu đêm.',
            noteEn: 'Fifteen lives on a night train.'
          },
          {
            path: 'truyen-ngan/ngon-hai-dang-cuoi-cung/',
            vi: 'Ngọn hải đăng cuối cùng', en: 'The Last Lighthouse',
            noteVi: 'Bão số Chín, một ngọn đèn cũ và người con trở về.',
            noteEn: 'Typhoon Nine, an old lamp, and the child who comes home.'
          }
        ]
      },
      {
        path: 'tac-gia/',
        vi: 'Tác giả', en: 'The author',
        noteVi: 'Tiểu sử và nhật ký sáng tác.',
        noteEn: 'Biography and writing log.'
      },
      {
        path: 'am-nhac/',
        vi: 'Âm nhạc', en: 'Music',
        noteVi: 'Mười khúc nhạc đi cùng các trang viết.',
        noteEn: 'Ten pieces of music that travel with the writing.'
      }
    ]
  };

  /* ---------- Nhận ra trang đang mở ---------- */
  function currentPath() {
    var rel = location.pathname;
    if (rel.indexOf(base.pathname) !== 0) return null;
    rel = rel.slice(base.pathname.length).replace(/index\.html$/, '');
    if (rel && rel.charAt(rel.length - 1) !== '/') rel += '/';
    return rel;
  }
  var here = currentPath();

  /* ---------- Dựng ngăn bản đồ ---------- */
  var bindings = [];

  function text(tag, cls, copy) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    bindings.push({ el: node, vi: copy.vi, en: copy.en });
    return node;
  }

  function stop(node) {
    var li = document.createElement('li');
    var isHere = here !== null && node.path.split('#')[0] === here && node.path.indexOf('#') === -1;
    var a = document.createElement('a');
    a.className = 'map-link' + (node.children ? ' map-link--hub' : '');
    a.href = new URL(node.path, base).href;

    var dot = document.createElement('span');
    dot.className = 'map-dot';
    dot.setAttribute('aria-hidden', 'true');
    a.appendChild(dot);

    var body = document.createElement('span');
    body.className = 'map-text';
    body.appendChild(text('span', 'map-name', { vi: node.vi, en: node.en }));
    if (node.noteVi) body.appendChild(text('span', 'map-note', { vi: node.noteVi, en: node.noteEn }));
    if (isHere) {
      a.setAttribute('aria-current', 'page');
      li.className = 'is-here';
      body.appendChild(text('span', 'map-here', COPY.here));
    }
    a.appendChild(body);
    li.appendChild(a);

    if (node.children) {
      var ol = document.createElement('ol');
      node.children.forEach(function (child) { ol.appendChild(stop(child)); });
      li.appendChild(ol);
    }
    return li;
  }

  var backdrop = document.createElement('div');
  backdrop.className = 'map-backdrop';
  backdrop.id = 'mapBackdrop';
  backdrop.hidden = true;

  var drawer = document.createElement('aside');
  drawer.className = 'map-drawer';
  drawer.id = 'mapDrawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'mapTitle');
  drawer.setAttribute('aria-hidden', 'true');

  var head = document.createElement('div');
  head.className = 'map-head';
  var headText = document.createElement('div');
  var eyebrow = document.createElement('p');
  eyebrow.className = 'map-eyebrow';
  eyebrow.textContent = 'ruii9326';
  var title = text('h2', 'map-title', COPY.title);
  title.id = 'mapTitle';
  headText.appendChild(eyebrow);
  headText.appendChild(title);

  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'map-close';
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  head.appendChild(headText);
  head.appendChild(closeBtn);

  var scroller = document.createElement('div');
  scroller.className = 'map-body';
  scroller.appendChild(text('p', 'map-intro', COPY.intro));
  var route = document.createElement('ol');
  route.className = 'map-route';
  route.appendChild(stop(MAP));
  scroller.appendChild(route);

  drawer.appendChild(head);
  drawer.appendChild(scroller);
  drawer.appendChild(text('p', 'map-motto', COPY.motto));

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  /* Đường đã đi: tô vàng từ trang chủ tới chỗ bạn đang đứng. */
  var current = route.querySelector('li.is-here');
  if (current) {
    for (var li = current; li && li !== route; li = li.parentElement && li.parentElement.closest('li')) {
      li.classList.add('is-trail');
      for (var prev = li.previousElementSibling; prev; prev = prev.previousElementSibling) {
        prev.classList.add('is-pass');
      }
    }
  }

  /* ---------- Ngôn ngữ ---------- */
  function paint() {
    var lang = root.lang === 'en' ? 'en' : 'vi';
    bindings.forEach(function (b) {
      var value = lang === 'en' ? b.en : b.vi;
      if (b.el.textContent !== value) b.el.textContent = value;
    });
    closeBtn.setAttribute('aria-label', COPY.close[lang]);
    btn.title = COPY.title[lang];
    btn.setAttribute('aria-label', COPY.title[lang]); /* khi nút chỉ còn biểu tượng (màn hình rất hẹp) */
  }
  paint();
  if (window.MutationObserver) {
    new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }

  /* ---------- Mở / đóng ---------- */
  var isOpen = false;
  var lastFocus = null;

  function open() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    if (current) {
      var r = current.firstElementChild.getBoundingClientRect();
      var b = scroller.getBoundingClientRect();
      scroller.scrollTop += (r.top - b.top) - (b.height - r.height) / 2;
    }
    closeBtn.focus({ preventScroll: true });
  }

  function close(restoreFocus) {
    if (!isOpen) return;
    isOpen = false;
    backdrop.hidden = true;
    drawer.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  window.RUII9326 = window.RUII9326 || {};
  window.RUII9326.closeMapDrawer = function () { close(false); };

  btn.addEventListener('click', function () { if (isOpen) close(true); else open(); });
  closeBtn.addEventListener('click', function () { close(true); });
  backdrop.addEventListener('click', function () { close(true); });

  drawer.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.map-link');
    if (!a) return;
    if (a.getAttribute('aria-current') === 'page') {
      e.preventDefault();
      close(true);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      var items = drawer.querySelectorAll('a[href], button');
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Quay lại từ bộ nhớ đệm của trình duyệt: đừng để ngăn bản đồ mở sẵn. */
  window.addEventListener('pageshow', function (e) { if (e.persisted) close(false); });
})();
