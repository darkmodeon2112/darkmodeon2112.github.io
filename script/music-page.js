/* Trang Âm nhạc: nối các nút và danh sách bài với trình phát dùng chung trong site.js. */
(function () {
  'use strict';

  var api = window.SITE && window.SITE.music;
  var stage = document.getElementById('stage');
  if (!api || !stage) return;

  var audio = api.audio;
  var root = document.documentElement;
  var rows = Array.prototype.slice.call(document.querySelectorAll('.track'));
  var title = document.getElementById('stageTitle');
  var author = document.getElementById('stageAuthor');
  var eyebrow = document.getElementById('stageEyebrow');
  var modeBtn = document.getElementById('ctlMode');
  var modeIcon = modeBtn.querySelector('.mode-btn__icon');
  var tagOst = document.getElementById('tagOst');
  var tagOther = document.getElementById('tagOther');
  var tagRead = document.getElementById('tagRead');
  var seek = document.getElementById('seek');
  var timeNow = document.getElementById('timeNow');
  var timeTotal = document.getElementById('timeTotal');
  var playBtn = document.getElementById('ctlPlay');
  var muteBtn = document.getElementById('ctlMute');
  var dragging = false;

  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
  }

  function setLabel(el, vi, en) {
    el.setAttribute('data-aria-vi', vi);
    el.setAttribute('data-aria-en', en);
    el.setAttribute('aria-label', root.lang === 'en' ? en : vi);
  }

  function render(state) {
    state = state || api.state();
    var current = null;
    rows.forEach(function (row) {
      var on = row.getAttribute('data-track') === state.id;
      row.classList.toggle('is-current', on);
      row.classList.toggle('is-playing', on && state.playing);
      row.querySelector('.track__btn').setAttribute('aria-pressed', on && state.playing ? 'true' : 'false');
      if (on) current = row;
    });
    if (current) {
      // Tên, tác giả và nhãn lấy từ cùng bảng dữ liệu với hộp nhạc, để hai nơi luôn khớp nhau.
      var info = api.info ? api.info(state.id) : null;
      title.textContent = info ? info.title : current.querySelector('.track__title').textContent;
      if (author) author.textContent = info ? info.author : (root.lang === 'en' ? 'Nguyen Duy Anh' : 'Nguyễn Duy Anh');
      var other = info ? !info.ost : current.getAttribute('data-kind') === 'other';
      tagOst.hidden = other;
      tagOther.hidden = !other;
      tagRead.hidden = info ? !info.read : !current.hasAttribute('data-read');
      if (!audio.duration || !isFinite(audio.duration)) timeTotal.textContent = current.querySelector('.track__time').textContent;
    }
    var mode = state.mode || 'off';
    var mi = api.modes && api.modes[mode];
    if (mi) {
      if (modeBtn.getAttribute('data-mode-now') !== mode) {
        modeBtn.setAttribute('data-mode-now', mode);
        modeIcon.innerHTML = api.modeSvg(mode, 'mmStage');
      }
      var en = root.lang === 'en';
      var tip = api.modeTip ? api.modeTip(mode, en ? 'en' : 'vi') : '';
      modeBtn.classList.toggle('is-active', mode !== 'off');
      modeBtn.setAttribute('aria-label', tip);
      modeBtn.setAttribute('title', tip);
    }
    stage.classList.toggle('is-playing', !!state.playing);
    if (eyebrow) {
      var nextEyebrow = state.playing
        ? (root.lang === 'en' ? 'Now playing' : 'Đang ngân vang')
        : (root.lang === 'en' ? 'Selected' : 'Đang chọn');
      if (eyebrow.textContent !== nextEyebrow) eyebrow.textContent = nextEyebrow;
    }
    if (muteBtn) {
      var isMuted = !!state.muted;
      stage.classList.toggle('is-muted', isMuted);
      muteBtn.classList.toggle('is-active', isMuted);
      muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
      setLabel(muteBtn, isMuted ? 'Bật tiếng' : 'Tắt tiếng', isMuted ? 'Unmute' : 'Mute');
      muteBtn.setAttribute('title', muteBtn.getAttribute('aria-label'));
    }
    if (state.playing) setLabel(playBtn, 'Tạm dừng', 'Pause'); else setLabel(playBtn, 'Phát', 'Play');
  }

  function progress() {
    var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    if (dur) {
      timeTotal.textContent = fmt(dur);
      if (!dragging) seek.value = Math.round((audio.currentTime / dur) * 1000);
    } else if (!dragging) {
      seek.value = 0;
    }
    if (!dragging) timeNow.textContent = fmt(audio.currentTime);
    paintSeek();
  }

  function paintSeek() { seek.style.setProperty('--p', (seek.value / 10) + '%'); }

  rows.forEach(function (row) {
    row.querySelector('.track__btn').addEventListener('click', function () { api.play(row.getAttribute('data-track')); });
  });
  playBtn.addEventListener('click', function () { api.toggle(); });
  if (muteBtn) muteBtn.addEventListener('click', function () { api.toggleMute(); });
  modeBtn.addEventListener('click', function () { api.cycleMode(modeBtn); });
  // Chạm vào chiếc đĩa cũng phát hoặc tạm dừng, như đặt tay lên đĩa than.
  var disc = document.querySelector('.disc-wrap');
  if (disc) disc.addEventListener('click', function () { api.toggle(); });
  document.getElementById('ctlPrev').addEventListener('click', function () { api.step(-1); });
  document.getElementById('ctlNext').addEventListener('click', function () { api.step(1); });

  seek.addEventListener('input', function () {
    dragging = true;
    var dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    timeNow.textContent = fmt((seek.value / 1000) * dur);
    paintSeek();
  });
  seek.addEventListener('change', function () { api.seek(seek.value / 1000); dragging = false; });
  seek.addEventListener('pointerup', function () { dragging = false; });
  seek.addEventListener('blur', function () { dragging = false; });

  document.addEventListener('site:music', function (e) { render(e.detail); progress(); });
  new MutationObserver(function () { render(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
  ['timeupdate', 'durationchange', 'loadedmetadata', 'emptied'].forEach(function (name) { audio.addEventListener(name, progress); });

  render();
  progress();
})();
