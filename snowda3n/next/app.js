(function () {
  'use strict';
  const SITE = window.SITE || {};
  const SERIES = window.SERIES || [{ id: 'all', name: '作品', en: 'Songs' }];
  const RAW = window.SONGS || [];
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasVideo = (s) => s.kind === 'PV' || s.kind === 'MV';
  const body = document.body;

  // songs in display order: by series, then config order
  const SONGS = [];
  SERIES.forEach((se) => RAW.forEach((s) => { if ((s.series || SERIES[0].id) === se.id) SONGS.push(s); }));
  RAW.forEach((s) => { if (!SONGS.includes(s)) SONGS.push(s); });
  const N = SONGS.length;

  // ── palette, links, name ──
  Object.entries(SITE.palette || {}).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
  document.querySelectorAll('[data-link]').forEach((a) => {
    const url = (SITE.links || {})[a.dataset.link];
    if (url) a.href = url; else a.setAttribute('aria-disabled', 'true');
  });
  const nameEl = $('name');
  const NAME = SITE.name || 'Snowda3n';
  nameEl.setAttribute('aria-label', NAME);
  NAME.split('').forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.setAttribute('aria-hidden', 'true');
    s.style.animationDelay = (i * 0.14) + 's';
    if (ch === '3') s.className = 'accent';
    nameEl.appendChild(s);
  });
  const films = SONGS.filter(hasVideo);
  $('hero-meta').textContent = SERIES.map((se) => se.name + ' ' + String(SONGS.filter((s) => s.series === se.id).length).padStart(2, '0')).join(' · ') + ' · 影像 ' + String(films.length).padStart(2, '0');

  const globe = $('globe');
  for (let i = 0; i < 12; i++) { const s = document.createElement('span'); s.style.transform = 'rotateY(' + (i * 15) + 'deg)'; globe.appendChild(s); }
  const eq = document.createElement('span'); eq.style.transform = 'rotateX(90deg)'; globe.appendChild(eq);

  // ── motifs ──
  function motif(m) {
    switch (m) {
      case 'sphere': return '<i class="mo sphere"></i><i class="mo orbit"></i>';
      case 'horizon': return '<i class="mo arc"></i><i class="mo hl"></i><i class="mo hl hl2"></i><i class="mo hl hl3"></i>';
      case 'circle': return '<i class="mo circ"></i><i class="mo dot"></i><i class="mo diag"></i>';
      case 'ink': return '<i class="mo ink"></i><i class="mo seal"></i>';
      case 'leaf': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 C 48 100, 30 60, 8 30" vector-effect="non-scaling-stroke"/><path d="M50 138 C 54 96, 70 64, 94 44" vector-effect="non-scaling-stroke"/><path d="M50 138 C 50 90, 56 50, 44 6" vector-effect="non-scaling-stroke"/></g><circle cx="44" cy="8" r="2.2" fill="#B8862A"/></svg>';
      case 'tree': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 L 50 40" vector-effect="non-scaling-stroke"/><path d="M50 96 C 40 84, 30 80, 18 78" vector-effect="non-scaling-stroke"/><path d="M50 78 C 62 66, 72 62, 86 60" vector-effect="non-scaling-stroke"/><path d="M50 58 C 42 46, 36 40, 28 34" vector-effect="non-scaling-stroke"/><path d="M50 40 C 54 28, 58 20, 64 10" vector-effect="non-scaling-stroke"/></g><circle cx="64" cy="10" r="2.2" fill="#B8862A"/></svg>';
      case 'crescent': return '<svg class="mo crescent" viewBox="0 0 100 100" aria-hidden="true"><path d="M62 12 A 38 38 0 1 0 62 88 A 30 30 0 1 1 62 12 Z" fill="rgba(255,255,255,.35)" stroke="rgba(23,24,28,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/><circle cx="84" cy="22" r="1.6" fill="#B8862A"/></svg>';
      default: return '';
    }
  }
  function artHTML(s, opts) {
    const o = opts || {};
    return (s.poster && !o.noPoster ? '<img src="' + esc(s.poster) + '" alt="" loading="lazy" draggable="false">' : motif(s.motif)) +
      '<span class="sheen"></span>' +
      ((s.poster && !o.noPoster) || o.noTitle ? '' : '<span class="vtitle">' + esc(s.title) + '</span>') +
      (o.noLabels ? '' : '<span class="no">' + esc(s.no) + '</span><span class="kind">' + esc(s.kind) + '</span>') +
      '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
  }

  // ── shelves ──
  const tilesBySong = new Map();
  const shelvesEl = $('shelves');
  const shelfEls = [];
  SERIES.forEach((se) => {
    const list = SONGS.filter((s) => s.series === se.id);
    if (!list.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'series';
    wrap.innerHTML =
      '<div class="series-head">' +
        '<h3 class="series-name">' + esc(se.name) + '</h3>' +
        '<span class="series-en">' + esc(se.en || '') + '</span>' +
        '<span class="series-count">' + String(list.length).padStart(2, '0') + '</span>' +
        '<div class="series-ctrl"><button type="button" class="round" data-dir="-1" aria-label="' + esc(se.name) + ' 向左"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<button type="button" class="round" data-dir="1" aria-label="' + esc(se.name) + ' 向右"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>' +
      '</div>';
    const shelf = document.createElement('ul');
    shelf.className = 'shelf';
    shelf.setAttribute('aria-label', se.name);
    list.forEach((s) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = '<button type="button" class="tile" aria-label="打开 ' + esc(s.title) + '"><span class="art" style="background:' + esc(s.art || '#E6E6EA') + '">' + artHTML(s) + '</span></button>' +
        '<p class="cap"><span class="cap-title">' + esc(s.title) + '</span><span class="cap-meta">' + esc(s.meta) + '</span></p>';
      li.querySelector('.tile').addEventListener('click', () => { if (!shelfDragMoved) openStage(SONGS.indexOf(s)); });
      tilesBySong.set(s, li);
      shelf.appendChild(li);
    });
    if (list.length < 3) {
      const g = document.createElement('li');
      g.className = 'ghost';
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = '<span>更多收录中</span>';
      shelf.appendChild(g);
    }
    wrap.appendChild(shelf);
    shelvesEl.appendChild(wrap);
    shelfEls.push(shelf);
    wrap.querySelectorAll('.series-ctrl button').forEach((b) => b.addEventListener('click', () => {
      const step = (shelf.querySelector('.item') || shelf.firstChild).getBoundingClientRect().width + 28;
      shelf.scrollBy({ left: +b.dataset.dir * step * 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }));
    shelf.addEventListener('scroll', () => { queueFlow(); updateCtrl(wrap, shelf); }, { passive: true });
    updateCtrl(wrap, shelf);
  });
  function updateCtrl(wrap, shelf) {
    const [l, r] = wrap.querySelectorAll('.series-ctrl button');
    l.disabled = shelf.scrollLeft < 4;
    r.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 4;
  }

  // coverflow tilt: each tile turns toward the centre of its shelf
  let flowQueued = false;
  function queueFlow() { if (!flowQueued) { flowQueued = true; requestAnimationFrame(flow); } }
  function flow() {
    flowQueued = false;
    shelfEls.forEach((shelf) => {
      const r = shelf.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      shelf.querySelectorAll('.item').forEach((li) => {
        const art = li.querySelector('.art');
        const b = li.getBoundingClientRect();
        const d = Math.max(-1, Math.min(1, (b.left + b.width / 2 - cx) / (r.width / 2)));
        art.style.transform = reduceMotion ? '' : 'rotateY(' + (-d * 26).toFixed(2) + 'deg) translateZ(' + (-Math.abs(d) * 40).toFixed(1) + 'px)';
      });
    });
  }
  window.addEventListener('resize', () => { queueFlow(); shelfEls.forEach((s) => updateCtrl(s.parentElement, s)); });
  flow();

  // mouse drag-to-scroll on shelves
  let shelfDragMoved = false;
  shelfEls.forEach((shelf) => {
    let st = null;
    shelf.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      st = { x: e.clientX, left: shelf.scrollLeft, id: e.pointerId };
      shelfDragMoved = false;
    });
    shelf.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x;
      if (!shelfDragMoved && Math.abs(dx) > 6) {
        shelfDragMoved = true;
        shelf.classList.add('dragging');
        try { shelf.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      if (shelfDragMoved) shelf.scrollLeft = st.left - dx;
    });
    const end = () => {
      if (!st) return;
      st = null;
      shelf.classList.remove('dragging');
      setTimeout(() => { shelfDragMoved = false; }, 0);
    };
    shelf.addEventListener('pointerup', end);
    shelf.addEventListener('pointercancel', end);
  });

  // ── films ──
  const filmsEl = $('films-list');
  if (!films.length) $('films').hidden = true;
  films.slice(0, 2).forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'film';
    b.setAttribute('aria-label', '打开 ' + s.title + ' ' + s.kind);
    b.innerHTML = '<span class="art" style="background:' + esc(s.art || '#E6E6EA') + '">' + artHTML(s, { noPoster: true, noTitle: true, noLabels: true }) + '</span>' +
      '<span class="cap"><span class="cap-title">' + esc(s.title) + '</span><span class="tag">' + esc(s.kind) + '</span><span class="cap-meta">' + esc(s.meta) + '</span></span>';
    b.addEventListener('click', () => openStage(SONGS.indexOf(s)));
    filmsEl.appendChild(b);
  });

  // ── audio player ──
  const audio = $('audio');
  const bars = $('bars');
  const BAR_N = window.innerWidth <= 760 ? 24 : 48;
  const barEls = [];
  for (let i = 0; i < BAR_N; i++) {
    const el = document.createElement('i');
    el.style.setProperty('--h', (25 + Math.round(70 * Math.abs(Math.sin(i * 0.47) * Math.cos(i * 0.13)))) + '%');
    el.style.setProperty('--d', ((i % 9) * 0.07) + 's');
    if (i % 7 === 3) el.className = 'acc';
    bars.appendChild(el);
    barEls.push(el);
  }
  let playIdx = 0;
  let actx = null, analyser = null, freq = null;
  const fmt = (t) => isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '--:--';
  function setNow(i, note) {
    const s = SONGS[i];
    $('now-title').textContent = s.title;
    $('now-sub').textContent = s.no + ' · ' + (note || (s.audio ? '--:--' : '音频待上传'));
  }
  function markPlaying() {
    const on = body.classList.contains('playing');
    tilesBySong.forEach((li, s) => li.classList.toggle('is-playing', on && SONGS[playIdx] === s));
  }
  function setPlaying(on) {
    body.classList.toggle('playing', on);
    $('play').setAttribute('aria-label', on ? '暂停' : '播放');
    $('st-play').textContent = (on && playIdx === stageIdx) ? '暂停' : '播放';
    markPlaying();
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
    if (!s.audio) {
      audio.pause();
      setNow(i, '音频待上传');
      body.classList.add('idle-wave');
      setPlaying(true);
      return;
    }
    body.classList.remove('idle-wave');
    if (audio.dataset.src !== s.audio) { audio.src = s.audio; audio.dataset.src = s.audio; }
    ensureAnalyser();
    if (actx && actx.state === 'suspended') actx.resume();
    audio.play().then(() => setPlaying(true)).catch(() => { setPlaying(false); setNow(i, '无法播放'); });
    setNow(i);
  }
  function togglePlay(i) {
    const target = (i === undefined) ? playIdx : i;
    if (body.classList.contains('playing') && target === playIdx) {
      audio.pause();
      body.classList.remove('idle-wave');
      setPlaying(false);
    } else playSong(target);
  }
  $('play').addEventListener('click', () => togglePlay());
  audio.addEventListener('timeupdate', () => { setNow(playIdx, fmt(audio.currentTime) + ' / ' + fmt(audio.duration)); syncLyrics(); });
  audio.addEventListener('ended', () => { setPlaying(false); playSong((playIdx + 1) % N); });
  (function barsLoop() {
    if (analyser && !audio.paused) {
      analyser.getByteFrequencyData(freq);
      const usable = Math.floor(freq.length * 0.7);
      barEls.forEach((el, i) => { el.style.transform = 'scaleY(' + (0.12 + freq[Math.floor(i / BAR_N * usable)] / 255 * 0.88).toFixed(3) + ')'; });
    } else if (!body.classList.contains('idle-wave')) barEls.forEach((el) => { el.style.transform = ''; });
    requestAnimationFrame(barsLoop);
  })();
  setNow(0);

  // ── dialog ──
  const stage = $('stage');
  const media = $('media');
  let stageIdx = 0;
  let lastFocus = null;
  function fillStage(i) {
    stageIdx = i;
    const s = SONGS[i];
    const video = hasVideo(s);
    media.className = 'media ' + (video ? 'video' : 'cover');
    media.style.background = s.art || '#E6E6EA';
    media.style.transform = '';
    if (video && s.bvid) {
      media.innerHTML = '<iframe src="https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(s.bvid) + '&autoplay=0&high_quality=1&danmaku=0" title="' + esc(s.title) + ' ' + esc(s.kind) + '" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>';
    } else {
      media.innerHTML = (s.poster && !video ? '<img src="' + esc(s.poster) + '" alt="' + esc(s.title) + ' 海报">' : motif(s.motif)) +
        '<span class="glare"></span>' + (s.poster && !video ? '' : '<span class="vtitle">' + esc(s.title) + '</span>') +
        (video ? '<span class="soon">' + esc(s.kind) + ' 即将上线</span>' : '');
    }
    const se = SERIES.find((x) => x.id === s.series);
    $('st-no').textContent = (se ? se.name + ' · ' : '') + s.no + ' · ' + s.kind;
    $('st-title').textContent = s.title;
    $('st-meta').innerHTML = esc(s.credits) + '<br>' + esc(s.meta);
    const bili = s.bilibili || (s.bvid ? 'https://www.bilibili.com/video/' + s.bvid : (SITE.links || {}).bilibili);
    const ne = s.netease || (SITE.links || {}).netease;
    [[$('st-bili'), bili], [$('st-ne'), ne]].forEach(([el, url]) => {
      if (url) { el.href = url; el.removeAttribute('aria-disabled'); } else { el.removeAttribute('href'); el.setAttribute('aria-disabled', 'true'); }
    });
    $('st-play').textContent = (body.classList.contains('playing') && playIdx === i) ? '暂停' : '播放';
    renderLyrics(s.lyrics || '');
  }
  function openStage(i) {
    lastFocus = document.activeElement;
    fillStage(i);
    stage.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    $('close').focus();
  }
  function closeStage() {
    stage.hidden = true;
    media.innerHTML = '';
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $('close').addEventListener('click', closeStage);
  stage.addEventListener('click', (e) => { if (e.target === stage) closeStage(); });
  $('st-prev').addEventListener('click', () => fillStage((stageIdx - 1 + N) % N));
  $('st-next').addEventListener('click', () => fillStage((stageIdx + 1) % N));
  $('st-play').addEventListener('click', () => togglePlay(stageIdx));
  document.addEventListener('keydown', (e) => {
    if (stage.hidden) return;
    if (e.key === 'Escape') closeStage();
    else if (e.key === 'ArrowLeft') fillStage((stageIdx - 1 + N) % N);
    else if (e.key === 'ArrowRight') fillStage((stageIdx + 1) % N);
  });
  window.addEventListener('pointermove', (e) => {
    if (stage.hidden || !media.classList.contains('cover') || e.pointerType !== 'mouse') return;
    const x = e.clientX / window.innerWidth, y = e.clientY / window.innerHeight;
    media.style.transform = 'rotateX(' + ((0.5 - y) * 24).toFixed(1) + 'deg) rotateY(' + ((x - 0.5) * 32).toFixed(1) + 'deg)';
    const g = media.querySelector('.glare');
    if (g) g.style.background = 'radial-gradient(circle at ' + Math.round(x * 100) + '% ' + Math.round(y * 100) + '%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 45%)';
  });

  // ── lyrics (plain text or LRC) ──
  const lyricsEl = $('lyrics');
  let lyricLines = [];
  let lyricOn = -1;
  function renderLyrics(text) {
    lyricLines = []; lyricOn = -1; lyricsEl.innerHTML = ''; lyricsEl.scrollTop = 0;
    const raw = text.replace(/\r/g, '').trim();
    if (!raw) { lyricsEl.className = 'lyrics untimed'; lyricsEl.innerHTML = '<p class="empty">歌词待补充</p>'; return; }
    let timed = false;
    raw.split('\n').forEach((line) => {
      if (/^\[(ar|ti|al|by|offset|length|re|ve):/i.test(line.trim())) return;
      const stamps = [];
      const content = line.replace(/\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]/g, (m, mm, ss) => { stamps.push(+mm * 60 + parseFloat(ss)); return ''; }).trim();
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
    if (lyricOn >= 0) lyricLines[lyricOn].el.classList.remove('on');
    lyricOn = k;
    if (k >= 0) {
      const el = lyricLines[k].el;
      el.classList.add('on');
      lyricsEl.scrollTo({ top: el.offsetTop - lyricsEl.offsetTop - lyricsEl.clientHeight / 2 + el.clientHeight / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  // ── custom cursor ──
  if (finePointer) {
    body.classList.add('has-cursor');
    const cur = $('cursor');
    let cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; });
    document.addEventListener('pointerover', (e) => { cur.classList.toggle('big', !!(e.target.closest && e.target.closest('button, a'))); });
    document.addEventListener('pointerleave', () => { cx = -100; cy = -100; });
    (function loop() { cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
  }
})();
