// Records the reader's approximate country on every content page. On the
// homepage, it also lists the countries and keeps that list current.
const countries = document.getElementById('visitor-countries');
const countryList = document.getElementById('visitor-country-list');
const countryCount = document.getElementById('journey-country-count');
const refreshInterval = 30_000;
const optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
let shownCountries = '';

function showCountries(codes) {
  const key = codes.join();
  if (codes.length === 0 || key === shownCountries) return;
  shownCountries = key;
  // The founder timeline ships with a known count; only ever raise it.
  if (countryCount && codes.length > Number(countryCount.textContent)) countryCount.textContent = codes.length;
  const labels = codes.map(code => names?.of(code) ?? code).sort((first, second) => first.localeCompare(second, 'en'));
  countryList.replaceChildren(...labels.map(label => {
    const entry = document.createElement('li');
    entry.textContent = label;
    return entry;
  }));
  countries.hidden = false;
}

async function updateVisitorStats(method) {
  try {
    const response = await fetch('/api/visitor-stats', { method, keepalive: method === 'POST' });
    if (!response.ok || !countryList) return;
    showCountries((await response.json()).countries);
  } catch { /* Keep whatever is already shown; the next refresh tries again. */ }
}

async function start() {
  if (!optedOut) await updateVisitorStats('POST');
  else if (countryList) await updateVisitorStats('GET');
  if (!countryList) return;

  const refresh = () => {
    if (document.visibilityState === 'visible') updateVisitorStats('GET');
  };
  setInterval(refresh, refreshInterval);
  document.addEventListener('visibilitychange', refresh);
}

if (document.prerendering) {
  document.addEventListener('prerenderingchange', start, { once: true });
} else {
  start();
}
