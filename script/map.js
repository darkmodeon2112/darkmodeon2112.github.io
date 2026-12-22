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
      vi: 'Trên tấm hải đồ mực cũ này là những miền đất thần thoại và mảnh ký ức mình từng đi qua. Chạm vào từng bến dừng để tiếp bước hành trình.',
      en: 'Upon this ink-worn chart lie the mythic realms and quiet memories I have walked through. Tap any waystation to continue the journey.'
    },
    here: { vi: 'Bạn đang dừng chân nơi đây', en: 'You are here' },
    motto: {
      vi: 'Dẫu lạc bước giữa sương mù, tấm bản đồ này vẫn lặng lẽ chỉ lối về.',
      en: 'Even if you stray into the mist, this chart stays quietly at hand.'
    },
    close: { vi: 'Đóng bản đồ', en: 'Close the map' }
  };

  var MAP = {
    path: '', vi: 'Trang chủ', en: 'Home',
    noteVi: 'Ngưỡng cửa cõi viết, nơi mọi ngọn đèn cùng thắp sáng.',
    noteEn: 'The threshold of the writing realm, where every lantern is lit.',
    children: [
      {
        path: 'theworldofninecontinents/',
        vi: 'The World of Nine Continents', en: 'The World of Nine Continents',
        noteVi: 'Biên niên sử chín đại lục, bảy chủng tộc và hơi thở tuần hoàn của đất trời.',
        noteEn: 'Chronicle of nine continents, seven races, and the breathing cycle of earth and sky.',
        children: [
          {
            path: 'theworldofninecontinents/hanh-trinh-cua-lyra/',
            vi: 'Hành Trình Của Lyra', en: 'The Journey of Lyra',
            noteVi: 'Khúc dạo đầu 18 chương theo dấu chân cô gái mồ côi và chú cún Pippi.',
            noteEn: 'An 18-chapter overture following an orphan girl and her pup, Pippi.',
            children: [
              {
                path: 'theworldofninecontinents/hanh-trinh-cua-lyra/doc/',
                vi: 'Theo chân Lyra', en: 'Follow Lyra',
                noteVi: 'Mở trang bản thảo, đi trọn 18 chương từ đêm mưa Oakhaven.',
                noteEn: 'Open the manuscript and walk all 18 chapters from Oakhaven’s rain.'
              }
            ]
          }
        ]
      },
      {
        path: 'thesowerscycle/',
        vi: 'Vòng Tuần Hoàn Người Gieo Hạt', en: 'The Sower’s Cycle',
        noteVi: 'Bộ ba tiểu thuyết hậu tận thế nối từ tro tàn làng Gò Sen đến Cánh Cổng Nam Cực.',
        noteEn: 'A post-apocalyptic trilogy from the ashes of Gò Sen village to the Antarctic Gate.',
        children: [
          {
            path: 'thesowerscycle/khuc-ca-hy-vong/',
            vi: 'Quyển I · Khúc Ca Hy Vọng', en: 'Volume I · Anthem of Hope',
            noteVi: 'Mục lục 6 phần, 12 tập, 28 chương và 4 chương phụ — năm 2054.',
            noteEn: 'Contents for 6 parts, 12 books, 28 chapters, and 4 interludes — 2054.',
            children: [
              {
                path: 'thesowerscycle/khuc-ca-hy-vong/doc/',
                vi: 'Đọc Khúc Ca Hy Vọng', en: 'Read Anthem of Hope',
                noteVi: 'Mở trang bản thảo, đọc trọn 32 chương Quyển I.',
                noteEn: 'Open the manuscript and read all 32 chapters of Volume I.'
              }
            ]
          },
          {
            path: 'thesowerscycle/khuc-ai-ca-cho-nhung-ke-vo-danh/',
            vi: 'Quyển II · Khúc Ai Ca Cho Những Kẻ Vô Danh', en: 'Volume II · Threnody of the Nameless',
            noteVi: 'Mục lục 5 phần, 14 tập, 34 chương — mười ba năm sau Cánh Cổng.',
            noteEn: 'Contents for 5 parts, 14 books, and 34 chapters — thirteen years after the Gate.',
            children: [
              {
                path: 'thesowerscycle/khuc-ai-ca-cho-nhung-ke-vo-danh/doc/',
                vi: 'Đọc Khúc Ai Ca Cho Những Kẻ Vô Danh', en: 'Read Threnody of the Nameless',
                noteVi: 'Mở trang bản thảo, đọc trọn 34 chương Quyển II.',
                noteEn: 'Open the manuscript and read all 34 chapters of Volume II.'
              }
            ]
          }
        ]
      },
      {
        path: 'truyen-ngan/',
        vi: 'Truyện ngắn', en: 'Short Stories',
        noteVi: 'Bốn lát cắt trầm lắng về ký ức, ly biệt và kiếp người hữu hạn.',
        noteEn: 'Four quiet fragments of memory, parting, and finite mortal lives.',
        children: [
          {
            path: 'truyen-ngan/ky-nguyen-silicon/',
            vi: 'Kỷ Nguyên Silicon', en: 'The Silicon Age',
            noteVi: 'Bốn năm nhân loại đánh thức ngọn lửa silicon từ một khung chữ trắng.',
            noteEn: 'Four years of waking a silicon flame from a blank white window.'
          },
          {
            path: 'truyen-ngan/nhung-hon-dao-bang-muc-in/',
            vi: 'Những hòn đảo bằng mực in', en: 'Islands Made of Ink',
            noteVi: 'Những vùng đất chưa từng hiện hữu mà hải đồ xưa vẽ suốt nhiều thế kỷ.',
            noteEn: 'Phantom shores drawn on sea charts across centuries of longing.'
          },
          {
            path: 'truyen-ngan/tat-ca-chung-ta-deu-dang-tien-ve-phia-cai-chet-tat-yeu/',
            vi: 'Tất cả chúng ta đều đang tiến về phía cái chết tất yếu',
            en: 'We Are All Moving Toward Inevitable Death',
            noteVi: 'Mười lăm mảnh vỡ phận người soi bóng trên một chuyến tàu đêm.',
            noteEn: 'Fifteen finite souls mirroring one another aboard a night train.'
          },
          {
            path: 'truyen-ngan/ngon-hai-dang-cuoi-cung/',
            vi: 'Ngọn hải đăng cuối cùng', en: 'The Last Lighthouse',
            noteVi: 'Cơn bão số Chín, một ngọn đèn cũ và bước chân người con trở về.',
            noteEn: 'Typhoon Nine, an old lamp, and a child returning through the storm.'
          }
        ]
      },
      {
        path: 'tac-gia/',
        vi: 'Tác giả', en: 'The Author',
        noteVi: 'Đôi dòng tự bạch và cuốn nhật ký của người ngồi chép chữ.',
        noteEn: 'A quiet self-portrait and the chronicler’s writing log.'
      },
      {
        path: 'am-nhac/',
        vi: 'Âm nhạc', en: 'Music',
        noteVi: 'Mười khúc nhạc lặng lẽ đồng hành cùng những trang biên niên.',
        noteEn: 'Ten melodies traveling quietly alongside the chronicle pages.'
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
  var eyebrow = text('p', 'map-eyebrow', { vi: 'Nguyễn Duy Anh', en: 'Nguyen Duy Anh' });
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
    if (window.SITE) {
      if (typeof window.SITE.closeSettingsMenu === 'function') window.SITE.closeSettingsMenu();
      if (typeof window.SITE.closeMusicMenu === 'function') window.SITE.closeMusicMenu();
      if (typeof window.SITE.closeDisplayPopover === 'function') window.SITE.closeDisplayPopover();
      if (typeof window.SITE.closeTocDrawer === 'function') window.SITE.closeTocDrawer();
    }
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

  window.SITE = window.SITE || {};
  window.SITE.closeMapDrawer = function () { close(false); };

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
