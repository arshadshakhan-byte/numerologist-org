import { nameNumbers } from '../numerology-math.js';

const form = document.getElementById('name-calculator-form');
const input = document.getElementById('name-calculator-input');
const result = document.getElementById('name-calculator-result');

input.addEventListener('input', () => {
  result.replaceChildren();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const { expression, soulUrge, personality } = nameNumbers(input.value);

  if (!expression) {
    result.textContent = 'No letters from A to Z found. Try a Latin-alphabet spelling.';
    return;
  }

  const numbers = document.createElement('strong');
  numbers.textContent = `Expression: ${expression} · Soul Urge: ${soulUrge || '—'} · Personality: ${personality || '—'}`;
  const explanation = document.createElement('span');
  explanation.textContent = 'A dash means no letters in that group: only A, E, I, O, and U count as vowels.';
  result.replaceChildren(numbers);
  if (!soulUrge || !personality) result.append(explanation);
});

form.hidden = false;
