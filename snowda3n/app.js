(function () {
  'use strict';
  const SONGS = window.SONGS || [];
  const SERIES = window.SERIES || [];
  const SITE = window.SITE || {};
  const N = SONGS.length;
  const STEP = 360 / N;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasVideo = (s) => s.kind === 'PV' || s.kind === 'MV';
  const seriesOf = (s) => SERIES.find((x) => x.id === s.series) || { name: '', en: '' };
  const pad = (n) => String(n).padStart(2, '0');

  // palette & links
  Object.entries(SITE.palette || {}).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
  document.querySelectorAll('[data-link]').forEach((a) => {
    const url = (SITE.links || {})[a.dataset.link];
    if (url) a.href = url; else a.setAttribute('aria-disabled', 'true');
  });

  // ── motifs (placeholder art until posters are uploaded) ──
  function motif(m) {
    switch (m) {
      case 'sphere': return '<i class="mo sphere"></i><i class="mo orbit"></i>';
      case 'horizon': return '<i class="mo arc"></i><i class="mo hl"></i><i class="mo hl hl2"></i><i class="mo hl hl3"></i>';
      case 'circle': return '<i class="mo circ"></i>';
      case 'ink': return '<i class="mo ink"></i><i class="mo seal"></i>';
      case 'leaf': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 C 48 100, 30 60, 8 30" vector-effect="non-scaling-stroke"/><path d="M50 138 C 54 96, 70 64, 94 44" vector-effect="non-scaling-stroke"/><path d="M50 138 C 50 90, 56 50, 44 6" vector-effect="non-scaling-stroke"/></g></svg>';
      case 'crescent': return '<svg class="mo crescent" viewBox="0 0 100 100" aria-hidden="true"><path d="M62 12 A 38 38 0 1 0 62 88 A 30 30 0 1 1 62 12 Z" fill="rgba(255,255,255,.35)" stroke="rgba(23,24,28,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>';
      case 'tree': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 L 50 40" vector-effect="non-scaling-stroke"/><path d="M50 96 C 40 84, 30 80, 18 78" vector-effect="non-scaling-stroke"/><path d="M50 78 C 62 66, 72 62, 86 60" vector-effect="non-scaling-stroke"/><path d="M50 58 C 42 46, 36 40, 28 34" vector-effect="non-scaling-stroke"/><path d="M50 40 C 54 28, 58 20, 64 10" vector-effect="non-scaling-stroke"/></g></svg>';
      default: return '';
    }
  }
  const art = (s, withTitle) => s.poster
    ? '<img src="' + esc(s.poster) + '" alt="" loading="lazy" draggable="false">'
    : motif(s.motif) + (withTitle ? '<span class="vtitle">' + esc(s.title) + '</span>' : '');

  // ── series list ──
  const list = $('series-list');
  const songBtns = [];
  SERIES.forEach((se) => {
    const items = SONGS.map((s, i) => ({ s, i })).filter((x) => x.s.series === se.id);
    if (!items.length) return;
    const half = Math.ceil(items.length / 2);
    const col = (arr) => '<div class="ser-col">' + arr.map(({ s, i }) =>
      '<button type="button" class="song" data-i="' + i + '"><span class="mono">' + esc(s.no) + '</span><span class="t">' + esc(s.title) +
      '</span><i></i><span class="s">' + esc(s.short || s.meta) + '</span><span class="mono k">' + esc(s.kind) + '</span></button>').join('') + '</div>';
    const row = document.createElement('div');
    row.className = 'ser';
    row.innerHTML = '<div class="ser-name"><b>' + esc(se.name) + '</b><span class="mono">' + esc((se.en || '').toUpperCase()) + ' · ' + pad(items.length) + '</span></div>' +
      col(items.slice(0, half)) + col(items.slice(half));
    list.appendChild(row);
  });
  list.querySelectorAll('.song').forEach((b) => {
    const i = +b.dataset.i;
    songBtns[i] = b;
    b.addEventListener('click', () => {
      snapTo(i);
      $('player').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // ── ring ──
  const ring = $('ring');
  const cards = SONGS.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card';
    b.style.background = s.art || '#E6E6EA';
    b.innerHTML = art(s, true) + '<span class="no">' + esc(s.no) + '</span><span class="kind">' + esc(s.kind) + '</span>';
    b.addEventListener('click', () => {
      if (moved) return;
      if (i === front) openStage(i); else snapTo(i);
    });
    ring.appendChild(b);
    return b;
  });

  let R = 440, angle = 0, mode = 'auto', front = -1, moved = false, hovering = false, inView = true, resumeTimer = null;
  function layout() {
    R = window.innerWidth <= 640 ? 210 : Math.min(440, Math.max(300, window.innerWidth * 0.3));
    front = -1;
    render();
  }
  const frontIdx = (a) => ((Math.round(-a / STEP) % N) + N) % N;
  function render() {
    ring.style.transition = mode === 'snap' ? 'transform .8s cubic-bezier(.2,.8,.2,1)' : 'none';
    ring.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + angle + 'deg)';
    const f = frontIdx(angle);
    if (f === front) return;
    front = f;
    cards.forEach((c, i) => {
      const on = i === f;
      c.style.transform = 'rotateY(' + (i * STEP) + 'deg) translateZ(' + R + 'px) scale(' + (on ? 1.08 : 0.94) + ')';
      c.style.opacity = on ? 1 : 0.82;
      c.setAttribute('aria-label', (on ? '打开 ' : '转到 ') + SONGS[i].title);
      c.tabIndex = on ? 0 : -1;
    });
    songBtns.forEach((b, i) => b && b.setAttribute('aria-current', i === f ? 'true' : 'false'));
    const s = SONGS[f];
    const se = seriesOf(s);
    const inSeries = SONGS.filter((x) => x.series === s.series);
    $('cap-no').textContent = (se.name ? se.name + ' · ' : '') + pad(inSeries.indexOf(s) + 1) + ' / ' + pad(inSeries.length) + ' · ' + s.kind;
    $('cap-title').textContent = s.title;
    $('cap-meta').textContent = s.credits;
    $('cap-open').textContent = hasVideo(s) ? '看 ' + s.kind + ' 和歌词 ↗' : '看封面和歌词 ↗';
  }
  function snapTo(i) {
    let target = -i * STEP;
    while (target - angle > 180) target -= 360;
    while (angle - target > 180) target += 360;
    angle = target;
    mode = 'snap';
    render();
    scheduleResume();
  }
  function scheduleResume(ms) {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      if (!hovering && !dragging && stage.hidden && !body.classList.contains('playing')) mode = 'auto';
    }, ms || 4000);
  }
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(64, now - last);
    last = now;
    if (mode === 'auto' && inView && !reduceMotion && stage.hidden && !document.hidden) {
      angle -= dt * 0.0045 * 4.5;
      render();
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { inView = es[0].isIntersecting; }).observe($('ring-area'));
  }

  // drag
  const area = $('ring-area');
  let dragging = null;
  area.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = true;
    if (mode === 'auto') snapTo(frontIdx(angle));
  });
  area.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovering = false;
    scheduleResume(2500);
  });
  area.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = { x: e.clientX, a: angle, id: e.pointerId };
    moved = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const dx = e.clientX - dragging.x;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      try { area.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    if (moved) {
      mode = 'drag';
      angle = dragging.a + dx * (window.innerWidth <= 640 ? 0.45 : 0.25);
      render();
    }
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = null;
    if (moved) { snapTo(frontIdx(angle)); setTimeout(() => { moved = false; }, 0); }
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  area.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); snapTo((frontIdx(angle) - 1 + N) % N); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); snapTo((frontIdx(angle) + 1) % N); }
    else if (e.key === 'Enter') openStage(frontIdx(angle));
  });
  $('prev').addEventListener('click', () => { const i = (frontIdx(angle) - 1 + N) % N; snapTo(i); if (body.classList.contains('playing')) playSong(i); });
  $('next').addEventListener('click', () => { const i = (frontIdx(angle) + 1) % N; snapTo(i); if (body.classList.contains('playing')) playSong(i); });
  $('cap-open').addEventListener('click', () => openStage(frontIdx(angle)));

  // ── audio ──
  const audio = $('audio');
  const body = document.body;
  const bars = $('bars');
  const BAR_N = window.innerWidth <= 640 ? 40 : 90;
  const barEls = [];
  for (let i = 0; i < BAR_N; i++) {
    const el = document.createElement('i');
    el.style.setProperty('--h', (25 + Math.round(70 * Math.abs(Math.sin(i * 0.47) * Math.cos(i * 0.13)))) + '%');
    el.style.setProperty('--d', ((i % 9) * 0.07) + 's');
    bars.appendChild(el);
    barEls.push(el);
  }
  let playIdx = -1, actx = null, analyser = null, freq = null;
  const fmt = (t) => isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '--:--';
  function setPlaying(on) {
    body.classList.toggle('playing', on);
    $('play').setAttribute('aria-label', on ? '暂停' : '播放');
    $('st-play').textContent = (on && playIdx === stageIdx) ? '暂停' : '播放';
  }
  function ensureAnalyser() {
    if (actx || !window.AudioContext) return;
    try {
      actx = new AudioContext();
      const src = actx.createMediaElementSource(audio);
      analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      freq = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);
      analyser.connect(actx.destination);
    } catch (err) { analyser = null; }
  }
  function playSong(i) {
    const s = SONGS[i];
    playIdx = i;
    $('t-cur').textContent = '0:00';
    if (!s.audio) {
      audio.pause();
      $('t-dur').textContent = '待上传';
      body.classList.add('idle-wave');
      setPlaying(true);
      return;
    }
    body.classList.remove('idle-wave');
    if (audio.dataset.src !== s.audio) { audio.src = s.audio; audio.dataset.src = s.audio; }
    ensureAnalyser();
    if (actx && actx.state === 'suspended') actx.resume();
    audio.play().then(() => setPlaying(true)).catch(() => { setPlaying(false); $('t-dur').textContent = '无法播放'; });
  }
  function togglePlay(i) {
    if (body.classList.contains('playing') && i === playIdx) {
      audio.pause();
      body.classList.remove('idle-wave');
      setPlaying(false);
    } else playSong(i);
  }
  $('play').addEventListener('click', () => { const i = frontIdx(angle); snapTo(i); togglePlay(i); });
  audio.addEventListener('loadedmetadata', () => { $('t-dur').textContent = fmt(audio.duration); });
  audio.addEventListener('timeupdate', () => {
    $('t-cur').textContent = fmt(audio.currentTime);
    const p = audio.duration ? audio.currentTime / audio.duration : 0;
    barEls.forEach((el, k) => el.classList.toggle('done', k / BAR_N < p));
    syncLyrics();
  });
  audio.addEventListener('ended', () => { const i = (playIdx + 1) % N; snapTo(i); playSong(i); });
  bars.addEventListener('click', (e) => {
    if (!audio.duration || playIdx < 0) return;
    const r = bars.getBoundingClientRect();
    audio.currentTime = audio.duration * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  });
  function barsLoop() {
    if (analyser && !audio.paused) {
      analyser.getByteFrequencyData(freq);
      const usable = Math.floor(freq.length * 0.7);
      barEls.forEach((el, i) => { el.style.transform = 'scaleY(' + (0.15 + freq[Math.floor(i / BAR_N * usable)] / 255 * 0.85).toFixed(3) + ')'; });
    } else if (!body.classList.contains('idle-wave')) {
      barEls.forEach((el) => { el.style.transform = ''; });
    }
    requestAnimationFrame(barsLoop);
  }

  // ── films ──
  const figs = $('figs');
  SONGS.map((s, i) => ({ s, i })).filter((x) => hasVideo(x.s)).slice(0, 2).forEach(({ s, i }, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fig ' + (k === 0 ? 'fig-a' : 'fig-b');
    b.setAttribute('aria-label', '观看 ' + s.title + ' ' + s.kind);
    b.innerHTML = '<div class="frame" style="background:' + esc(s.art || '#E6E6EA') + '">' + art(s, true) +
      '<span class="pbtn"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7V5Z"/></svg></span></div>' +
      '<div class="cap"><span class="mono">FIG. ' + (k === 0 ? 'A' : 'B') + '</span><b>' + esc(s.title) + ' ' + esc(s.kind) + '</b><span>' + esc(s.film || s.meta) + '</span></div>';
    b.addEventListener('click', () => { snapTo(i); openStage(i); });
    figs.appendChild(b);
  });

  // ── dialog ──
  const stage = $('stage');
  const media = $('media');
  let stageIdx = -1, lastFocus = null;
  function fillStage(i) {
    stageIdx = i;
    const s = SONGS[i];
    const video = hasVideo(s);
    media.className = 'media ' + (video ? 'video' : 'cover');
    media.style.background = s.art || '#E6E6EA';
    media.style.transform = '';
    if (video && s.bvid) {
      media.innerHTML = '<iframe src="https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(s.bvid) +
        '&autoplay=0&high_quality=1&danmaku=0" title="' + esc(s.title) + ' ' + esc(s.kind) + '" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>';
    } else {
      media.innerHTML = art(s, true).replace('loading="lazy" ', '') + '<span class="glare"></span>' +
        (video ? '<span class="soon">' + esc(s.kind) + ' 即将上线</span>' : '');
    }
    const se = seriesOf(s);
    $('st-no').textContent = s.no + ' · ' + (se.name ? se.name + ' · ' : '') + s.kind;
    $('st-title').textContent = s.title;
    $('st-meta').innerHTML = esc(s.credits) + '<br>' + esc(s.meta);
    const bili = s.bilibili || (s.bvid ? 'https://www.bilibili.com/video/' + s.bvid : (SITE.links || {}).bilibili);
    const ne = s.netease || (SITE.links || {}).netease;
    const setLink = (el, url) => { if (url) { el.href = url; el.removeAttribute('aria-disabled'); } else { el.removeAttribute('href'); el.setAttribute('aria-disabled', 'true'); } };
    setLink($('st-bili'), bili);
    setLink($('st-ne'), ne);
    $('st-play').textContent = (body.classList.contains('playing') && playIdx === i) ? '暂停' : '播放';
    renderLyrics(s.lyrics || '');
  }

  // lyrics: plain text or LRC
  const lyricsEl = $('lyrics');
  let lyricLines = [], lyricOn = -1;
  function renderLyrics(text) {
    lyricLines = [];
    lyricOn = -1;
    lyricsEl.innerHTML = '';
    lyricsEl.scrollTop = 0;
    const raw = text.replace(/\r/g, '').trim();
    if (!raw) {
      lyricsEl.className = 'lyrics untimed';
      lyricsEl.innerHTML = '<p class="empty">歌词待补充</p>';
      return;
    }
    let timed = false;
    raw.split('\n').forEach((line) => {
      if (/^\[(ar|ti|al|by|offset|length|re|ve):/i.test(line.trim())) return;
      const stamps = [];
      const content = line.replace(/\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]/g, (m, mm, ss) => { stamps.push(+mm * 60 + parseFloat(ss)); return ''; }).trim();
      if (!content && !stamps.length) { lyricLines.push({ t: null, text: '' }); return; }
      if (stamps.length) { timed = true; stamps.forEach((t) => lyricLines.push({ t: t, text: content })); }
      else lyricLines.push({ t: null, text: content });
    });
    if (timed) lyricLines = lyricLines.filter((l) => l.t !== null).sort((a, b) => a.t - b.t);
    lyricsEl.className = 'lyrics' + (timed ? '' : ' untimed');
    lyricLines.forEach((l) => {
      const p = document.createElement('p');
      if (!l.text) p.className = 'gap'; else p.textContent = l.text;
      if (l.t !== null) {
        p.dataset.t = l.t;
        p.addEventListener('click', () => {
          if (playIdx !== stageIdx || audio.paused) playSong(stageIdx);
          if (SONGS[stageIdx].audio) audio.currentTime = l.t;
        });
      }
      l.el = p;
      lyricsEl.appendChild(p);
    });
  }
  function syncLyrics() {
    if (stage.hidden || playIdx !== stageIdx || !lyricLines.length || lyricLines[0].t === null) return;
    const t = audio.currentTime;
    let k = -1;
    for (let i = 0; i < lyricLines.length; i++) { if (lyricLines[i].t <= t + 0.15) k = i; else break; }
    if (k === lyricOn) return;
    if (lyricOn >= 0 && lyricLines[lyricOn]) lyricLines[lyricOn].el.classList.remove('on');
    lyricOn = k;
    if (k >= 0) {
      const el = lyricLines[k].el;
      el.classList.add('on');
      lyricsEl.scrollTo({ top: el.offsetTop - lyricsEl.offsetTop - lyricsEl.clientHeight / 2 + el.clientHeight / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  function openStage(i) {
    lastFocus = document.activeElement;
    fillStage(i);
    stage.hidden = false;
    body.style.overflow = 'hidden';
    $('close').focus();
  }
  function closeStage() {
    stage.hidden = true;
    body.style.overflow = '';
    media.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    scheduleResume(2500);
  }
  function stageStep(d) {
    const i = (stageIdx + d + N) % N;
    snapTo(i);
    fillStage(i);
  }
  $('close').addEventListener('click', closeStage);
  stage.addEventListener('click', (e) => { if (e.target === stage) closeStage(); });
  $('st-prev').addEventListener('click', () => stageStep(-1));
  $('st-next').addEventListener('click', () => stageStep(1));
  $('st-play').addEventListener('click', () => togglePlay(stageIdx));
  document.addEventListener('keydown', (e) => {
    if (stage.hidden) return;
    if (e.key === 'Escape') closeStage();
    else if (e.key === 'ArrowLeft') stageStep(-1);
    else if (e.key === 'ArrowRight') stageStep(1);
  });
  window.addEventListener('pointermove', (e) => {
    if (stage.hidden || !media.classList.contains('cover') || e.pointerType !== 'mouse') return;
    const x = e.clientX / window.innerWidth, y = e.clientY / window.innerHeight;
    media.style.transform = 'rotateX(' + ((0.5 - y) * 20).toFixed(1) + 'deg) rotateY(' + ((x - 0.5) * 28).toFixed(1) + 'deg)';
    const g = media.querySelector('.glare');
    if (g) g.style.background = 'radial-gradient(circle at ' + Math.round(x * 100) + '% ' + Math.round(y * 100) + '%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 45%)';
  });

  window.addEventListener('resize', layout);
  layout();
  requestAnimationFrame(tick);
  requestAnimationFrame(barsLoop);
})();
