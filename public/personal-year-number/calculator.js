import { daysInMonth, personalYear, reduceNumber } from '/numerology-math.js';

const form = document.getElementById('year-form');
const fields = document.getElementById('year-fields');
const month = document.getElementById('year-month');
const day = document.getElementById('year-day');
const year = document.getElementById('year-target');
const result = document.getElementById('year-result');
const title = document.getElementById('year-result-title');
const equation = document.getElementById('year-equation');
const prompt = document.getElementById('year-prompt');
const share = document.getElementById('year-share');
const shareStatus = document.getElementById('year-share-status');

const requestedYear = new URLSearchParams(location.search).get('year');
year.value = /^[1-9]\d{0,3}$/.test(requestedYear ?? '') ? requestedYear : new Date().getFullYear();

function syncDayLimit() {
  const monthNumber = Number(month.value);
  day.max = monthNumber ? daysInMonth(2000, monthNumber) : 31;
  day.placeholder = `1–${day.max}`;
}

form.addEventListener('input', () => {
  syncDayLimit();
  result.hidden = true;
  shareStatus.textContent = '';
});

form.addEventListener('submit', event => {
  event.preventDefault();
  syncDayLimit();
  if (!form.reportValidity()) return;

  const calendarYear = year.valueAsNumber;
  const parts = [Number(month.value), day.valueAsNumber, calendarYear].map(value => reduceNumber(value));
  const total = parts.reduce((sum, value) => sum + value, 0);
  const number = personalYear(Number(month.value), day.valueAsNumber, calendarYear);
  const theme = document.getElementById(`year-theme-${number}`);

  title.textContent = `${calendarYear}: ${theme.textContent}`;
  equation.textContent = `Reduced birth month, birth day, and calendar year: ${parts.join(' + ')} = ${total}${total === number ? '' : ` → ${number}`}.`;
  prompt.textContent = theme.nextElementSibling.textContent;
  result.hidden = false;
  title.focus();
});

if (navigator.clipboard?.writeText) {
  share.parentElement.hidden = false;
  share.addEventListener('click', async () => {
    const url = new URL(document.querySelector('link[rel="canonical"]').href);
    url.searchParams.set('year', year.valueAsNumber);
    url.hash = 'calculator';
    try {
      await navigator.clipboard.writeText(url.href);
      shareStatus.textContent = 'Calculator link copied. It doesn’t include your birthday or result.';
    } catch {
      shareStatus.textContent = 'Couldn’t copy the link. You can copy the page address instead.';
    }
  });
}

syncDayLimit();
fields.disabled = false;
