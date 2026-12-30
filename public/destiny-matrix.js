// Draws the Destiny Matrix chart, its readings, and its image. The birth date never leaves the browser.
import { destinyMatrix } from '/destiny-matrix-math.js';
import { localDateValue } from '/numerology-math.js';

const form = document.getElementById('matrix-form');
const result = document.getElementById('matrix-result');
const chart = document.getElementById('matrix-chart');
const reading = document.getElementById('matrix-reading');
const summary = document.getElementById('matrix-summary');
const status = document.getElementById('matrix-status');
const save = document.getElementById('matrix-save');
let current = null;

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
// Card names, themes, and questions come from the arcana table on the page.
const card = number => {
  const [name, light, shadow, question] = [...document.querySelectorAll(`#arcana-${number} > :is(th, td)`)].map(cell => cell.textContent);
  return { name: name.replace(/^\d+ · /, ''), light, shadow, question };
};

// Positions are percentages of the square chart.
const points = matrix => [
  { key: 'day', x: 7, y: 50, size: 'large', number: matrix.day, label: 'Character', note: 'The left point, from your birth day. It’s read as how you come across and what you do without trying.' },
  { key: 'month', x: 50, y: 7, size: 'large', number: matrix.month, label: 'Talent', note: 'The top point, from your birth month. It’s read as inspiration and natural gifts.' },
  { key: 'years', x: 93, y: 50, size: 'large', number: matrix.years, label: 'Material world', note: 'The right point, from your birth year. It’s read as work, money, and practical life.' },
  { key: 'base', x: 50, y: 93, size: 'large', number: matrix.base, label: 'Main lesson', note: 'The bottom point, the sum of day, month, and year. It’s read as the lesson that keeps returning.' },
  { key: 'center', x: 50, y: 50, size: 'center', number: matrix.center, label: 'Center', note: 'The sum of the four points around it. It’s called the comfort zone: how you are when you feel at home.' },
  { key: 'fatherTalent', x: 19.6, y: 19.6, size: 'medium', number: matrix.corners.fatherTalent, label: 'Father’s line, gift', note: 'Day plus month. It’s read as a strength from the father’s side of the family.' },
  { key: 'motherTalent', x: 80.4, y: 19.6, size: 'medium', number: matrix.corners.motherTalent, label: 'Mother’s line, gift', note: 'Month plus year. It’s read as a strength from the mother’s side of the family.' },
  { key: 'fatherLesson', x: 80.4, y: 80.4, size: 'medium', number: matrix.corners.fatherLesson, label: 'Father’s line, lesson', note: 'Year plus the bottom point. It’s read as a pattern to work through from the father’s side.' },
  { key: 'motherLesson', x: 19.6, y: 80.4, size: 'medium', number: matrix.corners.motherLesson, label: 'Mother’s line, lesson', note: 'The bottom point plus day. It’s read as a pattern to work through from the mother’s side.' },
  ...[['day', 18, 50, 29, 50], ['month', 50, 18, 50, 29], ['years', 82, 50, 71, 50], ['base', 50, 82, 50, 71]].flatMap(([key, middleX, middleY, innerX, innerY]) => {
    const names = { day: 'Character', month: 'Talent', years: 'Material world', base: 'Main lesson' };
    return [
      { key: `${key}Middle`, x: middleX, y: middleY, size: 'small', number: matrix.arms[key].middle, label: `${names[key]}, halfway`, note: `The outer point plus the inner point on this arm.${key === 'base' ? ' It’s the middle of the karmic tail.' : ''}` },
      { key: `${key}Inner`, x: innerX, y: innerY, size: 'small', number: matrix.arms[key].inner, label: { day: 'Character, inner point', month: 'Talent, inner point', years: 'Start of the money line', base: 'Start of the love line' }[key], note: 'The outer point plus the center.' },
    ];
  }),
  { key: 'money', x: 65.8, y: 55.2, size: 'small', number: matrix.money, label: 'Money line', note: 'The crossing point plus the start of the money line. It’s read as the attitude that helps you earn and use money.' },
  { key: 'crossing', x: 60.5, y: 60.5, size: 'small', number: matrix.crossing, label: 'Love and money crossing', note: 'The starts of the love line and the money line, added together. It’s read as the balance between the two.' },
  { key: 'love', x: 55.2, y: 65.8, size: 'small', number: matrix.love, label: 'Love line', note: 'The crossing point plus the start of the love line. It’s read as what you look for in a relationship.' },
];
const lines = [[7, 50, 93, 50], [50, 7, 50, 93], [19.6, 19.6, 80.4, 80.4], [80.4, 19.6, 19.6, 80.4], [71, 50, 50, 71]];
const diamond = [[50, 7], [93, 50], [50, 93], [7, 50]];
const square = [[19.6, 19.6], [80.4, 19.6], [80.4, 80.4], [19.6, 80.4]];

function select(point) {
  for (const button of chart.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.point === point.key));
  const { name, light, shadow, question } = card(point.number);
  const heading = element('p', undefined, 'tool-headline');
  heading.append(element('b', point.number), element('span', name));
  reading.replaceChildren(element('p', point.label, 'matrix-label'), heading, element('p', point.note), element('p', `In balance: ${light}. Out of balance: ${shadow}.`), element('p', question));
}

function draw(matrix) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const shape = (tag, attributes) => {
    const node = document.createElementNS(namespace, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    svg.append(node);
  };
  shape('circle', { cx: 50, cy: 50, r: 43 });
  for (const corners of [square, diamond]) shape('polygon', { points: corners.join(' ') });
  for (const [x1, y1, x2, y2] of lines) shape('line', { x1, y1, x2, y2 });
  const all = points(matrix);
  chart.replaceChildren(svg, ...all.map(point => {
    const button = element('button', point.number, `is-${point.size}`);
    button.type = 'button';
    button.dataset.point = point.key;
    button.style.left = `${point.x}%`;
    button.style.top = `${point.y}%`;
    button.setAttribute('aria-label', `${point.label}: ${point.number}, ${card(point.number).name}`);
    button.addEventListener('click', () => select(point));
    return button;
  }));
  select(all.find(point => point.key === 'center'));
}

function summarize({ tail, purposes, arms, crossing, money, love }) {
  const rows = [
    ['Money line', [arms.years.inner, money, crossing]],
    ['Love line', [arms.base.inner, love, crossing]],
    ['Karmic tail', tail],
    ['Personal purpose, to about 40', [purposes.personal]],
    ['Social purpose, about 40 to 60', [purposes.social]],
    ['Spiritual purpose, from about 60', [purposes.spiritual]],
  ];
  const table = element('table', undefined, 'guide-table');
  table.append(element('caption', 'Lines and life purposes'), element('tbody'));
  for (const [label, numbers] of rows) {
    const row = element('tr');
    row.append(Object.assign(element('th', label), { scope: 'row' }), element('td', numbers.join(' · ')), element('td', numbers.map(number => card(number).name).join(', ')));
    table.tBodies[0].append(row);
  }
  summary.replaceChildren(table);
}

async function image(matrix) {
  await Promise.all(['600 60px "Cormorant Garamond"', 'italic 400 80px "Cormorant Garamond"', '600 30px "Instrument Sans"'].map(font => document.fonts.load(font))).catch(() => {});
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 });
  const context = canvas.getContext('2d');
  const wash = context.createRadialGradient(540, 590, 40, 540, 590, 780);
  wash.addColorStop(0, '#5a3b27');
  wash.addColorStop(1, '#211812');
  context.fillStyle = wash;
  context.fillRect(0, 0, 1080, 1350);
  const at = (x, y) => [60 + x * 9.6, 110 + y * 9.6];
  context.strokeStyle = '#dfb477aa';
  context.lineWidth = 2;
  const path = (corners, close) => {
    context.beginPath();
    corners.forEach(([x, y], index) => context[index ? 'lineTo' : 'moveTo'](...at(x, y)));
    if (close) context.closePath();
    context.stroke();
  };
  path(square, true);
  path(diamond, true);
  for (const [x1, y1, x2, y2] of lines) path([[x1, y1], [x2, y2]]);
  context.beginPath();
  context.arc(...at(50, 50), 43 * 9.6, 0, Math.PI * 2);
  context.stroke();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const point of points(matrix)) {
    const radius = { center: 72, large: 58, medium: 46, small: 25 }[point.size];
    const [x, y] = at(point.x, point.y);
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = point.size === 'center' ? '#dfb477' : '#2b1e16';
    context.fill();
    context.stroke();
    context.fillStyle = point.size === 'center' ? '#2b1b13' : '#f1c78d';
    context.font = `600 ${Math.round(radius * 1.15)}px "Cormorant Garamond", Georgia, serif`;
    context.fillText(point.number, x, y + radius * .06);
  }
  const text = (value, y, font, color) => { context.font = font; context.fillStyle = color; context.fillText(value, 540, y); };
  text('MY DESTINY MATRIX', 62, '600 28px "Instrument Sans", sans-serif', '#e2b87d');
  text(card(matrix.center).name, 1168, 'italic 400 88px "Cormorant Garamond", Georgia, serif', '#fbefdb');
  text('at the center of my chart', 1236, '600 28px "Instrument Sans", sans-serif', '#d5bfa8');
  text('Draw yours free at numerologist.org', 1300, '600 28px "Instrument Sans", sans-serif', '#e2b87d');
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image unavailable')), 'image/png'));
}

form.elements.date.max = localDateValue(new Date());
form.addEventListener('input', () => { result.hidden = true; });
form.addEventListener('submit', event => {
  event.preventDefault();
  current = destinyMatrix(form.elements.date.value);
  draw(current);
  summarize(current);
  status.textContent = '';
  result.hidden = false;
  result.focus();
});
save.addEventListener('click', async () => {
  try {
    const url = URL.createObjectURL(await image(current));
    Object.assign(document.createElement('a'), { href: url, download: 'destiny-matrix.png' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    status.textContent = 'Image created. It shows your chart numbers, not your birth date.';
  } catch {
    status.textContent = 'Couldn’t create the image in this browser.';
  }
});
form.querySelector('button').disabled = false;
