import { lifePath, localDateValue, monthCalendar, nameNumbers } from './numerology-math.js';

const themes = [
  ['Beginnings', 'What could you start with one step small enough to take this week?'],
  ['Cooperation', 'Whose perspective might change the way you approach a decision?'],
  ['Expression', 'What idea would you enjoy sharing before it feels finished?'],
  ['Structure', 'What simple routine would make an ordinary day feel steadier?'],
  ['Change', 'What could you try for a month without committing to it long-term?'],
  ['Care', 'Which responsibility could you share instead of carrying alone?'],
  ['Reflection', 'What question deserves a little quiet before you answer it?'],
  ['Stewardship', 'Where could you use your time or resources more deliberately?'],
  ['Completion', 'What could you finish, hand off, or leave behind?'],
];

const form = document.getElementById('chart-form');
const date = document.getElementById('chart-dob');
const name = document.getElementById('chart-name');
const month = document.getElementById('chart-month');
const year = document.getElementById('chart-year');
const printButton = document.getElementById('chart-print');
const status = document.getElementById('chart-status');
const empty = document.getElementById('chart-empty');
const report = document.getElementById('chart-report');
const heading = document.getElementById('chart-report-title');
const period = document.getElementById('chart-period');
const numbers = document.getElementById('chart-numbers');
const nameStatus = document.getElementById('chart-name-status');
const calendar = document.getElementById('personal-month-calendar');
const range = document.getElementById('chart-range');
const months = document.getElementById('chart-months');
const today = new Date();
const formatter = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

date.max = localDateValue(today);
month.value = today.getMonth() + 1;
year.value = today.getFullYear();
document.getElementById('build-chart').disabled = false;

function formatMonth({ year, month }) {
  return formatter.format(new Date(Date.UTC(year, month - 1, 1)));
}

function makeText(tag, value, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  return element;
}

function chartNumber(label, value, note) {
  const item = document.createElement('div');
  item.append(makeText('dt', label), makeText('dd', value, 'chart-number'), makeText('dd', note, 'chart-number-note'));
  return item;
}

function monthEntry(entry) {
  const [theme, prompt] = themes[entry.number - 1];
  const item = document.createElement('li');
  const monthLabel = makeText('time', formatMonth(entry));
  monthLabel.dateTime = `${entry.year}-${String(entry.month).padStart(2, '0')}`;
  item.append(monthLabel, makeText('h3', `${entry.number} · ${theme}`), makeText('p', prompt), makeText('small', `Personal Year ${entry.yearNumber}`));
  if (entry.year === today.getFullYear() && entry.month === today.getMonth() + 1) {
    item.classList.add('chart-current-month');
    monthLabel.setAttribute('aria-current', 'date');
    item.append(makeText('span', 'This month', 'chart-current-label'));
  }
  return item;
}

form.addEventListener('input', () => {
  if (report.hidden) return;
  status.textContent = 'Inputs changed. Build the chart again to update your results.';
  report.hidden = true;
  calendar.hidden = true;
  empty.hidden = false;
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const birth = lifePath(date.value);
  const nameResult = nameNumbers(name.value);
  const entries = monthCalendar(birth.month, birth.day, year.valueAsNumber, Number(month.value));
  const [first] = entries;
  const start = formatMonth(first);
  const nameRows = [
    chartNumber('Expression', nameResult.expression || '—', 'All letters in the birth name.'),
    chartNumber('Soul Urge', nameResult.soulUrge || '—', 'Vowels in the birth name.'),
    chartNumber('Personality', nameResult.personality || '—', 'Consonants in the birth name.'),
  ];
  numbers.replaceChildren(
    chartNumber('Life Path', birth.number, 'From your full birth date.'),
    chartNumber('Birthday Number', birth.day, 'The day of the month you were born.'),
    chartNumber('Personal Year', first.yearNumber, `For ${first.year}.`),
    chartNumber('Personal Month', first.number, `For ${start}.`),
    ...(nameResult.expression ? nameRows : []),
  );
  period.textContent = `Chart for ${start}`;
  nameStatus.textContent = nameResult.expression
    ? ''
    : name.value.trim() ? 'No letters from A to Z were found in the name provided. Try a Latin-alphabet transliteration, or leave the name blank.' : 'Name numbers were not included.';
  range.textContent = `${start} – ${formatMonth(entries.at(-1))}`;
  months.replaceChildren(...entries.map(monthEntry));
  empty.hidden = true;
  report.hidden = false;
  calendar.hidden = false;
  status.textContent = 'Your chart and twelve-month calendar are ready.';
  heading.focus();
});

printButton.addEventListener('click', () => {
  if (!report.hidden) window.print();
});
