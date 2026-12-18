// Day / night theme switcher. Loaded in <head> so the saved theme applies before first paint.
(() => {
  const KEY = 'numerologist-theme';
  const root = document.documentElement;
  const systemNight = matchMedia('(prefers-color-scheme: dark)');
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}

  const current = () => root.dataset.theme === 'night' ? 'night' : 'day';
  const apply = theme => {
    root.dataset.theme = theme;
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      const night = theme === 'night';
      btn.setAttribute('aria-pressed', String(night));
      btn.title = night ? 'Switch to day mode' : 'Switch to night mode';
    });
  };

  apply(saved === 'night' || saved === 'day' ? saved : (systemNight.matches ? 'night' : 'day'));

  systemNight.addEventListener('change', e => {
    let stored = null;
    try { stored = localStorage.getItem(KEY); } catch {}
    if (!stored) apply(e.matches ? 'night' : 'day');
  });

  const icon = '<span class="theme-toggle-track" aria-hidden="true">'
    + '<span class="theme-toggle-knob"></span>'
    + '<svg class="theme-sun" viewBox="0 0 24 24" width="14" height="14"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>'
    + '<svg class="theme-moon" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/></svg>'
    + '</span>';

  const mount = () => {
    document.querySelectorAll('.masthead, .guide-header .wrap').forEach(header => {
      if (header.querySelector('.theme-toggle')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-toggle';
      btn.innerHTML = icon + '<span class="visually-hidden">Night mode</span>';
      btn.addEventListener('click', () => {
        const next = current() === 'night' ? 'day' : 'night';
        root.classList.add('theme-switching');
        apply(next);
        try { localStorage.setItem(KEY, next); } catch {}
        setTimeout(() => root.classList.remove('theme-switching'), 450);
      });
      const link = header.querySelector(':scope > .header-link');
      const actions = document.createElement('div');
      actions.className = 'header-actions';
      if (link) { link.before(actions); actions.append(btn, link); }
      else { actions.append(btn); header.append(actions); }
    });
    apply(current());
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
