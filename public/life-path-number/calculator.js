import { lifePath, localDateValue } from '../numerology-math.js';

const form = document.getElementById('life-guide-form');
const date = document.getElementById('life-guide-date');
const result = document.getElementById('life-guide-number');
const steps = document.getElementById('life-guide-steps');
const meaning = document.getElementById('life-guide-meaning');

date.max = localDateValue(new Date());
form.hidden = false;

date.addEventListener('input', () => {
  result.textContent = '';
  steps.textContent = '';
  meaning.hidden = true;
});

form.addEventListener('submit', event => {
  event.preventDefault();
  date.max = localDateValue(new Date());
  if (!form.reportValidity()) return;

  const { day, month, year, parts, total, number } = lifePath(date.value);
  const reducedTotal = total === number ? '' : ` → ${number}`;
  result.textContent = `Your Life Path number is ${number}.`;
  steps.textContent = `Month ${month} → ${parts[0]} · Day ${day} → ${parts[1]} · Year ${year} → ${parts[2]}. ${parts.join(' + ')} = ${total}${reducedTotal}.`;
  meaning.href = `/life-path-number-${number}/`;
  meaning.textContent = `Read the meaning of Life Path ${number}`;
  meaning.hidden = false;
});
