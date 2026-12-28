// Calculators for the Lo Shu, phone number, karmic debt, pinnacle, angel number, stones, and wedding date guides.
// Each form names its tool in data-number-tool. Nothing entered here leaves the browser.
import { dayCalendar, daysInMonth, karmicDebt, lifePath, loShuGrid, localDateValue, nameNumbers, pinnacles, reduceNumber, reductionChain } from '/numerology-math.js';

const themes = {
  1: ['Initiative', 'What am I ready to begin?'],
  2: ['Partnership', 'Where would listening help more than pushing?'],
  3: ['Expression', 'What have I been meaning to say or make?'],
  4: ['Structure', 'What would make this steadier?'],
  5: ['Change', 'Where do I want more room to move?'],
  6: ['Care', 'Who am I looking after, and who looks after me?'],
  7: ['Reflection', 'What deserves some quiet thought?'],
  8: ['Resources', 'How am I using the influence I already have?'],
  9: ['Completion', 'What is ready to be finished?'],
  11: ['Insight', 'Which hunch is worth testing?'],
  22: ['Large-scale building', 'What is the smallest useful version of the big idea?'],
  33: ['Compassionate teaching', 'How can I help without carrying it all?'],
};
const phoneReadings = {
  1: 'A direct, self-starting line. Often preferred for a solo business or a new venture.',
  2: 'A cooperative line, associated with patient conversation and partnership.',
  3: 'A sociable line, linked with talk, humor, and creative work.',
  4: 'A dependable line, linked with order, routine, and long-running commitments.',
  5: 'A busy line, linked with travel, sales, variety, and quick exchanges.',
  6: 'A family line, associated with home, care, and responsibility.',
  7: 'A quiet line, associated with study, privacy, and fewer but deeper calls.',
  8: 'A business line, associated with money, negotiation, and authority.',
  9: 'An open-handed line, associated with community, service, and wide contacts.',
};
const debts = {
  13: '13/4: steady effort. The traditional lesson is to finish the slow part rather than look for a shortcut.',
  14: '14/5: moderation. The traditional lesson is to enjoy freedom without letting it run the household.',
  16: '16/7: humility. The traditional lesson is to rebuild honestly when a proud plan falls over.',
  19: '19/1: independence with others. The traditional lesson is to lead without refusing help.',
};
const challenges = [
  'Open choice: no single lesson stands out, so the work is choosing for yourself.',
  'Trusting your own judgment.',
  'Being sensitive without taking everything personally.',
  'Speaking up, and finishing what you say you’ll do.',
  'Building order without becoming rigid.',
  'Handling change without running from commitment.',
  'Caring without controlling or keeping score.',
  'Letting people in instead of withdrawing.',
  'Keeping money and status in proportion.',
];
const guides = ['000', '111', '222', '333', '444', '555', '666', '777', '888', '999', '1010', '1111', '1212'];

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const headline = (number, text) => {
  const row = element('p', undefined, 'tool-headline');
  row.append(element('b', number), element('span', text));
  return row;
};
const table = (caption, headings, rows) => {
  const wrapper = element('div', undefined, 'tool-table');
  const node = element('table', undefined, 'guide-table');
  node.append(element('caption', caption));
  const head = element('tr');
  head.append(...headings.map(heading => Object.assign(element('th', heading), { scope: 'col' })));
  node.append(element('thead'), element('tbody'));
  node.tHead.append(head);
  for (const [first, ...cells] of rows) {
    const row = element('tr');
    row.append(Object.assign(element('th', first), { scope: 'row' }), ...cells.map(cell => element('td', cell)));
    node.tBodies[0].append(row);
  }
  wrapper.append(node);
  return wrapper;
};
const chainText = number => reductionChain(number).join(' → ');
const list = numbers => new Intl.ListFormat('en').format(numbers.map(String));

const tools = {
  wedding({ wedding, first, second }) {
    const [year, month, day] = wedding.split('-').map(Number);
    const show = (date, options) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
    const read = date => {
      const total = [...date.replace(/\D/g, '')].reduce((sum, digit) => sum + Number(digit), 0);
      const last = reductionChain(total).at(-1);
      const root = reduceNumber(total);
      // The theme and wedding note come from the meanings table on the page.
      const [theme, note] = [...document.getElementById(`day-${root}`).querySelectorAll('td')].map(cell => cell.textContent);
      return { root, theme, note, label: last === root ? String(root) : `${last}/${root}`, chain: `${chainText(total)}${last === root ? '' : ` → ${root}`}` };
    };
    const reading = read(wedding);
    const short = `${month}/${day}/${String(year).slice(-2)}`;
    const digits = short.replaceAll('/', '');
    const patterns = [];
    if (month === day) patterns.push('the month and day repeat');
    if (digits === [...digits].reverse().join('')) patterns.push('the digits read the same in both directions');
    const people = [['You', first], ['Your partner', second]].filter(([, birthday]) => birthday).map(([who, birthday]) => {
      const [, birthMonth, birthDay] = birthday.split('-').map(Number);
      const number = dayCalendar(birthMonth, birthDay, year, month).days[day - 1];
      return [who, `${number} · ${themes[number][0]}`, themes[number][1]];
    });
    const saturdays = Array.from({ length: daysInMonth(year, month) }, (_, index) => `${wedding.slice(0, 8)}${String(index + 1).padStart(2, '0')}`)
      .filter(date => new Date(`${date}T00:00:00Z`).getUTCDay() === 6);
    return [
      headline(reading.label, reading.theme),
      element('p', reading.note),
      element('p', `${show(wedding, { dateStyle: 'full' })}: the digits add up to ${reading.chain}.`),
      ...(patterns.length ? [element('p', `Pattern: written ${short}, ${patterns.join(', and ')}.`)] : []),
      ...(people.length ? [table('Your Personal Days on this date', ['Person', 'Personal Day', 'A question for the day'], people)] : []),
      table(`Saturdays in ${show(wedding, { month: 'long', year: 'numeric' })}`, ['Date', 'Number', 'Theme'], saturdays.map(date => {
        const { label, theme } = read(date);
        return [`${show(date, { month: 'short', day: 'numeric' })}${date === wedding ? ' (your date)' : ''}`, label, theme];
      })),
    ];
  },
  stones({ date }) {
    const { number, parts, total } = lifePath(date);
    const section = document.getElementById(`number-${number}`);
    const picks = element('ul', undefined, 'stone-picks');
    for (const stone of section.querySelectorAll('.stone')) {
      const link = element('a');
      link.href = `#${stone.id}`;
      link.append(stone.querySelector('.stone-art').cloneNode(true), element('span', stone.querySelector('h3').textContent));
      const item = element('li');
      item.append(link);
      picks.append(item);
    }
    const more = element('a', `Read why these stones match ${number}`);
    more.href = `#${section.id}`;
    const end = element('p');
    end.append(more);
    return [
      headline(number, themes[number][0]),
      element('p', `Month, day, and year reduce to ${parts.join(' + ')} = ${total}${total === number ? '' : `, then ${number}`}.`),
      picks,
      end,
    ];
  },
  'lo-shu'({ date }) {
    const grid = loShuGrid(date);
    const square = element('div', undefined, 'loshu-grid');
    square.setAttribute('role', 'img');
    const present = Object.keys(grid.counts).filter(number => grid.counts[number]);
    square.setAttribute('aria-label', `Lo Shu grid. Present: ${present.map(number => `${number} (${grid.counts[number]}×)`).join(', ')}. Missing: ${grid.missing.join(', ')}.`);
    for (const number of [4, 9, 2, 3, 5, 7, 8, 1, 6]) {
      const count = grid.counts[number];
      square.append(count ? element('span', String(number).repeat(count)) : element('span', number, 'is-missing'));
    }
    const lineNames = lines => lines.map(line => `${line.name} (${line.numbers.join('-')})`).join(', ');
    return [
      square,
      element('p', `Missing: ${list(grid.missing)}. Outlined numbers are digits that don’t appear in the date.`),
      element('p', grid.full.length ? `Complete lines: ${lineNames(grid.full)}.` : 'Complete lines: none. That’s common, because a birth date has only eight digits.'),
      element('p', grid.empty.length ? `Empty lines: ${lineNames(grid.empty)}.` : 'Empty lines: none.'),
      element('p', `Driver (birth day): ${grid.driver}. Conductor (full date): ${grid.conductor}. These are shown separately and aren’t added to the grid.`),
    ];
  },
  phone({ phone }, form) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 5 || digits.length > 15) {
      form.elements.phone.setCustomValidity('Enter a phone number with 5 to 15 digits.');
      form.reportValidity();
      return null;
    }
    const total = [...digits].reduce((sum, digit) => sum + Number(digit), 0);
    if (!total) return [element('p', 'A number made only of zeros has no total to reduce.')];
    const root = reduceNumber(total);
    const counts = [...new Set(digits)].map(digit => [digit, digits.split(digit).length - 1]);
    const most = Math.max(...counts.map(([, count]) => count));
    const repeated = counts.filter(([, count]) => count === most).map(([digit]) => digit);
    return [
      headline(root, themes[root][0]),
      element('p', phoneReadings[root]),
      element('p', `${digits.length} digits add up to ${chainText(total)}${reductionChain(total).at(-1) === root ? '' : ` → ${root}`}.`),
      ...(most > 1 ? [element('p', `Most repeated: ${list(repeated)} (${most} times${repeated.length > 1 ? ' each' : ''}).`)] : []),
    ];
  },
  karmic({ date, name }) {
    const life = lifePath(date);
    const checks = [['Birthday', life.day, [13, 14, 16, 19].includes(life.day) ? life.day : null], ['Life Path', life.total, karmicDebt(life.total)]];
    const letters = nameNumbers(name).letterTotals;
    if (letters.expression) {
      for (const [label, key] of [['Expression', 'expression'], ['Soul Urge', 'soulUrge'], ['Personality', 'personality']]) checks.push([label, letters[key], karmicDebt(letters[key])]);
    }
    const found = [...new Set(checks.map(([, , debt]) => debt).filter(Boolean))].sort((first, second) => first - second);
    return [
      headline(found.length ? found.join(', ') : 'None', found.length ? 'found in your numbers' : 'of the four debt numbers appear'),
      ...found.map(debt => element('p', debts[debt])),
      table('Where we looked', ['Number', 'Total', 'Karmic debt'], checks.map(([label, total, debt]) => [label, label === 'Birthday' ? String(total) : chainText(total), debt ? String(debt) : '–'])),
    ];
  },
  pinnacles({ date }) {
    const chart = pinnacles(date);
    const born = Number(date.slice(0, 4));
    const [first, second, third] = chart.turningAges;
    const ages = [`Birth to ${first}`, `${first} to ${second}`, `${second} to ${third}`, `${third} onward`];
    const years = [`${born}–${born + first}`, `${born + first}–${born + second}`, `${born + second}–${born + third}`, `from ${born + third}`];
    const now = new Date();
    const birthdayPassed = localDateValue(now).slice(5) >= date.slice(5);
    const age = now.getFullYear() - born - (birthdayPassed ? 0 : 1);
    const current = chart.turningAges.filter(turn => age >= turn).length;
    return [
      headline(chart.pinnacles[current], `Pinnacle ${current + 1} is your current phase: ${themes[chart.pinnacles[current]][0].toLowerCase()}`),
      element('p', themes[chart.pinnacles[current]][1]),
      table(`Reduced month, day, and year: ${chart.parts.join(', ')}. Life Path ${chart.lifePath}.`, ['Age and years', 'Pinnacle', 'Challenge'],
        chart.pinnacles.map((number, index) => [`${ages[index]} (${years[index]})`, `${number} · ${themes[number][0]}`, `${chart.challenges[index]} · ${challenges[chart.challenges[index]]}`])),
    ];
  },
  angel({ sequence }) {
    const digits = sequence.replace(/\D/g, '');
    const total = [...digits].reduce((sum, digit) => sum + Number(digit), 0);
    const guide = guides.includes(digits) && Object.assign(element('a', `Read the full ${digits} guide`), { href: `/angel-number-${digits}/` });
    const end = guide ? [guide] : [];
    if (!total) return [headline(digits, 'Open space'), element('p', 'Zero carries no digit meaning of its own in numerology. It’s read as openness, or as a pause before the count begins.'), ...end];
    const root = reductionChain(total).at(-1);
    const distinct = [...new Set(digits)].filter(digit => digit !== '0');
    const half = digits.slice(0, digits.length / 2);
    const repeated = new Set(digits).size === 1 && digits.length > 1;
    let pattern = digits.length === 1 ? 'a single digit' : 'a mixed sequence, so the total matters most';
    if (repeated) pattern = 'one digit repeated, read as emphasis';
    else if (digits.length % 2 === 0 && half === digits.slice(digits.length / 2)) pattern = 'a repeating pair, read as an exchange between its digits';
    else if (digits.length > 2 && digits === [...digits].reverse().join('')) pattern = 'a mirror, the same in both directions';
    else if (digits.length > 2 && [...digits].every((digit, index) => !index || Number(digit) - Number(digits[index - 1]) === 1)) pattern = 'a rising sequence, read as steps in order';
    return [
      headline(digits, repeated ? `${themes[distinct[0]][0]}, repeated` : themes[root][0]),
      element('p', `Pattern: ${pattern}.`),
      element('p', `Digits: ${distinct.map(digit => `${digit} (${themes[digit][0].toLowerCase()})`).join(', ')}${digits.includes('0') ? '. Zero adds openness or emphasis' : ''}.`),
      ...(digits.length > 1 ? [element('p', `Total: ${[...digits].join(' + ')} = ${chainText(total)}. Its theme is ${themes[root][0].toLowerCase()}.`)] : []),
      element('p', `A question to sit with: ${themes[repeated ? distinct[0] : root][1]}`),
      ...end,
    ];
  },
};

for (const form of document.querySelectorAll('form[data-number-tool]')) {
  const result = form.parentElement.querySelector('.tool-result');
  const date = form.elements.date;
  if (date) date.max = localDateValue(new Date());
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    result.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const content = tools[form.dataset.numberTool](Object.fromEntries(new FormData(form)), form);
    if (!content) return;
    result.replaceChildren(...content);
    result.hidden = false;
    result.focus();
  });
  form.querySelector('button').disabled = false;
}
