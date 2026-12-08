(function () {
  'use strict';
  const SONGS = window.SONGS || [];
  const SITE = window.SITE || {};
  const N = SONGS.length;
  const STEP = 360 / N;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ── palette & site text ──
  const rootStyle = document.documentElement.style;
  Object.entries(SITE.palette || {}).forEach(([k, v]) => rootStyle.setProperty('--' + k, v));
  const nameEl = $('name');
  nameEl.setAttribute('aria-label', SITE.name || 'Snowda3n');
  (SITE.name || 'Snowda3n').split('').forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.setAttribute('aria-hidden', 'true');
    s.style.animationDelay = (i * 0.12) + 's';
    if (ch === '3') s.className = 'accent';
    nameEl.appendChild(s);
  });
  $('tagline').textContent = SITE.tagline || '';
  document.querySelectorAll('[data-link]').forEach((a) => {
    const url = (SITE.links || {})[a.dataset.link];
    if (url) a.href = url; else a.setAttribute('aria-disabled', 'true');
  });

  // ── globe ──
  const globe = $('globe');
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('span');
    s.style.transform = 'rotateY(' + (i * 15) + 'deg)';
    globe.appendChild(s);
  }
  const eq = document.createElement('span');
  eq.style.transform = 'rotateX(90deg)';
  globe.appendChild(eq);

  // ── motifs ──
  function motif(m) {
    switch (m) {
      case 'sphere': return '<i class="mo sphere"></i><i class="mo orbit"></i>';
      case 'horizon': return '<i class="mo arc"></i><i class="mo hl"></i><i class="mo hl hl2"></i><i class="mo hl hl3"></i>';
      case 'circle': return '<i class="mo circ"></i><i class="mo dot"></i><i class="mo diag"></i>';
      case 'ink': return '<i class="mo ink"></i><i class="mo seal"></i>';
      case 'leaf': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 C 48 100, 30 60, 8 30" vector-effect="non-scaling-stroke"/><path d="M50 138 C 54 96, 70 64, 94 44" vector-effect="non-scaling-stroke"/><path d="M50 138 C 50 90, 56 50, 44 6" vector-effect="non-scaling-stroke"/></g><circle cx="44" cy="8" r="2.2" fill="#B8862A"/></svg>';
      case 'crescent': return '<svg class="mo crescent" viewBox="0 0 100 100" aria-hidden="true"><path d="M62 12 A 38 38 0 1 0 62 88 A 30 30 0 1 1 62 12 Z" fill="rgba(255,255,255,.35)" stroke="rgba(23,24,28,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/><circle cx="84" cy="22" r="1.6" fill="#B8862A"/></svg>';
      case 'tree': return '<svg class="mo leaf" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g fill="none" stroke="rgba(23,24,28,.55)" stroke-width="1"><path d="M50 138 L 50 40" vector-effect="non-scaling-stroke"/><path d="M50 96 C 40 84, 30 80, 18 78" vector-effect="non-scaling-stroke"/><path d="M50 78 C 62 66, 72 62, 86 60" vector-effect="non-scaling-stroke"/><path d="M50 58 C 42 46, 36 40, 28 34" vector-effect="non-scaling-stroke"/><path d="M50 40 C 54 28, 58 20, 64 10" vector-effect="non-scaling-stroke"/></g><circle cx="64" cy="10" r="2.2" fill="#B8862A"/></svg>';
      default: return '';
    }
  }
  const hasVideo = (s) => s.kind === 'PV' || s.kind === 'MV';

  // ── cards & index ──
  const ring = $('ring');
  const index = $('index');
  const cards = SONGS.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card';
    b.style.background = s.art || '#E6E6EA';
    b.innerHTML =
      (s.poster ? '' : motif(s.motif)) +
      (s.poster ? '<img src="' + esc(s.poster) + '" alt="" loading="lazy" draggable="false">' : '') +
      '<span class="sheen" style="animation-delay:' + (i * 1.3) + 's"></span>' +
      (s.poster ? '' : '<span class="vtitle">' + esc(s.title) + '</span>') +
      '<span class="no">' + esc(s.no) + '</span><span class="kind">' + esc(s.kind) + '</span>';
    b.addEventListener('click', () => {
      if (moved) return;
      if (i === front) openStage(i); else snapTo(i);
    });
    ring.appendChild(b);

    const nb = document.createElement('button');
    nb.type = 'button';
    nb.innerHTML = '<span class="lbl">' + esc(s.title) + '</span><span class="bar"></span><span>' + esc(s.no) + '</span>';
    nb.addEventListener('click', () => snapTo(i));
    index.appendChild(nb);
    return b;
  });
  const indexBtns = Array.from(index.children);

  // ── ring state ──
  let R = 460;
  let angle = 0;
  let mode = 'auto';
  let front = -1;
  let moved = false;
  let hovering = false;
  let resumeTimer = null;

  function layout() {
    R = window.innerWidth <= 760 ? 230 : Math.min(460, Math.max(320, window.innerWidth * 0.32));
    front = -1;
    render();
  }
  const frontIdx = (a) => ((Math.round(-a / STEP) % N) + N) % N;

  function render() {
    ring.style.transition = mode === 'snap' ? 'transform .8s cubic-bezier(.2,.8,.2,1)' : 'none';
    ring.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + angle + 'deg)';
    const f = frontIdx(angle);
    if (f !== front) {
      front = f;
      cards.forEach((c, i) => {
        const isF = i === f;
        c.style.transform = 'rotateY(' + (i * STEP) + 'deg) translateZ(' + R + 'px) scale(' + (isF ? 1.08 : 0.94) + ')';
        c.style.opacity = isF ? 1 : 0.8;
        c.setAttribute('aria-label', (isF ? '打开 ' : '转到 ') + SONGS[i].title);
        c.tabIndex = isF ? 0 : -1;
      });
      indexBtns.forEach((b, i) => b.setAttribute('aria-current', i === f ? 'true' : 'false'));
      const s = SONGS[f];
      $('cap-no').textContent = s.no + ' / ' + String(N).padStart(2, '0') + ' · ' + s.kind;
      $('cap-title').textContent = s.title;
      $('cap-meta').textContent = s.credits + ' · ' + s.meta;
      $('cap-open').textContent = hasVideo(s) ? '点卡片 ▸ 观看 ' + s.kind : '点卡片 ▸ 打开封面';
    }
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
      if (!hovering && !dragging && stage.hidden && about.hidden) mode = 'auto';
    }, ms || 3500);
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(64, now - last);
    last = now;
    if (mode === 'auto' && !reduceMotion && stage.hidden && about.hidden && !document.hidden) {
      angle -= 0.0045 * dt * (360 / 80);
      render();
    }
    requestAnimationFrame(tick);
  }

  // ── drag / wheel / keys ──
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
    dragging = { x: e.clientX, a: angle, id: e.pointerId, captured: false };
    moved = false;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const dx = e.clientX - dragging.x;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      try { area.setPointerCapture(e.pointerId); dragging.captured = true; } catch (err) { /* ignore */ }
    }
    if (moved) {
      mode = 'drag';
      angle = dragging.a + dx * (window.innerWidth <= 760 ? 0.45 : 0.25);
      render();
    }
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = null;
    if (moved) {
      snapTo(frontIdx(angle));
      setTimeout(() => { moved = false; }, 0);
    }
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  let lastWheel = 0;
  area.addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastWheel < 380 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) return;
    lastWheel = now;
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
    snapTo((frontIdx(angle) + d + N) % N);
  }, { passive: false });

  $('prev').addEventListener('click', () => snapTo((frontIdx(angle) - 1 + N) % N));
  $('next').addEventListener('click', () => snapTo((frontIdx(angle) + 1) % N));
  $('cap-open').addEventListener('click', () => openStage(frontIdx(angle)));

  document.addEventListener('keydown', (e) => {
    if (!about.hidden) { if (e.key === 'Escape') closeAbout(); return; }
    if (!stage.hidden) {
      if (e.key === 'Escape') closeStage();
      else if (e.key === 'ArrowLeft') stageStep(-1);
      else if (e.key === 'ArrowRight') stageStep(1);
      return;
    }
    if (e.target.closest && e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowLeft') snapTo((frontIdx(angle) - 1 + N) % N);
    else if (e.key === 'ArrowRight') snapTo((frontIdx(angle) + 1) % N);
    else if (e.key === 'Enter' && document.activeElement === document.body) openStage(frontIdx(angle));
  });

  // ── audio player ──
  const audio = $('audio');
  const body = document.body;
  const bars = $('bars');
  const BAR_N = window.innerWidth <= 760 ? 28 : 64;
  const barEls = [];
  for (let i = 0; i < BAR_N; i++) {
    const el = document.createElement('i');
    const h = 25 + Math.round(70 * Math.abs(Math.sin(i * 0.47) * Math.cos(i * 0.13)));
    el.style.setProperty('--h', h + '%');
    el.style.setProperty('--d', ((i % 9) * 0.07) + 's');
    if (i % 7 === 3) el.className = 'acc';
    bars.appendChild(el);
    barEls.push(el);
  }
  let playIdx = 0;
  let actx = null, analyser = null, freq = null;

  function setNow(i, note) {
    const s = SONGS[i];
    $('now-title').textContent = s.title;
    $('now-sub').textContent = s.no + ' · ' + (note || (s.audio ? '--:--' : '音频待上传'));
  }
  function fmt(t) {
    if (!isFinite(t)) return '--:--';
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + String(s).padStart(2, '0');
  }
  function setPlaying(on) {
    body.classList.toggle('playing', on);
    $('play').setAttribute('aria-label', on ? '暂停' : '播放');
    $('st-play').textContent = on ? '暂停' : '播放';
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
      setPlaying(true);
      body.classList.add('idle-wave');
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
    const isOn = body.classList.contains('playing');
    if (isOn && target === playIdx) {
      audio.pause();
      setPlaying(false);
      body.classList.remove('idle-wave');
    } else {
      playSong(target);
    }
  }
  $('play').addEventListener('click', () => togglePlay());
  audio.addEventListener('timeupdate', () => { setNow(playIdx, fmt(audio.currentTime) + ' / ' + fmt(audio.duration)); syncLyrics(); });
  audio.addEventListener('ended', () => { setPlaying(false); playSong((playIdx + 1) % N); });

  function barsLoop() {
    if (analyser && !audio.paused) {
      analyser.getByteFrequencyData(freq);
      const usable = Math.floor(freq.length * 0.7);
      barEls.forEach((el, i) => {
        const v = freq[Math.floor(i / BAR_N * usable)] / 255;
        el.style.transform = 'scaleY(' + (0.12 + v * 0.88).toFixed(3) + ')';
      });
    } else if (!body.classList.contains('idle-wave')) {
      barEls.forEach((el) => { el.style.transform = ''; });
    }
    requestAnimationFrame(barsLoop);
  }
  setNow(0);

  // ── song dialog ──
  const stage = $('stage');
  const about = $('about');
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
      media.innerHTML = '<iframe src="https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(s.bvid) +
        '&autoplay=0&high_quality=1&danmaku=0" title="' + esc(s.title) + ' ' + esc(s.kind) + '" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>';
    } else {
      media.innerHTML =
        (s.poster ? '<img src="' + esc(s.poster) + '" alt="' + esc(s.title) + ' 海报">' : motif(s.motif)) +
        '<span class="glare"></span>' +
        (s.poster ? '' : '<span class="vtitle">' + esc(s.title) + '</span>') +
        (video ? '<span class="soon">' + esc(s.kind) + ' 即将上线</span>' : '');
    }
    $('st-no').textContent = s.no + ' / ' + String(N).padStart(2, '0') + ' · ' + s.kind;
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

  // ── lyrics (plain text or LRC) ──
  const lyricsEl = $('lyrics');
  let lyricLines = [];
  let lyricOn = -1;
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
    if (timed) lyricLines = lyricLines.filter((l) => l.t !== null || l.text === '').sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9)).filter((l) => l.t !== null);
    lyricsEl.className = 'lyrics' + (timed ? '' : ' untimed');
    lyricLines.forEach((l, i) => {
      const p = document.createElement('p');
      if (!l.text) { p.className = 'gap'; }
      else p.textContent = l.text;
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
    $('close').focus();
  }
  function closeStage() {
    stage.hidden = true;
    media.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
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

  function openAbout(e) {
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    about.hidden = false;
    $('about-close').focus();
  }
  function closeAbout() {
    about.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('about-link').addEventListener('click', openAbout);
  $('about-close').addEventListener('click', closeAbout);
  about.addEventListener('click', (e) => { if (e.target === about) closeAbout(); });

  // cover tilt + glare
  window.addEventListener('pointermove', (e) => {
    if (stage.hidden || !media.classList.contains('cover') || e.pointerType !== 'mouse') return;
    const x = e.clientX / window.innerWidth, y = e.clientY / window.innerHeight;
    media.style.transform = 'rotateX(' + ((0.5 - y) * 24).toFixed(1) + 'deg) rotateY(' + ((x - 0.5) * 32).toFixed(1) + 'deg)';
    const g = media.querySelector('.glare');
    if (g) g.style.background = 'radial-gradient(circle at ' + Math.round(x * 100) + '% ' + Math.round(y * 100) + '%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 45%)';
  });

  // ── custom cursor ──
  if (finePointer) {
    body.classList.add('has-cursor');
    const cur = $('cursor');
    let cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; });
    document.addEventListener('pointerover', (e) => {
      cur.classList.toggle('big', !!(e.target.closest && e.target.closest('button, a, .card')));
    });
    document.addEventListener('pointerleave', () => { cx = -100; cy = -100; });
    (function loop() {
      cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      requestAnimationFrame(loop);
    })();
  }

  window.addEventListener('resize', layout);
  layout();
  requestAnimationFrame(tick);
  requestAnimationFrame(barsLoop);
})();
