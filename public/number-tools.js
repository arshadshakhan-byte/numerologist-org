// Calculators for the Lo Shu, phone number, karmic debt, pinnacle, angel number, stones, wedding date,
// lucky date, life timeline, couples chart, house number, business name, baby name, golden birthday,
// Mulank and Bhagyank, and palindrome date guides.
// Each form names its tool in data-number-tool. Nothing entered here leaves the browser.
import { dayCalendar, daysInMonth, favorableDays, karmicDebt, lifePath, lifeTimeline, loShuGrid, localDateValue, nameNumbers, personalYear, pinnacles, reduceNumber, reductionChain, rhythmOf } from '/numerology-math.js';
import { analyseName, chaldeanName, nameProblem } from '/ai-numerology-consultant/engine.js';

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
// The two Personal Day numbers looked for, strongest first. The table on the lucky date page repeats these.
const purposes = {
  start: ['starting something new', [1, 8]],
  wedding: ['a wedding or engagement', [2, 6]],
  contract: ['a contract or big purchase', [8, 4]],
  home: ['moving home', [6, 4]],
  travel: ['travel', [5, 3]],
  interview: ['an interview or pitch', [8, 1]],
  party: ['a party or launch', [3, 6]],
  study: ['study or rest', [7, 4]],
  finish: ['finishing or letting go', [9, 7]],
};
const strengths = ['', 'Good', 'Strong', 'Best'];
const pairQuestions = {
  'Life Path': 'Where do each of you want to be in five years, and what would you like to do there together?',
  Birthday: 'What does each of you do so easily that the other might not notice it’s a skill?',
  Expression: 'When something needs doing, how does each of you like to start?',
  'Soul Urge': 'What does a good ordinary week look like to each of you?',
  Personality: 'What was your first impression of each other, and what did it miss?',
};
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
const ordinal = number => ({ one: 'st', two: 'nd', few: 'rd', other: 'th' })[new Intl.PluralRules('en', { type: 'ordinal' }).select(number)];
const list = numbers => new Intl.ListFormat('en').format(numbers.map(String));

// Shows a problem on one field, and stops the calculation.
const reject = (input, message) => {
  input.setCustomValidity(message);
  input.reportValidity();
  return null;
};
const letterValue = letter => (letter.charCodeAt(0) - 65) % 9 + 1;
const symbolTotal = text => [...text].reduce((sum, symbol) => sum + (/\d/.test(symbol) ? Number(symbol) : letterValue(symbol)), 0);
const withRoot = number => number > 9 ? `${number}/${reduceNumber(number)}` : String(number);

const tools = {
  house({ address, date }, form) {
    const door = address.toUpperCase().replace(/\b(?:APARTMENT|APT|UNIT|FLAT|SUITE|HOUSE|NO)\b\.?/g, '').replace(/[^A-Z0-9]+/g, ' ').trim();
    if (!/[A-Z1-9]/.test(door)) return reject(form.elements.address, 'Enter a house or apartment number, such as 1427 or 12B.');
    if (/\d/.test(door) && /[A-Z]{3}/.test(door)) return reject(form.elements.address, 'Leave out the street name. Enter only what is on the door, such as 1427 or 12B.');
    const symbols = door.replaceAll(' ', '');
    const total = symbolTotal(symbols);
    const number = reduceNumber(total, true);
    // The tone comes from the meanings table on the page. It has no 33, which is read as a stronger 6.
    const [title, tone, suits, friction] = [...document.querySelectorAll(`#house-${number === 33 ? 6 : number} > :is(th, td)`)].map(cell => cell.textContent);
    const content = [
      headline(withRoot(number), title.split(' · ')[1]),
      element('p', `${tone}. Often said to suit: ${suits.toLowerCase()}. Possible friction: ${friction.toLowerCase()}.`),
      element('p', `${[...symbols].map(symbol => /\d/.test(symbol) ? symbol : `${symbol} (${letterValue(symbol)})`).join(' + ')} = ${chainText(total)}.`),
    ];
    if (number === 33) content.push(element('p', 'A total of 33 is rare for an address. It’s read as a more intense version of a 6 home.'));
    if (/^(11|22|33)$/.test(symbols)) content.push(element('p', `The door itself says ${symbols}, so some numerologists would keep it as a master number instead of adding its digits.`));
    if (date) {
      const life = lifePath(date).number;
      const [home, you] = [rhythmOf(number), rhythmOf(life)];
      const fit = reduceNumber(number) === reduceNumber(life) ? 'The home and your Life Path share a root number. That’s read as comfortable, with a risk of falling into ruts.'
        : home === you ? `Both numbers belong to the same rhythm, ${home.toLowerCase()}. That’s read as an easy fit.`
          : `Your home belongs with the ${home.toLowerCase().replace('heart-led', 'heart-led numbers')} and your Life Path with the ${you.toLowerCase().replace('heart-led', 'heart-led numbers')}. That’s read as a stretch: the home may invite a side of you that gets less use.`;
      content.push(element('h3', `Beside your Life Path ${life}`), element('p', fit), element('p', `A question for your home: ${themes[reduceNumber(number)][1]}`));
    }
    return content;
  },
  business({ name, second }, form) {
    const names = [];
    for (const [key, value] of [['name', name], ['second', second]]) {
      if (key === 'second' && !value.trim()) continue;
      const letters = value.replace(/['’]/g, '').replace(/[\d&+!,:/@#()"-]/g, ' ').trim();
      const digits = value.replace(/\D/g, '');
      const problem = letters ? nameProblem(letters) : digits ? null : 'Enter a business name.';
      if (problem) return reject(form.elements[key], letters ? 'Use Latin letters (A to Z). Digits and & are fine.' : problem);
      const digitTotal = symbolTotal(digits);
      const total = (letters ? analyseName(letters).destiny.total : 0) + digitTotal;
      if (!total) return reject(form.elements[key], 'Enter a business name.');
      const number = reduceNumber(total, true);
      const chaldean = reduceNumber((letters ? chaldeanName(letters).total : 0) + digitTotal);
      const words = (letters.match(/\S+/g) ?? []).map(word => [word, analyseName(word).destiny?.total ?? 0]).filter(([, value]) => value);
      if (digits) words.push([digits, digitTotal]);
      const ending = /\b(LLC|Ltd|Co|Inc|PLC|GmbH)\.?\s*$/i.exec(value.trim());
      names.push({ value: value.trim(), total, number, root: reduceNumber(number), chaldean, words, ending });
    }
    const [first, other] = names;
    const tone = ({ root }) => document.getElementById(`brand-${root}`).querySelector('dd').textContent;
    return [
      headline(withRoot(first.number), first.value),
      element('p', tone(first)),
      element('p', `${first.words.map(([word, total]) => `${word} (${total})`).join(' + ')} = ${chainText(first.total)}${first.number > 9 ? ` → ${first.root}` : ''}.`),
      ...(first.ending ? [element('p', `This includes the ending “${first.ending[1]}”. Try the name your customers say as well.`)] : []),
      ...(other ? [element('h3', other.value), element('p', `${withRoot(other.number)}: ${tone(other)}`)] : []),
      table(other ? 'Your two names compared' : 'The same name in two systems', ['Name', 'Pythagorean', 'Chaldean'], names.map(({ value, number, chaldean }) => [value, withRoot(number), String(chaldean)])),
      element('p', 'The two systems give letters different values, so they often disagree. Choose one before you compare names.'),
    ];
  },
  baby(values, form) {
    const surname = values.surname.trim();
    const surnameProblem = surname && nameProblem(surname);
    if (surnameProblem) return reject(form.elements.surname, surnameProblem);
    const life = values.date ? lifePath(values.date).number : null;
    const rows = [];
    for (const key of ['first', 'second', 'third', 'fourth']) {
      const given = values[key].trim();
      if (!given) continue;
      const problem = nameProblem(given);
      if (problem) return reject(form.elements[key], problem);
      const { destiny, soulUrge, personality } = analyseName(`${given} ${surname}`);
      rows.push({ given, destiny, soulUrge, personality });
    }
    const cell = part => part ? `${part.number} · ${themes[part.number][0]}` : '–';
    const shared = [...new Set(rows.map(({ destiny }) => destiny.number))];
    return [
      headline(rows.length, rows.length === 1 ? 'name on your list' : 'names, side by side'),
      table(surname ? `Each name with ${surname}` : 'First and middle names only', ['Name', 'Expression', 'Soul Urge', 'Personality', ...(life ? ['Maturity'] : [])],
        rows.map(({ given, destiny, soulUrge, personality }) => [given, cell(destiny), cell(soulUrge), cell(personality), ...(life ? [cell({ number: reduceNumber(destiny.number + life, true) })] : [])])),
      ...(life ? [element('p', `Maturity adds the baby’s Life Path, ${life}, to each Expression number.`)] : []),
      element('h3', 'A question for each name'),
      ...rows.map(({ given, destiny }) => element('p', `${given} (${destiny.working}): ${themes[destiny.number][1]}`)),
      element('p', rows.length > 1 && shared.length === 1 ? 'Every name here has the same Expression number, so let the sound decide.' : 'No number is better than another. Notice which question you’d enjoy asking.'),
    ];
  },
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
  dates({ birthday, purpose, from, length, week }) {
    const [label, numbers] = purposes[purpose];
    const show = (date, options) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
    const found = favorableDays(birthday, numbers, from, Number(length), week)
      .sort((first, second) => second.strength - first.strength || first.date.localeCompare(second.date));
    if (!found.length) return [element('p', 'No date in this range matches. Try a longer range, or include every day of the week.')];
    const [best] = found;
    const shown = found.slice(0, 12);
    return [
      headline(best.number, show(best.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })),
      element('p', `${strengths[best.strength]} match for ${label}: a Personal Day ${best.number} (${themes[best.number][0].toLowerCase()}) in a Personal Month ${best.monthNumber}.`),
      element('p', `A question for the day: ${themes[best.number][1]}`),
      table(shown.length < found.length ? `The top ${shown.length} of ${found.length} matching dates, strongest first` : `${found.length} matching ${found.length === 1 ? 'date' : 'dates'}, strongest first`,
        ['Date', 'Match', 'Personal Day', 'Personal Month'],
        shown.map(({ date, number, monthNumber, strength }) => [show(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }), strengths[strength], `${number} · ${themes[number][0]}`, String(monthNumber)])),
    ];
  },
  timeline({ date }) {
    const thisYear = new Date().getFullYear();
    const years = lifeTimeline(date, Math.max(90, thisYear - Number(date.slice(0, 4))));
    const reading = element('div', undefined, 'timeline-reading');
    reading.setAttribute('aria-live', 'polite');
    const grid = element('div', undefined, 'timeline-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Your years, arranged by Personal Year 1 to 9');
    for (let number = 1; number <= 9; number++) {
      const heading = element('div', number, 'timeline-heading');
      heading.append(element('span', themes[number][0]));
      heading.setAttribute('aria-hidden', 'true');
      grid.append(heading);
    }
    const select = (entry, button) => {
      const { year, age, number, phase, pinnacle, challenge, turning } = entry;
      grid.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      const link = Object.assign(element('a', `Read about Personal Year ${number}`), { href: `/personal-year-${number}/` });
      const end = element('p');
      end.append(link);
      reading.replaceChildren(
        headline(number, `${year}: ${themes[number][0].toLowerCase()}`),
        element('p', `${age ? `The year of your ${age}${ordinal(age)} birthday` : 'The year you were born'} is a Personal Year ${number}. ${themes[number][1]}`),
        element('p', `${turning ? `Your pinnacle changes on your birthday this year. Pinnacle ${phase + 1} is` : `Longer phase: pinnacle ${phase + 1},`} ${pinnacle} (${themes[pinnacle][0].toLowerCase()}), beside challenge ${challenge}. ${challenges[challenge]}`),
        end,
      );
    };
    let current;
    for (const entry of years) {
      const button = element('button', entry.year);
      button.type = 'button';
      button.append(element('small', entry.age || 'born'));
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `${entry.year}, ${entry.age ? `age ${entry.age}` : 'birth'}, Personal Year ${entry.number}${entry.turning ? ', pinnacle changes' : ''}`);
      if (entry.age === 0) button.style.gridColumnStart = entry.number;
      if (entry.turning) button.classList.add('is-turning');
      if (entry.year < thisYear) button.classList.add('is-past');
      if (entry.year === thisYear) {
        button.setAttribute('aria-current', 'date');
        current = [entry, button];
      }
      button.addEventListener('click', () => select(entry, button));
      grid.append(button);
    }
    select(...current);
    return [reading, element('p', 'Each row is one nine-year cycle. Choose any year to read it. The small number is the age you reach that year, and a star marks a change of pinnacle.', 'timeline-key'), grid];
  },
  couple({ date, name, partnerDate, partnerName }) {
    const people = [[date, name, 'First person'], [partnerDate, partnerName, 'Second person']].map(([birthday, fullName, fallback]) => {
      const life = lifePath(birthday);
      const letters = nameNumbers(fullName);
      return {
        label: fullName.trim().split(/\s+/)[0] || fallback,
        birthday: life,
        numbers: { 'Life Path': life.number, Birthday: reduceNumber(life.day, true), Expression: letters.expression, 'Soul Urge': letters.soulUrge, Personality: letters.personality },
      };
    });
    if (people[0].label === people[1].label) people.forEach((person, index) => { person.label += ` (${index + 1})`; });
    const [first, second] = people;
    const rows = Object.keys(pairQuestions).filter(key => first.numbers[key] && second.numbers[key]).map(key => {
      const [one, two] = [first.numbers[key], second.numbers[key]];
      const [oneRhythm, twoRhythm] = [rhythmOf(one), rhythmOf(two)];
      const kind = one === two ? 'same' : oneRhythm === twoRhythm ? 'near' : 'contrast';
      return { key, one, two, kind, text: { same: 'Same number', near: `Same rhythm: ${oneRhythm}`, contrast: `Contrast: ${oneRhythm} and ${twoRhythm}` }[kind] };
    });
    const shared = rows.find(row => row.kind === 'same') ?? rows.find(row => row.kind === 'near');
    const contrast = rows.find(row => row.kind === 'contrast');
    const common = rows.filter(row => row.kind !== 'contrast').length;
    const thisYear = new Date().getFullYear();
    const yearOf = (person, year) => personalYear(person.birthday.month, person.birthday.day, year);
    const gap = (yearOf(first, thisYear) - yearOf(second, thisYear) + 9) % 9;
    const [ahead, behind, steps] = gap > 4 ? [second, first, 9 - gap] : [first, second, gap];
    return [
      headline(`${common} of ${rows.length}`, common ? 'numbers share a rhythm' : 'share a rhythm, so contrast is your theme'),
      ...(rows.length < 5 ? [element('p', 'Add both birth names, in Latin letters, to compare the name numbers too.')] : []),
      table('Your numbers, side by side', ['Number', first.label, second.label, 'Together'], rows.map(({ key, one, two, text }) => [key, String(one), String(two), text])),
      element('h3', 'Two things to talk about'),
      ...(shared ? [element('p', `Common ground, ${shared.key}: ${pairQuestions[shared.key]}`)] : []),
      ...(contrast ? [element('p', `Difference, ${contrast.key}: ${pairQuestions[contrast.key]}`)] : []),
      element('h3', 'Your next five years'),
      element('p', steps ? `${ahead.label} is ${steps} ${steps === 1 ? 'step' : 'steps'} ahead of ${behind.label} in the nine-year cycle. That gap never changes, because both of you move one step each January.` : 'You’re at the same point in the nine-year cycle, and you always will be.'),
      table('Personal Years together', ['Year', first.label, second.label], Array.from({ length: 5 }, (_, index) => {
        const year = thisYear + index;
        return [year, ...people.map(person => `${yearOf(person, year)} · ${themes[yearOf(person, year)][0]}`)];
      })),
    ];
  },
  golden({ date }) {
    const [born, month, day] = date.split('-').map(Number);
    const year = born + day;
    const show = (value, options) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
    // A leap year plus 29 is always odd, so a golden February 29 never exists.
    const leapDay = month === 2 && day === 29;
    const golden = `${year}-${leapDay ? '02-28' : date.slice(5)}`;
    const today = localDateValue(new Date());
    const days = Math.round((Date.parse(golden) - Date.parse(today)) / 86400000);
    const number = personalYear(month, day, year);
    const life = lifePath(date).number;
    const root = reduceNumber(life);
    const timing = days > 0 ? `It’s ${days.toLocaleString('en-US')} ${days === 1 ? 'day' : 'days'} away.` : days === 0 ? 'It’s today. Happy golden birthday!'
      : `It has passed. Your double golden birthday, at ${day * 2}, ${born + day * 2 < Number(today.slice(0, 4)) ? 'was' : 'is'} in ${born + day * 2}.`;
    return [
      headline(day, leapDay ? `You turn golden in ${year}` : show(golden, { dateStyle: 'full' })),
      element('p', `${born} + ${day} = ${year}, the year you turn ${day}. ${timing}`),
      ...(leapDay ? [element('p', `There’s no February 29 in ${year}, so celebrate on ${show(golden, { weekday: 'long' })}, February 28 or ${show(`${year}-03-01`, { weekday: 'long' })}, March 1.`)] : []),
      element('p', `Your golden year is a Personal Year ${number}, linked with ${themes[number][0].toLowerCase()}. Life Path ${life === root ? life : `${life}, reduced to ${root},`} + ${day} = ${chainText(root + day)}${reductionChain(root + day).at(-1) === number ? '' : ` → ${number}`}.`),
      element('p', `A question for that year: ${themes[number][1]}`),
    ];
  },
  mulank({ date }) {
    const day = Number(date.slice(-2));
    const digits = `${date.slice(8)}${date.slice(5, 7)}${date.slice(0, 4)}`;
    const total = symbolTotal(digits);
    const [mulank, bhagyank] = [reduceNumber(day), reduceNumber(total)];
    const life = lifePath(date).number;
    // Planets and questions come from the table on the page.
    const read = number => [...document.querySelectorAll(`#mulank-${number} > td`)].map(cell => cell.textContent);
    const [own, road] = [read(mulank), read(bhagyank)];
    const steps = (list, sum) => {
      const chain = [sum];
      while (chain.at(-1) > 9) chain.push(symbolTotal(String(chain.at(-1))));
      return list.length > 1 ? `${list.join(' + ')} = ${chain.join(' → ')}` : String(sum);
    };
    return [
      headline(`${mulank} · ${bhagyank}`, `Mulank ${mulank}, Bhagyank ${bhagyank}`),
      table('Your two numbers', ['Number', 'Result', 'Planet', 'Linked with'], [['Mulank', String(mulank), own[0], own[2]], ['Bhagyank', String(bhagyank), road[0], road[2]]]),
      element('p', `Mulank: ${steps([...String(day)], symbolTotal(String(day)))}.`),
      element('p', `Bhagyank: ${steps([...digits], total)}.`),
      ...(mulank === bhagyank ? [element('p', 'Your two numbers match, which happens for about 1 birth date in 9. It’s read as one strong theme.')] : []),
      element('p', `Day to day: ${own[3]}`),
      ...(mulank === bhagyank ? [] : [element('p', `For the longer road: ${road[3]}`)]),
      element('p', life === bhagyank ? `Your Western Life Path is also ${life}.` : `Your Western Life Path is ${life}, a master number that reduces to the same ${bhagyank}.`),
    ];
  },
  palindrome({ day }) {
    const [year, month, date] = day.split('-');
    const [shortMonth, shortDate, shortYear] = [Number(month), Number(date), year.slice(-2)];
    const mirrored = text => {
      const digits = text.replace(/\D/g, '');
      return digits === [...digits].reverse().join('');
    };
    const formats = [
      ['Month first, short', `${shortMonth}/${shortDate}/${shortYear}`],
      ['Month first, full year', `${shortMonth}/${shortDate}/${year}`],
      ['Month first, eight digits', `${month}/${date}/${year}`],
      ['Day first, short', `${shortDate}/${shortMonth}/${shortYear}`],
      ['Day first, full year', `${shortDate}/${shortMonth}/${year}`],
      ['Day first, eight digits', `${date}/${month}/${year}`],
      ['Year first', `${year}-${month}-${date}`],
    ];
    const matches = formats.filter(([, text]) => mirrored(text)).length;
    const name = value => new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
    // The next month-first date, in the short format, after the one entered.
    let next = '';
    for (let offset = 1; offset < 45000 && !next; offset++) {
      const value = new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
      if (!/^\d{4}-/.test(value)) break;
      const [nextYear, nextMonth, nextDate] = value.split('-');
      if (mirrored(`${Number(nextMonth)}${Number(nextDate)}${nextYear.slice(-2)}`)) next = value;
    }
    return [
      headline(matches ? 'Yes' : 'No', matches ? `a palindrome in ${matches} of ${formats.length} formats` : 'not a palindrome in any common format'),
      element('p', `${name(day)}.`),
      table('The date in each format', ['Format', 'Written', 'Palindrome?'], formats.map(([label, text]) => [label, text, mirrored(text) ? 'Yes' : 'No'])),
      ...(next ? [element('p', `The next one after it, written month first with a two-digit year, is ${name(next)}.`)] : []),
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
  const today = localDateValue(new Date());
  const { date, partnerDate, from } = form.elements;
  if (date) date.max = today;
  if (partnerDate) partnerDate.max = today;
  if (from) from.value = from.min = today;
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
