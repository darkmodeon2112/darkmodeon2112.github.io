/* Điều hướng, cài đặt đọc và nhạc nền. Mỗi trang khai báo cấu hình trong window.SITE_PAGE. */

(function () {
  var page = window.SITE_PAGE || {};
  var root = document.documentElement;

  var langListeners = [];
  var closeSettingsMenu = null;
  var closeMusicMenu = null;
  window.SITE = window.SITE || {};

  // ===== CẤU HÌNH DANH SÁCH NHẠC =====
  // Phân loại nhạc. Muốn thêm loại mới: khai báo ở đây rồi gắn collection cho bài hát.
  var MUSIC_COLLECTIONS = {
    'lyra-prequel-ost': {
      tagVi: 'OST · Tiền truyện Lyra',
      tagEn: 'OST · Lyra Prequel',
      album: 'The Journey of Lyra (Original Soundtrack)'
    },
    'other-timeline': {
      tagVi: 'Dòng thời gian khác',
      tagEn: 'Another timeline',
      album: 'Nguyễn Duy Anh - Truyện ngắn',
      albumEn: 'Nguyen Duy Anh - Short Stories'
    }
  };

  var OST_KEY = 'lyra-prequel-ost';
  var OTHER_KEY = 'other-timeline';
  var READ_TAG_VI = 'Khuyên dùng khi đọc truyện';
  var READ_TAG_EN = 'Recommended for reading';

  // read = true: bài được khuyên mở khi đọc truyện (hiện nhãn ở cả đĩa nhạc lẫn hộp nhạc).
  function makeTrack(id, title, duration, collection, read) {
    return { id: id, title: title, authorVi: 'Nguyễn Duy Anh', authorEn: 'Nguyen Duy Anh', duration: duration, file: 'audio/' + id + '.mp3', collection: collection || null, read: !!read };
  }

  var OST = OST_KEY;
  var T = {
    valoria: makeTrack('gate-of-valoria', 'Gate of Valoria', '2:15', OST),
    aurora: makeTrack('aurora-over-the-city', 'Aurora Over the City', '3:39', OST, true),
    horizon: makeTrack('beyond-the-pale-horizon', 'Beyond the Pale Horizon', '3:52', OST, true),
    blade: makeTrack('blade-of-the-fallen-star', 'Blade of the Fallen Star', '3:30', OST),
    opus: makeTrack('opus-of-the-ancients', 'Opus of the Ancients', '2:04', OST),
    cham: makeTrack('winds-of-vijaya', 'Winds of Vijaya', '3:32', OST),
    zero: makeTrack('zero-horizon', 'Zero Horizon', '2:13', OST),
    elegy: makeTrack('elegy-of-the-last-century', 'Elegy of the Last Century', '2:43', OST),
    // Nhạc của các trang đọc: thuộc những dòng thời gian khác, không phải OST tiền truyện.
    opera: makeTrack('lanterns-in-the-deep-night', 'Lanterns in the Deep Night', '2:53', OTHER_KEY, true),
    table: makeTrack('the-chroniclers-quill', 'The Chronicler’s Quill', '2:08', OTHER_KEY, true)
  };

  var MUSIC_GROUPS = {
    // Trang chủ và trang Chín Đại Lục dùng chung một bảng nhạc.
    main: {
      labelVi: 'Tuyển tập',
      labelEn: 'Collection',
      tracks: [T.blade, T.elegy, T.cham, T.opus, T.valoria, T.zero, T.horizon, T.aurora, T.opera, T.table]
    },
    stories: {
      labelVi: 'Truyện ngắn',
      labelEn: 'Short Stories',
      tracks: [T.opera, T.table]
    }
  };

  function resolveMusicGroupKey() {
    if (page.musicGroup && MUSIC_GROUPS[page.musicGroup]) return page.musicGroup;
    var p = (window.location.pathname || '').toLowerCase();
    if (p.indexOf('/truyen-ngan/') !== -1 || p.indexOf('/doc/') !== -1 || p.indexOf('/stories/') !== -1) return 'stories';
    return 'main';
  }

  function resolveAudioBase() {
    if (typeof page.audioBase === 'string') return page.audioBase;
    var scripts = document.querySelectorAll('script[src*="script/site.js"]');
    if (scripts.length) {
      var src = scripts[scripts.length - 1].getAttribute('src') || '';
      return src.replace(/script\/site\.js.*$/, '');
    }
    return '';
  }

  var musicGroupKey = resolveMusicGroupKey();
  var musicGroup = MUSIC_GROUPS[musicGroupKey] || MUSIC_GROUPS.main;
  var musicLabelVi = page.musicLabelVi || musicGroup.labelVi;
  var musicLabelEn = page.musicLabelEn || musicGroup.labelEn;
  var audioBase = resolveAudioBase();

  var ICON_BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';

  // Nhãn của một bài: dòng nhạc (OST / dòng thời gian khác) và nhãn khuyên đọc. Dữ liệu chung với đĩa nhạc.
  function trackTags(track) {
    var out = '';
    var c = MUSIC_COLLECTIONS[track.collection];
    if (c) out += '<span class="music-track__tag" data-i18n data-vi="' + c.tagVi + '" data-en="' + c.tagEn + '">' + c.tagVi + '</span>';
    if (track.read) {
      out += '<span class="music-track__tag music-track__tag--read">' + ICON_BOOK +
        '<span data-i18n data-vi="' + READ_TAG_VI + '" data-en="' + READ_TAG_EN + '">' + READ_TAG_VI + '</span></span>';
    }
    return out;
  }

  // Bốn chế độ phát, đổi vòng quanh bằng một nút duy nhất: Lần lượt → Vòng lặp → Lặp 1 bài → Ngẫu nhiên → Lần lượt.
  // Lần lượt là mặc định: phát hết danh sách thì dừng.
  // Biểu tượng kiểu Material (đặc, nét tròn), tô theo màu chữ của nút.
  var MODES = ['off', 'all', 'one', 'shuffle'];
  var MODE_INFO = {
    off: {
      vi: '', en: '', // chế độ mặc định: không có tên
      icon: '<path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>',
      slashed: true
    },
    all: {
      vi: 'Vòng lặp', en: 'Loop',
      icon: '<path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>'
    },
    one: {
      vi: 'Lặp 1 bài', en: 'Repeat 1',
      icon: '<path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z"/>'
    },
    shuffle: {
      vi: 'Ngẫu nhiên', en: 'Shuffle',
      icon: '<path d="M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/>'
    }
  };

  // uid: mã riêng cho lớp che của biểu tượng gạch chéo (mỗi nơi hiển thị một mã khác nhau).
  function modeSvg(mode, uid) {
    var m = MODE_INFO[mode];
    if (m.slashed) {
      // Vòng lặp bị gạch một đường chéo, chừa khe hở quanh nét gạch cho dễ nhìn.
      return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<defs><mask id="' + uid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">' +
          '<rect width="24" height="24" fill="#fff"/>' +
          '<path d="M2.5 1.5 21.5 22.5" fill="none" stroke="#000" stroke-width="4.2"/>' +
        '</mask></defs>' +
        '<g mask="url(#' + uid + ')">' + m.icon + '</g>' +
        '<path d="M4 3.2 20 20.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + m.icon + '</svg>';
  }

  // Cú bấm có nằm trong phần tử el không? Dùng đường đi của sự kiện được ghi lại lúc bấm, vì khi bấm
  // các nút tự thay biểu tượng bên trong (chế độ phát, tắt tiếng...) thì phần tử vừa được bấm đã bị gỡ
  // khỏi trang trước khi tới bộ lắng nghe "bấm ra ngoài", và el.contains(e.target) sẽ sai.
  function clickedInside(e, el) {
    if (!el) return false;
    var path = typeof e.composedPath === 'function' ? e.composedPath() : null;
    if (path && path.length) return path.indexOf(el) !== -1;
    return !!(e.target && el.contains(e.target));
  }

  // Lời gợi ý của nút chế độ; chế độ Lần lượt không có tên nên chỉ nói chung là "chế độ phát".
  function modeTip(mode, lang) {
    var en = lang === 'en';
    var m = MODE_INFO[mode];
    var name = en ? m.en : m.vi;
    return (en ? 'Play mode' : 'Chế độ phát') + (name ? ': ' + name : '') + (en ? '. Tap to change.' : '. Bấm để đổi.');
  }

  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>';
  var ICON_SOUND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
  var ICON_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>';

  // Gắn trình phát nhạc vào thanh công cụ trước khi áp dụng ngôn ngữ.
  (function mountMusicDock() {
    var tools = document.getElementById('mastTools');
    if (document.getElementById('musicDock') || !tools) return;
    var dock = document.createElement('div');
    dock.className = 'music-dock';
    dock.id = 'musicDock';
    dock.innerHTML =
      '<div class="music-popover" id="musicPopover" role="dialog" aria-label="Danh sách nhạc nền" data-aria-vi="Danh sách nhạc nền" data-aria-en="Background music playlist">' +
        '<div class="music-popover__head">' +
          '<div>' +
            '<p class="music-popover__eyebrow" data-i18n data-vi="Nhạc nền" data-en="Soundtrack">Nhạc nền</p>' +
            '<p class="music-popover__section" id="musicSectionLabel" data-i18n data-vi="' + musicLabelVi + '" data-en="' + musicLabelEn + '">' + musicLabelVi + '</p>' +
          '</div>' +
          '<span class="music-badge" id="musicBadge">' +
            '<span class="music-badge__dot" aria-hidden="true"></span>' +
            '<span id="musicBadgeText">Tắt</span>' +
          '</span>' +
        '</div>' +
        '<div class="music-controls">' +
          '<button class="music-ctrl-btn music-ctrl-btn--round" type="button" id="musicMuteBtn" aria-pressed="false" aria-label="Tắt tiếng">' + ICON_SOUND + '</button>' +
          '<button class="music-ctrl-btn music-ctrl-btn--round" type="button" id="musicPrevBtn" aria-label="Bài trước" data-aria-vi="Bài trước" data-aria-en="Previous track">' + ICON_PREV + '</button>' +
          '<button class="music-ctrl-btn" type="button" id="musicPlayBtn" aria-pressed="false">' +
            '<span class="music-ctrl-btn__icon" id="musicPlayIcon" aria-hidden="true"></span>' +
            '<span id="musicPlayText">Phát</span>' +
          '</button>' +
          '<button class="music-ctrl-btn music-ctrl-btn--round" type="button" id="musicNextBtn" aria-label="Bài sau" data-aria-vi="Bài sau" data-aria-en="Next track">' + ICON_NEXT + '</button>' +
          '<button class="music-ctrl-btn music-ctrl-btn--round music-mode-btn" type="button" id="musicModeBtn" data-mode-now="off">' +
            '<span class="music-mode-btn__icon" aria-hidden="true">' + modeSvg('off', 'mmPop') + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="music-progress">' +
          '<div class="music-progress__bar" id="musicProgressTrack" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Tiến độ phát" data-aria-vi="Tiến độ phát" data-aria-en="Playback progress">' +
            '<span class="music-progress__fill" id="musicProgressFill"></span>' +
          '</div>' +
          '<div class="music-progress__times">' +
            '<span id="musicTimeNow">0:00</span>' +
            '<span id="musicTimeTotal">' + musicGroup.tracks[0].duration + '</span>' +
          '</div>' +
        '</div>' +
        '<ul class="music-list" id="musicList" aria-label="Danh sách bài hát" data-aria-vi="Danh sách bài hát" data-aria-en="Track list">' +
          musicGroup.tracks.map(function (t, idx) {
            var num = (idx + 1 < 10 ? '0' : '') + (idx + 1);
            return (
              '<li>' +
                '<button class="music-track" type="button" data-track-idx="' + idx + '">' +
                  '<span class="music-track__idx" aria-hidden="true">' +
                    '<span class="music-track__num">' + num + '</span>' +
                    '<span class="music-track__bars"><i></i><i></i><i></i></span>' +
                  '</span>' +
                  '<span class="music-track__info">' +
                    '<span class="music-track__title">' + t.title + '</span>' +
                    '<span class="music-track__meta">' +
                      '<span class="music-track__author" data-i18n data-vi="' + (t.authorVi || 'Nguyễn Duy Anh') + '" data-en="' + (t.authorEn || 'Nguyen Duy Anh') + '">' + (t.authorVi || 'Nguyễn Duy Anh') + '</span>' +
                      trackTags(t) +
                    '</span>' +
                  '</span>' +
                  '<span class="music-track__dur">' + t.duration + '</span>' +
                '</button>' +
              '</li>'
            );
          }).join('') +
        '</ul>' +
        '<div class="music-foot">' +
          '<p class="music-credit" data-i18n data-vi="Tác giả: Nguyễn Duy Anh · Bản quyền © 2026 thuộc về tác giả" data-en="Music by Nguyen Duy Anh · Copyright © 2026 by the author">Tác giả: Nguyễn Duy Anh · Bản quyền © 2026 thuộc về tác giả</p>' +
        '</div>' +
      '</div>' +
      '<span class="music-live" id="musicLive" role="status" aria-live="polite"></span>' +
      '<button class="music-fab" type="button" id="musicFab" aria-haspopup="dialog" aria-expanded="false" aria-controls="musicPopover" aria-label="Danh sách nhạc nền" data-aria-vi="Danh sách nhạc nền" data-aria-en="Background music playlist">' +
        '<span class="music-fab__icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' +
        '</span>' +
        '<span class="music-fab__label" data-i18n data-vi="Nhạc" data-en="Music">Nhạc</span>' +
      '</button>';
    tools.insertBefore(dock, tools.querySelector('.menu-toggle, #displayMenuWrap'));
  })();

  // Nút bật tắt hiệu ứng lá rơi, đặt ngay cạnh nút Nhạc (logic nằm trong leaves.js)
  (function mountLeafToggle() {
    var tools = document.getElementById('mastTools');
    var dock = document.getElementById('musicDock');
    if (!tools || !dock || document.getElementById('leafToggle')) return;
    var leafKey = page.readerManaged ? 'twonc-leaves-reader' : 'twonc-leaves';
    var leafOn = !page.readerManaged;
    try {
      var leafSaved = localStorage.getItem(leafKey);
      if (leafSaved === '1') leafOn = true;
      else if (leafSaved === '0') leafOn = false;
    } catch (e) {}
    var btn = document.createElement('button');
    btn.className = 'music-fab leaf-toggle';
    btn.type = 'button';
    btn.id = 'leafToggle';
    btn.setAttribute('aria-pressed', leafOn ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Bật hoặc tắt hiệu ứng lá rơi');
    btn.setAttribute('data-aria-vi', 'Bật hoặc tắt hiệu ứng lá rơi');
    btn.setAttribute('data-aria-en', 'Toggle falling leaves');
    btn.innerHTML =
      '<span class="music-fab__icon" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>' +
          '<path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>' +
          '<path class="leaf-slash" d="M3 3l18 18"/>' +
        '</svg>' +
      '</span>' +
      '<span class="music-fab__label" data-i18n data-vi="Lá" data-en="Leaves">Lá</span>';
    tools.insertBefore(btn, dock.nextSibling);
  })();

  // ===== LANGUAGE SWITCHER =====
  (function () {
    var switcher = document.getElementById('languageSwitcher');
    if (!switcher) return;
    var buttons = switcher.querySelectorAll('.lang-btn');
    var translatable = document.querySelectorAll('[data-i18n]');
    var ariaEls = document.querySelectorAll('[data-aria-vi]');
    var images = document.querySelectorAll('[data-alt-vi]');

    var description = document.querySelector('meta[name="description"]');

    function applyLanguage(lang, save) {
      if (document.documentElement.lang !== lang) {
        document.documentElement.lang = lang;
      }

      translatable.forEach(function (el) {
        var value = el.getAttribute('data-' + lang);
        if (value === null) return;
        if (value.indexOf('<') === -1 && !el.firstElementChild) {
          if (el.textContent !== value) el.textContent = value;
        } else if (el.innerHTML !== value) {
          el.innerHTML = value;
        }
      });

      ariaEls.forEach(function (el) {
        var value = el.getAttribute('data-aria-' + lang);
        if (value !== null && el.getAttribute('aria-label') !== value) {
          el.setAttribute('aria-label', value);
        }
      });

      images.forEach(function (img) {
        var alt = img.getAttribute('data-alt-' + lang);
        if (alt !== null && img.alt !== alt) img.alt = alt;
      });

      buttons.forEach(function (button) {
        var active = button.getAttribute('data-lang') === lang;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (page.titleVi && page.titleEn) {
        var nextTitle = lang === 'en' ? page.titleEn : page.titleVi;
        if (document.title !== nextTitle) document.title = nextTitle;
      }

      if (description && page.descVi && page.descEn) {
        var nextDesc = lang === 'en' ? page.descEn : page.descVi;
        if (description.getAttribute('content') !== nextDesc) {
          description.setAttribute('content', nextDesc);
        }
      }

      if (typeof page.onLanguageChange === 'function') {
        page.onLanguageChange(lang);
      }
      langListeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
      if (save) {
        try { localStorage.setItem('site-language', lang); } catch (e) {}
      }
    }

    window.setLanguage = applyLanguage;

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var lang = button.getAttribute('data-lang');
        if (document.documentElement.lang !== lang) window.setLanguage(lang, true);
      });
    });

    function readSavedLanguage() {
      try { return localStorage.getItem('site-language') === 'en' ? 'en' : 'vi'; } catch (e) { return 'vi'; }
    }
    // Always apply on load, even with no saved preference, and do it
    // immediately (no fade/delay). This guarantees [data-i18n] elements
    // get their innerHTML applied (escaped markup in data-vi/data-en
    // parsed into real tags) on every first-time visit, not just when a
    // prior localStorage value exists. Without this, first-time visitors
    // (e.g. via in-app browsers that don't share cookies/localStorage
    // with a normal browser session) would see raw escaped HTML as plain
    // text instead of rendered links.
    applyLanguage(readSavedLanguage(), false);
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      var next = readSavedLanguage();
      if (document.documentElement.lang !== next) applyLanguage(next, false);
    });
    window.addEventListener('storage', function (e) {
      if (e.key !== 'site-language' && e.key !== null) return;
      var next = readSavedLanguage();
      if (document.documentElement.lang !== next) applyLanguage(next, false);
    });
  })();

  // ===== CHẾ ĐỘ NỀN ĐỌC =====
  (function () {
    var switcher = document.getElementById('themeSwitcher');
    if (!switcher) return;
    var buttons = switcher.querySelectorAll('.theme-btn');

    var appearance = window.siteAppearance;
    if (!appearance) return;
    appearance.bindFontControls();

    function selectTheme(theme, save) {
      appearance.apply(theme, save);
      buttons.forEach(function (button) {
        var active = button.getAttribute('data-theme-choice') === theme;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function syncTheme() {
      selectTheme(appearance.storedTheme() || root.dataset.theme || 'light');
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        selectTheme(button.getAttribute('data-theme-choice'), true);
      });
    });
    syncTheme();
    window.addEventListener('pageshow', syncTheme);
    window.addEventListener('storage', function (event) {
      if (event.key === 'twonc-reader-theme' || event.key === null) syncTheme();
    });
  })();

  // ===== CÀI ĐẶT HIỂN THỊ =====
  (function () {
    var menu = document.getElementById('settingsMenu');
    var toggle = document.getElementById('settingsMenuToggle');
    var popover = document.getElementById('settingsPopover');
    if (!menu || !toggle) return;

    function closeMenu() {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    closeSettingsMenu = closeMenu;
    window.SITE.closeSettingsMenu = closeMenu;

    function openMenu() {
      if (typeof closeMusicMenu === 'function') closeMusicMenu();
      if (window.SITE && typeof window.SITE.closeTocDrawer === 'function') window.SITE.closeTocDrawer();
      if (window.SITE && typeof window.SITE.closeMapDrawer === 'function') window.SITE.closeMapDrawer();
      menu.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (menu.classList.contains('open')) closeMenu(); else openMenu();
    });

    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('open')) return;
      if (!clickedInside(e, toggle) && !clickedInside(e, popover)) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        closeMenu();
        toggle.focus();
      }
    });
  })();

  // ===== ĐI TỚI MỤC TRONG TRANG =====

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || id === 'main') return;
    var el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ block: 'start' });
    try { history.replaceState(null, '', '#' + id); } catch (error) {}
  });

  // ===== TRÌNH PHÁT NHẠC NỀN =====
  (function () {
    var dock = document.getElementById('musicDock');
    var fab = document.getElementById('musicFab');
    var popover = document.getElementById('musicPopover');
    var playBtn = document.getElementById('musicPlayBtn');
    var playIcon = document.getElementById('musicPlayIcon');
    var playText = document.getElementById('musicPlayText');
    var modeBtn = document.getElementById('musicModeBtn');
    var modeIcon = modeBtn ? modeBtn.querySelector('.music-mode-btn__icon') : null;
    var prevBtn = document.getElementById('musicPrevBtn');
    var nextBtn = document.getElementById('musicNextBtn');
    var muteBtn = document.getElementById('musicMuteBtn');
    var liveEl = document.getElementById('musicLive');
    var badgeText = document.getElementById('musicBadgeText');
    var listEl = document.getElementById('musicList');
    var trackBtns = listEl ? [].slice.call(listEl.querySelectorAll('.music-track')) : [];
    var progressTrack = document.getElementById('musicProgressTrack');
    var progressFill = document.getElementById('musicProgressFill');
    var timeNow = document.getElementById('musicTimeNow');
    var timeTotal = document.getElementById('musicTimeTotal');
    var lastSelIdx = -1;
    if (!dock || !fab || !popover || !musicGroup.tracks.length) return;

    var KEY_ENABLED = 'site-music';
    var KEY_MODE = 'site-music-mode';
    var KEY_MUTED = 'site-music-muted';
    var KEY_TRACK = 'site-music-track-' + musicGroupKey;
    var KEY_POS = 'site-music-pos';

    var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5-10-6.5Z"/></svg>';
    var ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';

    var audio = document.createElement('audio');
    audio.preload = 'none';
    audio.hidden = true;
    audio.setAttribute('playsinline', '');
    dock.appendChild(audio);

    var enabled = true;
    var mode = 'off';
    var shuffleOrder = null;
    var shufflePos = 0;
    var shuffleTrail = []; // các bài đã nghe ở chế độ ngẫu nhiên, để nút Bài trước quay lại đúng bài vừa qua
    // Âm lượng do hệ thống điều khiển: trình phát luôn để ở mức đầy, độ lớn từng bản đã được cân bằng sẵn trong tệp âm thanh.
    var targetVol = 1;
    var muted = false; // tắt tiếng riêng của trình phát; mức to nhỏ vẫn do hệ thống điều khiển
    var currentIdx = 0;
    var awaitingGesture = false;
    var loadError = false;
    var fadeRaf = null;
    var fadeDest = 0;
    var fadeDoneCb = null;
    var opSeq = 0;
    var gestureBound = false;
    var isMusicOpen = false;
    var lastMediaTrackId = '';
    var lastMediaLang = '';
    var lastMediaState = '';
    var lastTimeNow = '';
    var lastTimeTotal = '';
    var lastProgressPct = -1;
    var lastProgressWidth = '';

    try {
      var savedEnabled = localStorage.getItem(KEY_ENABLED);
      enabled = savedEnabled !== 'off';
      var savedMode = localStorage.getItem(KEY_MODE);
      if (MODES.indexOf(savedMode) !== -1) mode = savedMode;
      muted = localStorage.getItem(KEY_MUTED) === '1';
      var savedId = localStorage.getItem(KEY_TRACK);
      if (savedId) {
        for (var i = 0; i < musicGroup.tracks.length; i++) {
          if (musicGroup.tracks[i].id === savedId) { currentIdx = i; break; }
        }
      }
    } catch (e) {}

    audio.preload = (enabled || document.getElementById('stage')) ? 'metadata' : 'none';
    audio.muted = muted;

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function formatTime(sec) {
      if (!isFinite(sec) || sec < 0) return '0:00';
      var s = Math.floor(sec);
      var m = Math.floor(s / 60);
      var r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    }
    function langNow() { return root.lang === 'en' ? 'en' : 'vi'; }
    function prefersStill() {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function cancelFade() {
      if (fadeRaf !== null) { cancelAnimationFrame(fadeRaf); fadeRaf = null; }
      fadeDoneCb = null;
    }
    function finishFadeNow() {
      if (fadeRaf === null) return;
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
      var cb = fadeDoneCb;
      fadeDoneCb = null;
      try { audio.volume = fadeDest; } catch (e) {}
      if (cb) cb();
    }
    function fadeTo(toVol, ms, done) {
      cancelFade();
      var dest = clamp(toVol, 0, 1);
      fadeDest = dest;
      fadeDoneCb = done || null;
      // Khi tab đang ẩn (document.hidden), requestAnimationFrame bị trình duyệt tạm dừng
      // nên phải đặt âm lượng ngay lập tức để nhạc không bị kẹt ở mức 0 lúc chuyển bài.
      if (document.hidden || prefersStill() || ms <= 0) {
        try { audio.volume = dest; } catch (e) {}
        fadeDoneCb = null;
        if (done) done();
        return;
      }
      var from = typeof audio.volume === 'number' ? audio.volume : dest;
      var t0 = null;
      function step(ts) {
        if (document.hidden) { finishFadeNow(); return; }
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / ms);
        try { audio.volume = clamp(from + (dest - from) * p, 0, 1); } catch (e) {}
        if (p < 1) { fadeRaf = requestAnimationFrame(step); return; }
        fadeRaf = null;
        var cb = fadeDoneCb;
        fadeDoneCb = null;
        if (cb) cb();
      }
      fadeRaf = requestAnimationFrame(step);
    }

    function syncLoop() {
      audio.loop = !!(mode === 'one' || (mode !== 'off' && musicGroup.tracks.length === 1));
    }

    function resolveAssetUrl(rel) {
      try { return new URL(audioBase + rel, window.location.href).href; } catch (e) { return audioBase + rel; }
    }

    function syncMediaSession(playing) {
      if (!('mediaSession' in navigator)) return;
      var track = musicGroup.tracks[currentIdx];
      var nextState = playing ? 'playing' : 'paused';
      var lang = langNow();
      try {
        if (typeof window.MediaMetadata === 'function' && (lastMediaTrackId !== track.id || lastMediaLang !== lang)) {
          lastMediaTrackId = track.id;
          lastMediaLang = lang;
          var collection = MUSIC_COLLECTIONS[track.collection];
          var isEn = lang === 'en';
          var albumTitle = (collection && (isEn && collection.albumEn ? collection.albumEn : collection.album)) || page.musicAlbum || (musicGroupKey === 'stories' ? (isEn ? 'Nguyen Duy Anh - Short Stories' : 'Nguyễn Duy Anh - Truyện ngắn') : (isEn ? 'Nguyen Duy Anh' : 'Nguyễn Duy Anh'));
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: track.title,
            artist: isEn ? (track.authorEn || 'Nguyen Duy Anh') : (track.authorVi || 'Nguyễn Duy Anh'),
            album: albumTitle,
            artwork: [
              { src: resolveAssetUrl('apple-touch-icon.png'), sizes: '180x180', type: 'image/png' },
              { src: resolveAssetUrl('og-image.png'), sizes: '1200x630', type: 'image/png' }
            ]
          });
        }
        if (lastMediaState !== nextState) {
          lastMediaState = nextState;
          navigator.mediaSession.playbackState = nextState;
        }
      } catch (e) {}
      syncMediaPosition();
    }

    function syncMediaPosition() {
      if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
      if (!isFinite(audio.duration) || audio.duration <= 0) return;
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate || 1,
          position: clamp(isFinite(audio.currentTime) ? audio.currentTime : 0, 0, audio.duration)
        });
      } catch (e) {}
    }

    function closeMusic() {
      isMusicOpen = false;
      dock.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
    }
    function openMusic() {
      if (typeof closeSettingsMenu === 'function') closeSettingsMenu();
      if (window.SITE && typeof window.SITE.closeTocDrawer === 'function') window.SITE.closeTocDrawer();
      if (window.SITE && typeof window.SITE.closeDisplayPopover === 'function') window.SITE.closeDisplayPopover();
      if (window.SITE && typeof window.SITE.closeMapDrawer === 'function') window.SITE.closeMapDrawer();
      if (audio.preload === 'none') {
        audio.preload = 'metadata';
        if (audio.readyState === 0 && audio.src) {
          try { audio.load(); } catch (e) {}
        }
      }
      isMusicOpen = true;
      dock.classList.add('open');
      fab.setAttribute('aria-expanded', 'true');
      updateProgress();
      scrollToCurrent(false);
    }
    // Cuộn danh sách để bài đang chọn nằm giữa khung nhìn.
    function scrollToCurrent(smooth) {
      var current = trackBtns[currentIdx];
      if (!current || !listEl) return;
      var delta = current.getBoundingClientRect().top - listEl.getBoundingClientRect().top - (listEl.clientHeight - current.offsetHeight) / 2;
      if (smooth && !prefersStill() && typeof listEl.scrollTo === 'function') listEl.scrollTo({ top: listEl.scrollTop + delta, behavior: 'smooth' });
      else listEl.scrollTop += delta;
    }
    closeMusicMenu = closeMusic;
    window.SITE.closeMusicMenu = closeMusic;

    function syncUI() {
      syncUIInner();
      announceMusic();
    }

    function syncUIInner() {
      var lang = langNow();
      var errored = loadError || !!audio.error;
      var activeAttempt = enabled && !errored && !audio.paused && !audio.ended;
      var playing = activeAttempt && audio.readyState >= 2;
      var loading = activeAttempt && !playing;
      dock.classList.toggle('is-playing', playing);
      fab.classList.toggle('is-playing', playing);

      if (playIcon) playIcon.innerHTML = activeAttempt ? ICON_PAUSE : ICON_PLAY;
      if (playText) {
        if (activeAttempt) playText.textContent = lang === 'en' ? 'Pause' : 'Tạm dừng';
        else playText.textContent = lang === 'en' ? 'Play' : 'Phát';
      }
      if (playBtn) {
        playBtn.classList.toggle('is-active', activeAttempt);
        playBtn.setAttribute('aria-pressed', activeAttempt ? 'true' : 'false');
      }
      if (modeBtn) {
        var tip = modeTip(mode, lang);
        if (modeBtn.getAttribute('data-mode-now') !== mode) {
          modeBtn.setAttribute('data-mode-now', mode);
          if (modeIcon) modeIcon.innerHTML = modeSvg(mode, 'mmPop');
        }
        modeBtn.classList.toggle('is-active', mode !== 'off');
        modeBtn.setAttribute('aria-label', tip);
        modeBtn.setAttribute('title', tip);
      }
      if (badgeText) {
        if (errored) badgeText.textContent = lang === 'en' ? 'Error' : 'Lỗi tải';
        else if (playing) badgeText.textContent = lang === 'en' ? 'Playing' : 'Đang phát';
        else if (loading) badgeText.textContent = lang === 'en' ? 'Loading' : 'Đang tải';
        else if (enabled && awaitingGesture) badgeText.textContent = lang === 'en' ? 'Tap' : 'Chạm';
        else badgeText.textContent = lang === 'en' ? 'Paused' : 'Tạm dừng';
      }

      trackBtns.forEach(function (btn, idx) {
        var sel = idx === currentIdx;
        btn.classList.toggle('is-selected', sel);
        if (sel) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
      });
      // Đổi bài khi hộp nhạc đang mở (bấm Sau, hết bài...): cuộn danh sách theo bài đang chọn.
      if (lastSelIdx !== currentIdx) {
        var firstSync = lastSelIdx === -1;
        lastSelIdx = currentIdx;
        if (isMusicOpen && !firstSync) scrollToCurrent(true);
      }

      if (muteBtn) {
        var mTip = muted ? (lang === 'en' ? 'Unmute' : 'Bật tiếng') : (lang === 'en' ? 'Mute' : 'Tắt tiếng');
        if (muteBtn.getAttribute('data-muted') !== (muted ? '1' : '0')) {
          muteBtn.setAttribute('data-muted', muted ? '1' : '0');
          muteBtn.innerHTML = muted ? ICON_MUTE : ICON_SOUND;
        }
        muteBtn.classList.toggle('is-muted', muted);
        muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
        muteBtn.setAttribute('aria-label', mTip);
        muteBtn.setAttribute('title', mTip);
      }

      syncLoop();
      syncMediaSession(playing);
    }

    function updateProgress() {
      var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      var cur = isFinite(audio.currentTime) ? audio.currentTime : 0;
      var pct = dur > 0 ? clamp((cur / dur) * 100, 0, 100) : 0;
      var widthStr = pct.toFixed(2) + '%';
      var roundedPct = Math.round(pct);
      var nowStr = formatTime(cur);
      var totalStr = dur > 0 ? formatTime(dur) : musicGroup.tracks[currentIdx].duration;
      if (progressFill && lastProgressWidth !== widthStr) {
        lastProgressWidth = widthStr;
        progressFill.style.width = widthStr;
      }
      if (progressTrack && lastProgressPct !== roundedPct) {
        lastProgressPct = roundedPct;
        progressTrack.setAttribute('aria-valuenow', String(roundedPct));
      }
      if (timeNow && lastTimeNow !== nowStr) {
        lastTimeNow = nowStr;
        timeNow.textContent = nowStr;
      }
      if (timeTotal && lastTimeTotal !== totalStr) {
        lastTimeTotal = totalStr;
        timeTotal.textContent = totalStr;
      }
    }

    function detachGestureResume() {
      if (!gestureBound) return;
      gestureBound = false;
      document.removeEventListener('click', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
    }
    function onFirstGesture(e) {
      if (!enabled || !awaitingGesture) { detachGestureResume(); return; }
      if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return;
      // Bỏ qua cú chạm trực tiếp vào hộp nhạc hoặc khu vực trình phát trên trang Âm nhạc để không tranh chấp với nút điều khiển.
      if (clickedInside(e, dock)) return;
      var stageEl = document.getElementById('stage');
      if (stageEl && clickedInside(e, stageEl)) return;
      if (e.target && e.target.closest && e.target.closest('.tracks')) return;
      detachGestureResume();
      startPlayback();
    }
    function armGestureResume() {
      awaitingGesture = true;
      if (gestureBound) return;
      gestureBound = true;
      document.addEventListener('click', onFirstGesture, true);
      document.addEventListener('keydown', onFirstGesture, true);
    }

    function startPlayback() {
      var mySeq = ++opSeq;
      cancelFade();
      audio.preload = 'metadata';
      if (loadError || audio.error) {
        loadError = false;
        try { audio.load(); } catch (e) {}
      }
      try { audio.volume = document.hidden ? targetVol : 0; } catch (e) {}
      var p;
      try { p = audio.play(); } catch (e) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (mySeq !== opSeq || !enabled) return;
          loadError = false;
          awaitingGesture = false;
          detachGestureResume();
          fadeTo(targetVol, 350);
          syncUI();
        }, function (err) {
          if (mySeq !== opSeq || !enabled) return;
          if (err && err.name === 'NotAllowedError') {
            armGestureResume();
          } else if (!err || err.name !== 'AbortError') {
            loadError = true;
          }
          syncUI();
        });
      } else {
        awaitingGesture = false;
        fadeTo(targetVol, 350);
        syncUI();
      }
    }

    function stopPlayback() {
      var mySeq = ++opSeq;
      loadError = false;
      awaitingGesture = false;
      detachGestureResume();
      if (audio.paused) { syncUI(); return; }
      fadeTo(0, 200, function () {
        if (mySeq !== opSeq || enabled) return;
        audio.pause();
        syncUI();
      });
      syncUI();
    }

    // Xếp thứ tự ngẫu nhiên: mỗi bài vang lên một lần rồi mới xáo lại, bài mở đầu vòng sau không trùng bài vừa hết.
    function buildShuffle(first, avoid) {
      var n = musicGroup.tracks.length, order = [], i, j, t;
      for (i = 0; i < n; i++) order.push(i);
      for (i = n - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = order[i]; order[i] = order[j]; order[j] = t;
      }
      if (first >= 0) {
        order.splice(order.indexOf(first), 1);
        order.unshift(first);
      } else if (avoid >= 0 && n > 1 && order[0] === avoid) {
        t = order[0]; order[0] = order[1]; order[1] = t;
      }
      shuffleOrder = order;
      shufflePos = 0;
    }

    // Chỉ số bài kế tiếp (dir = 1) hoặc bài trước (dir = -1) theo chế độ đang chọn.
    function pickIndex(dir) {
      var n = musicGroup.tracks.length;
      if (n < 2) return currentIdx;
      if (mode !== 'shuffle') return (currentIdx + dir + n) % n;
      if (!shuffleOrder || shuffleOrder.length !== n || shuffleOrder[shufflePos] !== currentIdx) buildShuffle(currentIdx, -1);
      if (dir < 0 && shuffleTrail.length) {
        var back = shuffleTrail.pop();
        shufflePos = shuffleOrder.indexOf(back);
        return back;
      }
      if (dir > 0) {
        shuffleTrail.push(currentIdx);
        if (shuffleTrail.length > 60) shuffleTrail.shift();
      }
      var p = shufflePos + dir;
      if (p >= n) { buildShuffle(-1, currentIdx); return shuffleOrder[0]; }
      if (p < 0) p = n - 1;
      shufflePos = p;
      return shuffleOrder[p];
    }

    function setMode(next) {
      if (MODES.indexOf(next) === -1) return;
      mode = next;
      try { localStorage.setItem(KEY_MODE, mode); } catch (e) {}
      shuffleTrail = [];
      if (mode === 'shuffle') buildShuffle(currentIdx, -1);
      syncUI();
    }
    // Một nút duy nhất: mỗi lần bấm sang chế độ kế tiếp, kèm dòng gợi ý nhỏ ngay trên nút.
    function cycleMode(fromBtn) {
      setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]);
      var mi = MODE_INFO[mode];
      var text = langNow() === 'en' ? mi.en : mi.vi;
      if (liveEl) liveEl.textContent = text ? (langNow() === 'en' ? 'Play mode: ' : 'Chế độ phát: ') + text : (langNow() === 'en' ? 'Play mode off' : 'Đã tắt chế độ phát');
      if (fromBtn && fromBtn.nodeType === 1) {
        var toast = fromBtn.querySelector('.mode-toast');
        if (!text) {
          // Lần lượt không có tên: không hiện dòng nhắc, ẩn dòng nhắc của lần bấm trước.
          if (toast) { clearTimeout(toast._hide); toast.classList.remove('is-shown'); }
          return;
        }
        if (!toast) {
          toast = document.createElement('span');
          toast.className = 'mode-toast';
          toast.setAttribute('aria-hidden', 'true');
          fromBtn.appendChild(toast);
        }
        toast.textContent = text;
        toast.classList.add('is-shown');
        clearTimeout(toast._hide);
        toast._hide = setTimeout(function () { toast.classList.remove('is-shown'); }, 1500);
      }
    }

    // Bài trước: nghe quá 3 giây thì quay về đầu bài đang phát, chưa tới thì mới lùi bài (như các trình nghe nhạc khác).
    function goPrev() {
      forceEnabled();
      if (musicGroup.tracks.length < 2 || (isFinite(audio.currentTime) && audio.currentTime > 3)) {
        audio.currentTime = 0;
        if (audio.paused || audio.ended) startPlayback();
        updateProgress();
        syncUI();
      } else {
        loadTrack(pickIndex(-1), true, 0);
      }
    }
    function goNext() {
      forceEnabled();
      if (musicGroup.tracks.length < 2) { audio.currentTime = 0; startPlayback(); return; }
      loadTrack(pickIndex(1), true, 0);
    }

    function loadTrack(idx, autoPlay, resumeTime) {
      currentIdx = ((idx % musicGroup.tracks.length) + musicGroup.tracks.length) % musicGroup.tracks.length;
      var track = musicGroup.tracks[currentIdx];
      try { localStorage.setItem(KEY_TRACK, track.id); } catch (e) {}
      var targetSrc = audioBase + track.file + '?v=20261221-2'; // đổi số này mỗi khi thay tệp nhạc để trình duyệt tải bản mới
      loadError = false;
      if (autoPlay) audio.preload = 'metadata';
      if (audio.getAttribute('data-track-id') !== track.id || audio.error) {
        audio.setAttribute('data-track-id', track.id);
        audio.src = targetSrc;
        if (progressFill) progressFill.style.width = '0%';
        if (timeNow) timeNow.textContent = '0:00';
        if (timeTotal) timeTotal.textContent = track.duration;
      }
      if (typeof resumeTime === 'number' && resumeTime > 0) {
        var applySeek = function () {
          try {
            var maxT = isFinite(audio.duration) && audio.duration > 1 ? audio.duration - 0.5 : resumeTime;
            audio.currentTime = clamp(resumeTime, 0, maxT);
            updateProgress();
          } catch (e) {}
        };
        if (audio.readyState >= 1) applySeek();
        else audio.addEventListener('loadedmetadata', applySeek, { once: true });
      }
      if (autoPlay) startPlayback();
      syncUI();
    }

    function setMusicEnabled(on, save) {
      enabled = !!on;
      if (save) {
        try { localStorage.setItem(KEY_ENABLED, enabled ? 'on' : 'off'); } catch (e) {}
      }
      if (enabled) startPlayback();
      else stopPlayback();
      syncUI();
    }

    // Kiểm tra khôi phục vị trí phát trong cùng khu vực (ví dụ chuyển giữa các truyện ngắn)
    var savedPosTime = 0;
    try {
      var rawPos = sessionStorage.getItem(KEY_POS);
      if (rawPos) {
        var parsed = JSON.parse(rawPos);
        if (parsed && parsed.group === musicGroupKey && parsed.id === musicGroup.tracks[currentIdx].id &&
            typeof parsed.time === 'number' && parsed.ts && (Date.now() - parsed.ts) < 1800000) {
          savedPosTime = parsed.time;
        }
      }
    } catch (e) {}

    loadTrack(currentIdx, enabled, savedPosTime);

    audio.addEventListener('loadedmetadata', function () {
      if (isMusicOpen) updateProgress();
      syncMediaPosition();
    });
    audio.addEventListener('timeupdate', function () {
      if (isMusicOpen) updateProgress();
    });
    audio.addEventListener('play', syncUI);
    audio.addEventListener('playing', function () { loadError = false; syncUI(); });
    audio.addEventListener('canplay', function () { loadError = false; syncUI(); });
    audio.addEventListener('waiting', syncUI);
    audio.addEventListener('pause', syncUI);
    audio.addEventListener('error', function () {
      loadError = true;
      awaitingGesture = false;
      detachGestureResume();
      syncUI();
    });
    audio.addEventListener('ended', function () {
      if (!enabled) { syncUI(); return; }
      var n = musicGroup.tracks.length;
      if (mode === 'one' || (mode !== 'off' && n === 1)) {
        audio.currentTime = 0;
        startPlayback();
      } else if (mode === 'off' && currentIdx === n - 1) {
        // Hết danh sách: nhạc dừng, danh sách quay về bài đầu để lần sau bấm Phát nghe lại từ đầu.
        enabled = false;
        try { localStorage.setItem(KEY_ENABLED, 'off'); } catch (e) {}
        loadTrack(0, false, 0);
      } else {
        loadTrack(pickIndex(1), true, 0);
      }
    });

    if ('mediaSession' in navigator && typeof navigator.mediaSession.setActionHandler === 'function') {
      var bindMediaAction = function (action, handler) {
        try { navigator.mediaSession.setActionHandler(action, handler); } catch (e) {}
      };
      bindMediaAction('play', function () { setMusicEnabled(true, true); });
      bindMediaAction('pause', function () { setMusicEnabled(false, true); });
      bindMediaAction('stop', function () { setMusicEnabled(false, true); });
      bindMediaAction('previoustrack', goPrev);
      bindMediaAction('nexttrack', goNext);
      bindMediaAction('seekto', function (details) {
        if (!details || typeof details.seekTime !== 'number') return;
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        audio.currentTime = clamp(details.seekTime, 0, dur);
        updateProgress();
        syncMediaPosition();
      });
    }

    // Chạm để tắt tiếng, chạm lần nữa để nghe lại; trạng thái được nhớ qua các trang.
    function toggleMute() {
      muted = !muted;
      audio.muted = muted;
      try { localStorage.setItem(KEY_MUTED, muted ? '1' : '0'); } catch (e) {}
      if (liveEl) liveEl.textContent = muted ? (langNow() === 'en' ? 'Sound off' : 'Đã tắt tiếng') : (langNow() === 'en' ? 'Sound on' : 'Đã bật tiếng');
      syncUI();
    }
    if (muteBtn) muteBtn.addEventListener('click', toggleMute);

    // ----- Cầu nối cho trang Âm nhạc (am-nhac/): điều khiển cùng một trình phát với nút Nhạc -----
    function isActive() { return enabled && !loadError && !audio.error && !audio.paused && !audio.ended; }
    function announceMusic() {
      var t = musicGroup.tracks[currentIdx];
      document.dispatchEvent(new CustomEvent('site:music', { detail: { id: t.id, playing: isActive(), mode: mode, muted: muted } }));
    }
    function forceEnabled() {
      enabled = true;
      try { localStorage.setItem(KEY_ENABLED, 'on'); } catch (e) {}
    }
    window.SITE.music = {
      audio: audio,
      state: function () { var t = musicGroup.tracks[currentIdx]; return { id: t.id, playing: isActive(), mode: mode, muted: muted }; },
      // Nhãn và tác giả của một bài, lấy từ cùng bảng dữ liệu với hộp nhạc.
      info: function (id) {
        var found = null;
        musicGroup.tracks.forEach(function (t) { if (t.id === id) found = t; });
        if (!found) return null;
        var authorName = langNow() === 'en' ? (found.authorEn || 'Nguyen Duy Anh') : (found.authorVi || 'Nguyễn Duy Anh');
        return { id: found.id, title: found.title, author: authorName, collection: found.collection, read: !!found.read, ost: found.collection === OST_KEY, other: found.collection === OTHER_KEY };
      },
      cycleMode: cycleMode,
      modes: MODE_INFO,
      modeSvg: modeSvg,
      modeTip: modeTip,
      isOpen: function () { return isMusicOpen; },
      play: function (id) {
        var idx = -1;
        musicGroup.tracks.forEach(function (t, i) { if (t.id === id) idx = i; });
        if (idx < 0) return;
        if (idx === currentIdx) { setMusicEnabled(!isActive(), true); return; }
        forceEnabled();
        loadTrack(idx, true, 0);
      },
      toggle: function () { setMusicEnabled(!isActive(), true); },
      toggleMute: toggleMute,
      step: function (d) { if (d < 0) goPrev(); else goNext(); },
      seek: function (ratio) {
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (dur) { audio.currentTime = clamp(ratio, 0, 1) * dur; updateProgress(); syncMediaPosition(); }
      }
    };

    function savePosition() {
      try {
        var track = musicGroup.tracks[currentIdx];
        sessionStorage.setItem(KEY_POS, JSON.stringify({
          group: musicGroupKey,
          id: track.id,
          time: isFinite(audio.currentTime) ? audio.currentTime : 0,
          ts: Date.now()
        }));
      } catch (e) {}
    }
    window.addEventListener('pagehide', function () {
      cancelFade();
      savePosition();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        finishFadeNow();
        savePosition();
      } else {
        syncUI();
      }
    });

    // Quay lại bằng nút Back (trang lấy từ bộ nhớ đệm): đọc lại trạng thái mới nhất từ trang vừa rời.
    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      var idx = currentIdx;
      var time = 0;
      try {
        enabled = localStorage.getItem(KEY_ENABLED) !== 'off';
        var m = localStorage.getItem(KEY_MODE);
        if (MODES.indexOf(m) !== -1) mode = m;
        muted = localStorage.getItem(KEY_MUTED) === '1';
        audio.muted = muted;
        var id = localStorage.getItem(KEY_TRACK);
        musicGroup.tracks.forEach(function (t, i) { if (t.id === id) idx = i; });
        var saved = JSON.parse(sessionStorage.getItem(KEY_POS) || 'null');
        if (saved && saved.group === musicGroupKey && saved.id === musicGroup.tracks[idx].id) time = saved.time;
      } catch (e) {}
      loadTrack(idx, enabled, time);
      if (!enabled) audio.pause();
      updateProgress();
    });

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      if (dock.classList.contains('open')) closeMusic(); else openMusic();
    });

    document.addEventListener('click', function (e) {
      if (!dock.classList.contains('open')) return;
      if (!clickedInside(e, fab) && !clickedInside(e, popover)) closeMusic();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dock.classList.contains('open')) {
        closeMusic();
        fab.focus();
      }
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        setMusicEnabled(!isActive(), true);
      });
    }

    if (modeBtn) modeBtn.addEventListener('click', function () { cycleMode(modeBtn); });
    if (prevBtn) prevBtn.addEventListener('click', goPrev);
    if (nextBtn) nextBtn.addEventListener('click', goNext);

    trackBtns.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        // Bấm bài đang phát thì tạm dừng, bấm lại thì phát tiếp (giống danh sách ở trang Âm nhạc).
        if (idx === currentIdx) {
          setMusicEnabled(!isActive(), true);
        } else {
          forceEnabled();
          loadTrack(idx, true, 0);
        }
      });
    });

    if (progressTrack) {
      var dragging = false;
      function seekAt(clientX) {
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        var r = progressTrack.getBoundingClientRect();
        var ratio = r.width > 0 ? clamp((clientX - r.left) / r.width, 0, 1) : 0;
        audio.currentTime = ratio * dur;
        updateProgress();
        syncMediaPosition();
      }
      progressTrack.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        dragging = true;
        try { progressTrack.setPointerCapture(e.pointerId); } catch (err) {}
        seekAt(e.clientX);
      });
      progressTrack.addEventListener('pointermove', function (e) {
        if (dragging) seekAt(e.clientX);
      });
      progressTrack.addEventListener('pointerup', function () { dragging = false; });
      progressTrack.addEventListener('pointercancel', function () { dragging = false; });
      progressTrack.addEventListener('keydown', function (e) {
        var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        var nextTime = null;
        if (e.key === 'ArrowRight') nextTime = clamp(audio.currentTime + 5, 0, dur);
        else if (e.key === 'ArrowLeft') nextTime = clamp(audio.currentTime - 5, 0, dur);
        else if (e.key === 'PageUp') nextTime = clamp(audio.currentTime + 15, 0, dur);
        else if (e.key === 'PageDown') nextTime = clamp(audio.currentTime - 15, 0, dur);
        else if (e.key === 'Home') nextTime = 0;
        else if (e.key === 'End') nextTime = dur;
        if (nextTime !== null) {
          e.preventDefault();
          audio.currentTime = nextTime;
          updateProgress();
          syncMediaPosition();
        }
      });
    }

    langListeners.push(syncUI);
    syncUI();
  })();

  // ===== NGĂN KÉO MỤC LỤC DÙNG CHUNG (THE WORLD OF NINE CONTINENTS & TRUYỆN NGẮN) =====
  (function () {
    var drawer = document.getElementById('tocDrawer');
    var backdrop = document.getElementById('drawerBackdrop');
    var closeBtn = document.getElementById('tocCloseBtn');
    var triggers = Array.prototype.slice.call(document.querySelectorAll('#tocToggleBtn, [data-toc-open]'));
    if (page.readerManaged || !drawer || !backdrop) return;

    var lastTrigger = null;
    var isOpen = false;
    var tocTargets = [];
    Array.prototype.forEach.call(drawer.querySelectorAll('.drawer-chapter-btn[href^="#"]'), function (link) {
      var id = (link.getAttribute('href') || '').slice(1);
      var sec = id ? document.getElementById(id) : null;
      if (sec) tocTargets.push({ link: link, sec: sec });
    });
    var updateTocActive = null;

    function syncTriggerStates(expanded) {
      triggers.forEach(function (btn) {
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      });
    }

    function openDrawer(triggerEl) {
      if (typeof closeSettingsMenu === 'function') closeSettingsMenu();
      if (typeof closeMusicMenu === 'function') closeMusicMenu();
      if (window.SITE && typeof window.SITE.closeMapDrawer === 'function') window.SITE.closeMapDrawer();
      lastTrigger = triggerEl || document.activeElement;
      if (typeof updateTocActive === 'function') updateTocActive();
      backdrop.hidden = false;
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      isOpen = true;
      syncTriggerStates(true);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeDrawer(restoreFocus) {
      if (!isOpen) return;
      isOpen = false;
      backdrop.hidden = true;
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      syncTriggerStates(false);
      if (restoreFocus && lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus({ preventScroll: true });
      }
    }

    window.SITE.closeTocDrawer = function () { closeDrawer(false); };

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isOpen) closeDrawer(true);
        else openDrawer(btn);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () { closeDrawer(true); });
    }
    backdrop.addEventListener('click', function () { closeDrawer(true); });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer(true);
      } else if (e.key === 'Tab') {
        var items = drawer.querySelectorAll('a[href], button:not(:disabled)');
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    window.addEventListener('pageshow', function (e) { if (e.persisted) closeDrawer(false); });

    drawer.addEventListener('click', function (e) {
      var anchor = e.target.closest && e.target.closest('a.drawer-chapter-btn');
      if (!anchor) return;
      closeDrawer(false);
      var id = (anchor.getAttribute('href') || '').slice(1);
      var target = id ? document.getElementById(id) : null;
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });

    if (tocTargets.length) {
      var activeLink = null;
      var spyTick = false;

      updateTocActive = function () {
        spyTick = false;
        var winH = window.innerHeight;
        var line = winH * 0.36;
        var current = tocTargets[0].link;
        for (var i = 0; i < tocTargets.length; i++) {
          if (tocTargets[i].sec.getBoundingClientRect().top <= line) {
            current = tocTargets[i].link;
          } else {
            break;
          }
        }
        if (winH + (window.pageYOffset || root.scrollTop || 0) >= root.scrollHeight - 4) {
          current = tocTargets[tocTargets.length - 1].link;
        }
        if (activeLink === current) return;
        activeLink = current;
        for (var j = 0; j < tocTargets.length; j++) {
          var l = tocTargets[j].link;
          var matched = l === activeLink;
          l.classList.toggle('is-active', matched);
          if (matched) l.setAttribute('aria-current', 'location');
          else l.removeAttribute('aria-current');
        }
      };

      function scheduleTocSpy() {
        if (!isOpen || spyTick) return;
        spyTick = true;
        requestAnimationFrame(updateTocActive);
      }

      window.addEventListener('scroll', scheduleTocSpy, { passive: true });
      window.addEventListener('resize', scheduleTocSpy, { passive: true });
    }
  })();
})();
