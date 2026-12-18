import { dayCalendar, daysInMonth, localDateValue, reduceNumber } from './numerology-math.js';

const reflections = [
  ['Beginnings', 'What is one thing you can start before you feel completely ready?'],
  ['Cooperation', 'Where could you listen a little longer before offering an answer?'],
  ['Expression', 'What idea would you enjoy putting into words today?'],
  ['Structure', 'What small task would make tomorrow a little easier?'],
  ['Change', 'What familiar thing could you try in a different way?'],
  ['Care', 'Who could use a little support, including you?'],
  ['Reflection', 'What do you notice if you give one question ten quiet minutes?'],
  ['Stewardship', 'Where could you spend your time or attention more deliberately?'],
  ['Completion', 'What can you finish, hand off, or decide not to carry forward?'],
];

const form = document.getElementById('cycle-form');
const birthMonth = document.getElementById('birth-month');
const birthDay = document.getElementById('birth-day');
const dateInput = document.getElementById('cycle-date');
const example = document.getElementById('cycle-example');
const submit = document.getElementById('cycle-submit');
const reading = document.getElementById('cycle-reading');
const empty = document.getElementById('cycle-empty');
const title = document.getElementById('cycle-theme');
const calendar = document.getElementById('cycle-calendar');
const monthTitle = document.getElementById('cycle-calendar-title');
const daysGrid = document.getElementById('cycle-days');
const detail = document.getElementById('cycle-day-detail');
const status = document.getElementById('cycle-status');
const previous = document.getElementById('cycle-prev');
const next = document.getElementById('cycle-next');
const firstYear = Number(dateInput.min.slice(0, 4));
const lastYear = Number(dateInput.max.slice(0, 4));
const dates = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' });
const months = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
let view;
let preferredDay;

dateInput.value = localDateValue(new Date());
submit.disabled = false;
example.disabled = false;

function isoDate(year, month, day) {
  return [year, month, day].map(part => String(part).padStart(2, '0')).join('-');
}

function utcDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

function reduction(sum) {
  return sum === reduceNumber(sum) ? String(sum) : `${sum} → ${reduceNumber(sum)}`;
}

function selectDay(day) {
  const { year, month, yearNumber, monthNumber, days } = view;
  const number = days[day - 1];
  const [theme, prompt] = reflections[number - 1];
  const label = dates.format(utcDate(year, month, day));
  const yearSum = [Number(birthMonth.value), birthDay.valueAsNumber, year].map(value => reduceNumber(value));
  const heading = `${number} · ${theme}`;
  dateInput.value = isoDate(year, month, day);
  document.getElementById('cycle-selected').textContent = label;
  title.textContent = heading;
  document.getElementById('cycle-prompt').textContent = prompt;
  document.getElementById('cycle-equation').textContent = '';
  const calculations = [
    `Year: ${yearSum.join(' + ')} = ${reduction(yearSum.reduce((sum, value) => sum + value, 0))}`,
    `Month: ${yearNumber} + ${month} = ${reduction(yearNumber + month)}`,
    `Day: ${monthNumber} + ${day} = ${reduction(monthNumber + day)}`,
  ];
  document.getElementById('cycle-equation').append(...calculations.map(calculation => {
    const line = document.createElement('span');
    line.textContent = calculation;
    return line;
  }));
  daysGrid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  daysGrid.children[day - 1].setAttribute('aria-pressed', 'true');
  const detailHeading = document.createElement('h3');
  const detailPrompt = document.createElement('p');
  detailHeading.textContent = `${label} · ${heading}`;
  detailPrompt.textContent = prompt;
  detail.replaceChildren(detailHeading, detailPrompt);
}

function renderMonth(year, month, day) {
  const { yearNumber, monthNumber, days } = dayCalendar(Number(birthMonth.value), birthDay.valueAsNumber, year, month);
  view = { year, month, yearNumber, monthNumber, days };
  const start = utcDate(year, month, 1);
  monthTitle.textContent = months.format(start);
  previous.setAttribute('aria-disabled', String(year === firstYear && month === 1));
  next.setAttribute('aria-disabled', String(year === lastYear && month === 12));
  const today = localDateValue(new Date());
  daysGrid.replaceChildren(...days.map((number, index) => {
    const calendarDay = index + 1;
    const button = document.createElement('button');
    const dayContext = document.createElement('span');
    const numberLabel = document.createElement('small');
    button.type = 'button';
    button.dataset.day = calendarDay;
    button.setAttribute('aria-pressed', 'false');
    if (isoDate(year, month, calendarDay) === today) button.setAttribute('aria-current', 'date');
    if (index === 0) button.style.gridColumnStart = String(start.getUTCDay() + 1);
    dayContext.className = 'cycle-day-context';
    dayContext.textContent = ` ${monthTitle.textContent}, Personal Day `;
    numberLabel.textContent = number;
    button.append(String(calendarDay), dayContext, numberLabel);
    return button;
  }));
  selectDay(day);
  empty.hidden = true;
  reading.hidden = false;
  calendar.hidden = false;
  status.textContent = `${monthTitle.textContent} calendar ready.`;
}

function validateBirthday() {
  const selectedMonth = Number(birthMonth.value);
  birthDay.max = selectedMonth ? daysInMonth(2000, selectedMonth) : 31;
  birthDay.setCustomValidity(birthDay.validity.rangeOverflow ? 'That day does not occur in the selected birth month.' : '');
}

form.addEventListener('input', () => {
  validateBirthday();
  dateInput.setCustomValidity('');
  if (!view) return;
  view = undefined;
  reading.hidden = true;
  calendar.hidden = true;
  empty.hidden = false;
  status.textContent = 'Dates changed. Calculate again to refresh your calendar.';
});

form.addEventListener('submit', event => {
  event.preventDefault();
  validateBirthday();
  if (!form.reportValidity()) return;
  const [year, month, day] = dateInput.value.split('-').map(Number);
  if (!(year >= firstYear && year <= lastYear && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month))) {
    dateInput.setCustomValidity('Enter a valid date between 1900 and 9999.');
    dateInput.reportValidity();
    return;
  }
  preferredDay = day;
  renderMonth(year, month, day);
  title.focus();
});

example.addEventListener('click', () => {
  birthMonth.value = '7';
  birthDay.value = '14';
  dateInput.value = '2026-11-26';
  dateInput.setCustomValidity('');
  validateBirthday();
  form.requestSubmit();
});

daysGrid.addEventListener('click', event => {
  const button = event.target.closest('button[data-day]');
  if (view && button) {
    preferredDay = Number(button.dataset.day);
    selectDay(preferredDay);
  }
});

function moveMonth(offset) {
  if (!view) return;
  const target = utcDate(view.year, view.month + offset, 1);
  const year = target.getUTCFullYear();
  const month = target.getUTCMonth() + 1;
  if (year < firstYear || year > lastYear) return;
  const day = Math.min(preferredDay, daysInMonth(year, month));
  renderMonth(year, month, day);
}

previous.addEventListener('click', () => moveMonth(-1));
next.addEventListener('click', () => moveMonth(1));

function escapeCalendarText(text) {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
}

const encoder = new TextEncoder();

function foldCalendarLine(line) {
  let result = '';
  let length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) {
      result += '\r\n ';
      length = 1;
    }
    result += character;
    length += bytes;
  }
  return result;
}

document.getElementById('cycle-download').addEventListener('click', () => {
  if (!view) return;
  const { year, month, days } = view;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Numerologist.org//Personal Day Calendar//EN', 'CALSCALE:GREGORIAN'];
  days.forEach((number, index) => {
    const day = isoDate(year, month, index + 1).replaceAll('-', '');
    const [theme, prompt] = reflections[number - 1];
    lines.push('BEGIN:VEVENT', `UID:personal-day-${day}-${number}@numerologist.org`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`,
      `SUMMARY:Personal Day ${number} - ${theme}`, `DESCRIPTION:${escapeCalendarText(prompt)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const folded = lines.map(foldCalendarLine).join('\r\n');
  const url = URL.createObjectURL(new Blob([`${folded}\r\n`], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `personal-days-${isoDate(year, month, 1).slice(0, 7)}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
