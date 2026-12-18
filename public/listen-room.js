// Home page listening room: a native audio player for The Numerology Chick podcast.
(() => {
  const root = document.getElementById('listen-player');
  const audio = document.getElementById('listen-audio');
  if (!root || !audio) return;
  const $ = id => document.getElementById(id);
  const play = $('np-play'), seek = $('np-seek'), current = $('np-current'), total = $('np-total');
  const title = $('np-title'), meta = $('np-meta'), kicker = $('np-kicker'), status = $('np-status'), list = $('np-list');
  const speeds = [1, 1.25, 1.5, 0.75];
  let speedIndex = 0, episodes = [], active = 0, seeking = false;

  const clock = s => {
    if (!Number.isFinite(s)) return '--:--';
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  };
  const metaLabel = ep => ep.duration || 'Full episode';

  const setPlaying = on => {
    root.classList.toggle('is-playing', on);
    play.setAttribute('aria-label', on ? 'Pause episode' : 'Play episode');
    list.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-current', String(i === active && on)));
  };

  const load = (index, autoplay) => {
    const ep = episodes[index];
    if (!ep) return;
    active = index;
    audio.src = ep.audio;
    title.textContent = ep.title;
    meta.textContent = metaLabel(ep);
    kicker.textContent = index === 0 ? 'Latest episode' : 'Now selected';
    seek.value = 0; current.textContent = '0:00'; total.textContent = '--:--';
    list.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-active', i === index));
    if (autoplay) start();
  };

  const start = () => {
    status.textContent = 'Loading…';
    audio.play().then(() => { status.textContent = ''; }).catch(() => {
      status.textContent = 'This episode could not start. Please try again.';
      setPlaying(false);
    });
  };

  play.addEventListener('click', () => audio.paused ? start() : audio.pause());
  $('np-back').addEventListener('click', () => { audio.currentTime = Math.max(0, audio.currentTime - 15); });
  $('np-fwd').addEventListener('click', () => { if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 30); });
  $('np-speed').addEventListener('click', e => {
    speedIndex = (speedIndex + 1) % speeds.length;
    audio.playbackRate = speeds[speedIndex];
    e.currentTarget.textContent = `${speeds[speedIndex]}×`;
    e.currentTarget.setAttribute('aria-label', `Playback speed ${speeds[speedIndex]}x`);
  });

  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('waiting', () => { status.textContent = 'Loading…'; });
  audio.addEventListener('playing', () => { status.textContent = ''; });
  audio.addEventListener('loadedmetadata', () => { total.textContent = clock(audio.duration); audio.playbackRate = speeds[speedIndex]; });
  audio.addEventListener('timeupdate', () => {
    if (seeking || !Number.isFinite(audio.duration)) return;
    seek.value = String(Math.round(audio.currentTime / audio.duration * 1000) / 10);
    seek.style.setProperty('--progress', `${seek.value}%`);
    current.textContent = clock(audio.currentTime);
  });
  audio.addEventListener('ended', () => { if (active + 1 < episodes.length) load(active + 1, true); });
  audio.addEventListener('error', () => { status.textContent = 'This episode is not available right now. Try another one below.'; setPlaying(false); });
  seek.addEventListener('input', () => {
    seeking = true;
    seek.style.setProperty('--progress', `${seek.value}%`);
    if (Number.isFinite(audio.duration)) current.textContent = clock(seek.value / 100 * audio.duration);
  });
  seek.addEventListener('change', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = seek.value / 100 * audio.duration;
    seeking = false;
  });

  fetch(root.dataset.src).then(r => r.ok ? r.json() : Promise.reject()).then(data => {
    episodes = Array.isArray(data.episodes) ? data.episodes : [];
    if (!episodes.length) return;
    list.replaceChildren(...episodes.map((ep, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      const t = document.createElement('span'); t.className = 'np-ep-title'; t.textContent = ep.title;
      const m = document.createElement('span'); m.className = 'np-ep-meta'; m.textContent = metaLabel(ep);
      b.append(t, m);
      b.addEventListener('click', () => {
        if (i === active && audio.src === ep.audio) { audio.paused ? start() : audio.pause(); return; }
        load(i, true);
      });
      li.append(b);
      return li;
    }));
    const playingNow = !audio.paused;
    if (!playingNow) load(0, false);
    else list.firstElementChild?.classList.add('is-active');
    root.classList.add('has-list');
  }).catch(() => {});
})();
