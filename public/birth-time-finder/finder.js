import { clockMatches, clueWindows, compareClues, dayMinutes, formatClock, parseClock } from './clock.js';

const get = id => document.getElementById(id);
const workspace = get('workspace');
const form = get('clue-form');
const list = get('clue-list');
const addButton = get('add-clue');
const error = get('clue-error');
const resultTitle = get('result-title');
const resultSummary = get('result-summary');
const resultData = get('result-data');
const symbolNumber = get('symbol-number');
const maxClues = 12;
const initialSummary = resultSummary.textContent;
let common = [];
let hasCompared = false;

function field(row, name) {
  return row.querySelector(`[data-field="${name}"]`);
}

function updateRow(row) {
  const mode = field(row, 'mode').value;
  row.querySelector('[data-start-label]').textContent = mode === 'range' ? 'From' : 'Time';
  row.querySelector('[data-end-label]').hidden = field(row, 'end').disabled = mode !== 'range';
  row.querySelector('[data-spread-label]').hidden = field(row, 'spread').disabled = mode !== 'approximate';
}

function updateList() {
  const rows = [...list.children];
  rows.forEach((row, index) => {
    const title = `Clue ${index + 1}${row.hasAttribute('data-example') ? ' · Example' : ''}`;
    row.querySelector('legend').textContent = title;
    const remove = row.querySelector('[data-remove]');
    remove.setAttribute('aria-label', `Remove clue ${index + 1}`);
    remove.disabled = rows.length === 1;
  });
  addButton.disabled = rows.length >= maxClues;
  get('clue-limit').hidden = !addButton.disabled;
  get('example-note').hidden = !rows.some(row => row.hasAttribute('data-example'));
}

function addRow(values = {}, example = false) {
  const row = get('clue-template').content.firstElementChild.cloneNode(true);
  for (const [name, value] of Object.entries(values)) field(row, name).value = value;
  row.toggleAttribute('data-example', example);
  list.append(row);
  updateRow(row);
  updateList();
  return row;
}

function resetError() {
  error.hidden = true;
  list.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
}

function invalidateResult() {
  resetError();
  common = [];
  resultData.hidden = true;
  resultTitle.textContent = hasCompared ? 'Clues changed' : 'Ready for your clues';
  resultSummary.textContent = hasCompared ? 'Compare your clues again to update the time map.' : initialSummary;
  renderSymbol();
}

function formatWindow(from, through) {
  return from === through ? formatClock(from) : `${formatClock(from)}–${formatClock(through)}`;
}

function minuteCount(count) {
  return `${count.toLocaleString()} ${count === 1 ? 'minute' : 'minutes'}`;
}

function renderSymbol() {
  const output = get('symbol-result');
  const number = Number(symbolNumber.value);
  if (!number) {
    output.textContent = 'Choose a number to see examples across the clock.';
    return;
  }
  const matches = clockMatches(number, common.length ? common.map(({ from, through }) => [from, through]) : undefined);
  const scope = common.length ? 'in your shared window' : 'across the full day';
  const examples = matches.slice(0, 6).map(formatClock).join(', ');
  output.textContent = matches.length
    ? `${minuteCount(matches.length)} ${scope} ${matches.length === 1 ? 'matches' : 'match'} ${number}${matches.length > 6 ? ', including' : ':'} ${examples}.`
    : `No clock readings ${scope} match ${number}. That does not rule out any time.`;
}

function renderComparison(clues) {
  const result = compareClues(clues.map(clue => clue.windows));
  const size = clues.length;
  common = result.common;
  hasCompared = true;
  resultData.hidden = false;
  const windowSize = common.reduce((total, { from, through }) => total + through - from + 1, 0);
  resultTitle.textContent = !common.length ? 'No shared time' : windowSize === dayMinutes ? 'The full day is still open' : size === 1 ? 'One clue to work with' : 'Your clues overlap';
  resultSummary.textContent = common.length
    ? `${minuteCount(windowSize)} ${size === 1 ? 'fit this single source' : `fit all ${size} clues`}. ${size === 1 ? 'Look for an independent source to check it.' : 'Agreement does not verify the actual birth time.'}`
    : `No minute fits all ${size} clues. The windows below fit ${result.peak} of ${size} clues each, but that doesn’t make any of them more likely to be right.`;
  get('result-key').textContent = common.length ? 'Dark: fits every clue. Light: fits some clues.' : 'Dark: fits the most clues. Light: fits fewer clues.';
  get('window-title').textContent = common.length ? 'Time windows that fit' : 'Windows with the most agreement';
  const track = get('result-track');
  track.replaceChildren(...result.bands.map(({ from, through, count }) => {
    const mark = document.createElement('span');
    mark.style.left = `${from / dayMinutes * 100}%`;
    mark.style.width = `${(through - from + 1) / dayMinutes * 100}%`;
    mark.classList.toggle('finder-top', count === result.peak);
    return mark;
  }));
  get('result-windows').replaceChildren(...result.best.map(({ from, through, mask }) => {
    const item = document.createElement('li');
    const supporting = clues.flatMap((clue, index) => mask & (1 << index) ? [index + 1] : []);
    item.textContent = formatWindow(from, through) + (common.length ? '' : ` · ${supporting.length === 1 ? 'Clue' : 'Clues'} ${supporting.join(', ')}`);
    return item;
  }));
  get('source-details').open = false;
  get('result-sources').replaceChildren(...clues.map(({ source, time, windows }, index) => {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = `Clue ${index + 1} · ${source}`;
    const omission = size === 1 ? 'No clues remain if removed.' : `Without it: ${minuteCount(result.withoutCounts[index])} fit all remaining clues.`;
    item.append(title, ` — ${time ? `${time}; covers ` : ''}${windows.map(([from, through]) => formatWindow(from, through)).join(' and ')}. ${omission}`);
    return item;
  }));
  renderSymbol();
  resultTitle.focus();
}

function submitClues(event) {
  event.preventDefault();
  resetError();
  const clues = [];
  for (const [index, row] of [...list.children].entries()) {
    const mode = field(row, 'mode').value;
    const start = parseClock(field(row, 'start').value);
    const end = parseClock(field(row, 'end').value);
    const missing = start === null ? 'start' : mode === 'range' && end === null ? 'end' : null;
    if (missing) {
      const input = field(row, missing);
      const label = input.closest('label').textContent.trim().toLowerCase();
      error.textContent = `Clue ${index + 1}: enter a valid time in the “${label}” field.`;
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const spread = Number(field(row, 'spread').value);
    clues.push({ source: field(row, 'source').value, time: mode === 'approximate' ? `About ${formatClock(start)} (±${spread} min)` : '', windows: clueWindows(mode, start, end, spread) });
  }
  renderComparison(clues);
}

form.addEventListener('submit', submitClues);
list.addEventListener('input', event => {
  if (event.target.matches('[data-field="mode"]')) updateRow(event.target.closest('fieldset'));
  invalidateResult();
});
list.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove]');
  if (!remove || list.children.length <= 1) return;
  const row = remove.closest('fieldset');
  const neighbor = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  updateList();
  invalidateResult();
  field(neighbor, 'source').focus();
});
addButton.addEventListener('click', () => {
  if (list.children.length >= maxClues) return;
  const row = addRow();
  invalidateResult();
  field(row, 'source').focus();
});
get('load-example').addEventListener('click', () => {
  if (!list.children.length || (list.children.length === 1 && !field(list.firstElementChild, 'start').value && !field(list.firstElementChild, 'end').value)) {
    list.replaceChildren();
    addRow({ source: 'Family memory', mode: 'approximate', start: '07:30', spread: '60' }, true);
    addRow({ source: 'Baby book or announcement', start: '07:10', end: '08:00' }, true);
    addRow({ source: 'Hospital record', start: '07:35', end: '08:05' }, true);
    form.requestSubmit();
    return;
  }
  error.textContent = 'Clear the existing clues first to load the example.';
  error.hidden = false;
});
get('clear-clues').addEventListener('click', () => {
  list.replaceChildren();
  hasCompared = false;
  symbolNumber.value = '';
  addRow();
  invalidateResult();
  field(list.firstElementChild, 'source').focus();
});
symbolNumber.addEventListener('change', renderSymbol);
addRow();
workspace.hidden = false;
