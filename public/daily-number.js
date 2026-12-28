// Homepage: today's shared number, worked out from the reader's local date.
import { localDateValue, reduceNumber, universalDay } from '/numerology-math.js';

const readings = {
  1: ['Begin', 'Pick the task you’ve been circling and do its first five minutes.'],
  2: ['Listen', 'Let someone else finish their thought before you answer today.'],
  3: ['Say it', 'Share one idea while it’s still a little rough.'],
  4: ['Steady', 'Fix one small thing that keeps slowing you down.'],
  5: ['Move', 'Take a different route, order a different lunch, ask a new question.'],
  6: ['Care', 'Offer help once today, and accept it once too.'],
  7: ['Pause', 'Give yourself twenty minutes without a screen.'],
  8: ['Weigh up', 'Look honestly at where your time or money went this week.'],
  9: ['Finish', 'Close one open loop: send it, return it, or let it go.'],
};
let shown = '';

function show() {
  const now = new Date();
  const key = localDateValue(now);
  if (key === shown) return;
  shown = key;
  const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  const number = universalDay(...parts);
  const [title, prompt] = readings[number];
  const reduced = parts.map(part => reduceNumber(part));
  const total = reduced.reduce((sum, part) => sum + part, 0);
  document.getElementById('daily-date').textContent = now.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });
  document.getElementById('daily-numeral').textContent = number;
  document.getElementById('daily-title').textContent = title;
  document.getElementById('daily-prompt').textContent = prompt;
  document.getElementById('daily-math').textContent = `Year ${reduced[0]} + month ${reduced[1]} + day ${reduced[2]} = ${total}${total === number ? '' : ` → ${number}`}`;
  document.getElementById('today-number').hidden = false;
}

show();
document.addEventListener('visibilitychange', show);
