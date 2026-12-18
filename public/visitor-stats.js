const countries = document.getElementById('visitor-countries');
const countryList = document.getElementById('visitor-country-list');

async function showVisitorStats() {
  try {
    const optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
    const response = await fetch('/api/visitor-stats', { method: optedOut ? 'GET' : 'POST' });
    if (!response.ok) throw new Error('Visit stats unavailable');
    const data = await response.json();

    if (data.countries.length > 0) {
      const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
      const labels = data.countries.map(country => names?.of(country) ?? country).sort((first, second) => first.localeCompare(second, 'en'));
      labels.forEach(label => {
        const entry = document.createElement('li');
        entry.textContent = label;
        countryList.append(entry);
      });
      countries.hidden = false;
    }
  } catch {
    countries.hidden = true;
  }
}

if (document.prerendering) {
  document.addEventListener('prerenderingchange', showVisitorStats, { once: true });
} else {
  showVisitorStats();
}
