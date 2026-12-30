export function reduceNumber(number, keepMaster = false) {
  while (number > 9 && !(keepMaster && [11, 22, 33].includes(number))) {
    number = [...String(number)].reduce((sum, digit) => sum + Number(digit), 0);
  }
  return number;
}

export function lifePath(date) {
  const [year, month, day] = date.split('-').map(Number);
  const parts = [month, day, year].map(part => reduceNumber(part, true));
  const total = parts.reduce((sum, part) => sum + part, 0);
  return { year, month, day, parts, total, number: reduceNumber(total, true) };
}

export function nameNumbers(name) {
  const letters = name.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/[^A-Z]/g, '');
  let vowels = 0;
  let consonants = 0;
  for (const letter of letters) {
    const value = (letter.charCodeAt(0) - 65) % 9 + 1;
    if ('AEIOU'.includes(letter)) vowels += value;
    else consonants += value;
  }
  return {
    letterTotals: { expression: vowels + consonants, soulUrge: vowels, personality: consonants },
    expression: reduceNumber(vowels + consonants, true),
    soulUrge: reduceNumber(vowels, true),
    personality: reduceNumber(consonants, true),
  };
}

export function personalYear(birthMonth, birthDay, calendarYear) {
  return reduceNumber(reduceNumber(birthMonth) + reduceNumber(birthDay) + reduceNumber(calendarYear));
}

export function personalMonth(yearNumber, calendarMonth) {
  return reduceNumber(yearNumber + calendarMonth);
}

export function personalDay(monthNumber, calendarDay) {
  return reduceNumber(monthNumber + calendarDay);
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dayCalendar(birthMonth, birthDay, year, month) {
  const yearNumber = personalYear(birthMonth, birthDay, year);
  const monthNumber = personalMonth(yearNumber, month);
  return {
    yearNumber,
    monthNumber,
    days: Array.from({ length: daysInMonth(year, month) }, (_, index) => personalDay(monthNumber, index + 1)),
  };
}

export function monthCalendar(birthMonth, birthDay, startYear, startMonth) {
  return Array.from({ length: 12 }, (_, offset) => {
    const index = startMonth - 1 + offset;
    const year = startYear + Math.floor(index / 12);
    const month = index % 12 + 1;
    const yearNumber = personalYear(birthMonth, birthDay, year);
    return { year, month, yearNumber, number: personalMonth(yearNumber, month) };
  });
}

export function localDateValue(date) {
  const [year, month, day] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const digitSum = number => [...String(number)].reduce((sum, digit) => sum + Number(digit), 0);

// Every total passed through on the way to a single digit, stopping at a master number: 49 -> [49, 13, 4].
export function reductionChain(number) {
  const chain = [number];
  while (chain.at(-1) > 9 && ![11, 22, 33].includes(chain.at(-1))) chain.push(digitSum(chain.at(-1)));
  return chain;
}

export const karmicDebt = number => reductionChain(number).find(step => [13, 14, 16, 19].includes(step)) ?? null;

export const loShuLines = [
  { name: 'Mental plane', numbers: [4, 9, 2] },
  { name: 'Emotional plane', numbers: [3, 5, 7] },
  { name: 'Practical plane', numbers: [8, 1, 6] },
  { name: 'Thought plane', numbers: [4, 3, 8] },
  { name: 'Will plane', numbers: [9, 5, 1] },
  { name: 'Action plane', numbers: [2, 7, 6] },
  { name: 'Diagonal', numbers: [4, 5, 6] },
  { name: 'Diagonal', numbers: [2, 5, 8] },
];

export function loShuGrid(date) {
  const digits = date.replace(/\D/g, '');
  const counts = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(number => [number, digits.split(String(number)).length - 1]));
  return {
    counts,
    missing: Object.keys(counts).map(Number).filter(number => counts[number] === 0),
    full: loShuLines.filter(line => line.numbers.every(number => counts[number])),
    empty: loShuLines.filter(line => line.numbers.every(number => !counts[number])),
    driver: reduceNumber(Number(date.slice(-2))),
    conductor: reduceNumber(digitSum(digits)),
  };
}

export function pinnacles(date) {
  const life = lifePath(date);
  const [month, day, year] = life.parts.map(part => reduceNumber(part));
  const first = reduceNumber(month + day, true);
  const second = reduceNumber(day + year, true);
  const challenges = [Math.abs(month - day), Math.abs(day - year)];
  const firstEnds = 36 - reduceNumber(life.number);
  return {
    parts: [month, day, year],
    lifePath: life.number,
    pinnacles: [first, second, reduceNumber(first + second, true), reduceNumber(month + year, true)],
    challenges: [...challenges, Math.abs(challenges[0] - challenges[1]), Math.abs(month - year)],
    turningAges: [firstEnds, firstEnds + 9, firstEnds + 18],
  };
}

export function universalDay(year, month, day) {
  return reduceNumber(reduceNumber(year) + reduceNumber(month) + reduceNumber(day));
}

const addDays = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

// Dates whose Personal Day is one of two chosen numbers. "strong" also needs the Personal Month to match.
export function favorableDays(birthday, [lead, second], from, length, week = 'any') {
  const [, birthMonth, birthDay] = birthday.split('-').map(Number);
  const found = [];
  for (let offset = 0; offset < length; offset++) {
    const date = addDays(from, offset);
    const [year, month, day] = date.split('-').map(Number);
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    if ((week === 'weekend' && !weekend) || (week === 'weekday' && weekend)) continue;
    const monthNumber = personalMonth(personalYear(birthMonth, birthDay, year), month);
    const number = personalDay(monthNumber, day);
    if (number !== lead && number !== second) continue;
    const monthFits = monthNumber === lead || monthNumber === second;
    found.push({ date, number, monthNumber, strength: number === second ? 1 : monthFits ? 3 : 2 });
  }
  return found;
}

// One entry per calendar year from birth, with its Personal Year and the pinnacle in force after that year's birthday.
export function lifeTimeline(date, lastAge = 90) {
  const chart = pinnacles(date);
  const [born, month, day] = date.split('-').map(Number);
  return Array.from({ length: lastAge + 1 }, (_, age) => {
    const phase = chart.turningAges.filter(turn => age >= turn).length;
    return {
      year: born + age,
      age,
      number: personalYear(month, day, born + age),
      phase,
      pinnacle: chart.pinnacles[phase],
      challenge: chart.challenges[phase],
      turning: chart.turningAges.includes(age),
    };
  });
}

// The three rhythms used by the compatibility calculator. Master numbers follow 2, 4, and 6.
const rhythms = { 1: 'Free spirits', 5: 'Free spirits', 7: 'Free spirits', 2: 'Builders', 4: 'Builders', 8: 'Builders', 3: 'Heart-led', 6: 'Heart-led', 9: 'Heart-led' };
export const rhythmOf = number => rhythms[reduceNumber(number)];
