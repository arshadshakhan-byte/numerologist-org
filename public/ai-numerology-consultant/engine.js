// Every number the consultant shows or discusses is worked out here, in the browser for the
// profile panel and on the server for the AI. The AI only ever receives finished results.
// The base rules come from the site's own calculators, so both always agree.
import {
  reduceNumber, reductionChain, lifePath, nameNumbers, karmicDebt, pinnacles, universalDay,
  personalYear, personalMonth, personalDay, daysInMonth,
} from '../numerology-math.js';

const CHALDEAN = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1, B: 2, K: 2, R: 2, C: 3, G: 3, L: 3, S: 3, D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5, U: 6, V: 6, W: 6, O: 7, Z: 7, F: 8, P: 8,
};
const SPECIAL = { ß: 'ss', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'TH', ı: 'i' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const digitSum = number => [...String(number)].reduce((sum, digit) => sum + Number(digit), 0);
const pythagorean = letter => (letter.charCodeAt(0) - 65) % 9 + 1;
const chain = total => reductionChain(total).join(' → ');
// The same steps without the stop at 11, 22, and 33.
function fullChain(total) {
  const steps = [total];
  while (steps.at(-1) > 9) steps.push(digitSum(steps.at(-1)));
  return steps.join(' → ');
}
const monthName = month => MONTHS[month - 1];
export const longDate = date => {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${monthName(month)} ${year}`;
};

const latin = name => name.replace(/[ßæÆœŒøØłŁđĐðÐþÞı]/g, letter => SPECIAL[letter]).normalize('NFD').replace(/\p{M}/gu, '');

export function nameProblem(name) {
  if (typeof name !== 'string' || !name.trim()) return 'Enter a name.';
  if (name.length > 100) return 'Use 100 characters or fewer.';
  const plain = latin(name);
  if (/[^A-Za-z\s.'’‘`-]/.test(plain)) return 'Write the name in Latin letters (A to Z), without numbers. Accents are fine.';
  if (!/[A-Za-z]/.test(plain)) return 'Enter a name.';
  return null;
}

export function dateProblem(date, today = new Date().toISOString().slice(0, 10)) {
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '')?.map(Number) ?? [];
  if (!year || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return 'Enter a complete, valid date.';
  if (year < 1900) return 'Use a year from 1900 onward.';
  if (date > today) return 'This date is in the future.';
  return null;
}

function letterWork(name, valueOf) {
  const words = latin(name).toUpperCase().split(/\s+/).map(word => word.replace(/[^A-Z]/g, '')).filter(Boolean);
  const parts = words.map(word => {
    const values = [...word].map(valueOf);
    return { word, values, total: values.reduce((sum, value) => sum + value, 0) };
  });
  return {
    parts,
    total: parts.reduce((sum, part) => sum + part.total, 0),
    letters: parts.map(({ word, values, total }) => `${word}: ${[...word].map((letter, index) => letter + values[index]).join(' ')} = ${total}`).join('; '),
  };
}

export function analyseName(name) {
  const work = letterWork(name, pythagorean);
  const core = nameNumbers(latin(name));
  const { expression, soulUrge, personality } = core.letterTotals;
  const counts = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => [digit, 0]));
  for (const part of work.parts) for (const value of part.values) counts[value] += 1;
  const most = Math.max(...Object.values(counts));
  const digits = Object.keys(counts).map(Number);
  const initials = work.parts.map(part => part.values[0]);
  const initialTotal = initials.reduce((sum, value) => sum + value, 0);
  const part = (total, number) => total ? { number, total, working: chain(total), debt: karmicDebt(total) } : null;
  return {
    letters: work.letters,
    destiny: part(expression, core.expression),
    soulUrge: part(soulUrge, core.soulUrge),
    personality: part(personality, core.personality),
    balance: { number: reduceNumber(initialTotal), working: `${initials.join(' + ')} = ${fullChain(initialTotal)}` },
    hiddenPassion: digits.filter(digit => counts[digit] === most),
    karmicLessons: digits.filter(digit => !counts[digit]),
    counts,
  };
}

export function chaldeanName(name) {
  const work = letterWork(name, letter => CHALDEAN[letter]);
  let compound = work.total;
  while (compound > 52) compound = digitSum(compound);
  return { name, letters: work.letters, total: work.total, compound: compound > 9 ? compound : null, root: reduceNumber(work.total), working: fullChain(work.total) };
}

export function birthNumbers(birthDate) {
  const life = lifePath(birthDate);
  return {
    lifePath: { number: life.number, total: life.total, working: `${life.parts.join(' + ')} = ${chain(life.total)}`, debt: karmicDebt(life.total) },
    birthday: { number: life.day, root: reduceNumber(life.day), working: fullChain(life.day), debt: [13, 14, 16, 19].includes(life.day) ? life.day : null },
  };
}

// `usedName` is the everyday name, which Chaldean practice reads instead of the birth name.
export function buildProfile({ name, birthDate, usedName }) {
  const birth = birthNumbers(birthDate);
  const letters = analyseName(name);
  const maturityTotal = birth.lifePath.number + letters.destiny.number;
  const peaks = pinnacles(birthDate);
  const debts = [
    ['Life Path', birth.lifePath.debt], ['Birthday', birth.birthday.debt], ['Destiny', letters.destiny.debt],
    ['Soul Urge', letters.soulUrge?.debt], ['Personality', letters.personality?.debt],
  ].filter(([, debt]) => debt).map(([position, number]) => ({ position, number }));
  return {
    name: name.trim(),
    birthDate,
    ...birth,
    ...letters,
    maturity: { number: reduceNumber(maturityTotal, true), working: `${birth.lifePath.number} + ${letters.destiny.number} = ${chain(maturityTotal)}` },
    debts,
    pinnacles: peaks.pinnacles.map((number, index) => ({
      number,
      challenge: peaks.challenges[index],
      ages: index === 0 ? `birth to ${peaks.turningAges[0]}` : index === 3 ? `${peaks.turningAges[2] + 1} onward` : `${peaks.turningAges[index - 1] + 1} to ${peaks.turningAges[index]}`,
    })),
    chaldean: { ...chaldeanName(usedName?.trim() || name.trim()), birthRoot: birth.birthday.root },
  };
}

export function dayForecast(birthDate, date) {
  const [, birthMonth, birthDay] = birthDate.split('-').map(Number);
  const [year, month, day] = date.split('-').map(Number);
  const yearNumber = personalYear(birthMonth, birthDay, year);
  const monthNumber = personalMonth(yearNumber, month);
  return {
    date,
    personalYear: yearNumber,
    personalMonth: monthNumber,
    personalDay: personalDay(monthNumber, day),
    universalDay: universalDay(year, month, day),
    working: {
      year: `${reduceNumber(birthMonth)} + ${reduceNumber(birthDay)} + ${reduceNumber(year)} = ${fullChain(reduceNumber(birthMonth) + reduceNumber(birthDay) + reduceNumber(year))}`,
      month: `${yearNumber} + ${month} = ${fullChain(yearNumber + month)}`,
      day: `${monthNumber} + ${day} = ${fullChain(monthNumber + day)}`,
    },
  };
}

export function yearForecast(birthDate, year) {
  const { personalYear: number, working } = dayForecast(birthDate, `${year}-01-01`);
  return {
    year,
    personalYear: number,
    working: working.year,
    universalYear: { number: reduceNumber(year, true), working: chain(year) },
    months: MONTHS.map((month, index) => ({ month, number: personalMonth(number, index + 1) })),
  };
}

// The same three rhythms and playful scores as the site's compatibility calculator.
const RHYTHMS = [['Free spirits', [1, 5, 7]], ['Builders', [2, 4, 8, 11, 22]], ['Heart-led', [3, 6, 9, 33]]];
const rhythmOf = number => RHYTHMS.find(([, numbers]) => numbers.includes(number))[0];
export function compatibility(first, second) {
  const people = [first, second].map(({ name, birthDate }) => {
    const birth = birthNumbers(birthDate);
    const names = name ? analyseName(name) : null;
    return { name: name || null, lifePath: birth.lifePath, birthday: birth.birthday, destiny: names?.destiny ?? null, soulUrge: names?.soulUrge ?? null, rhythm: rhythmOf(birth.lifePath.number) };
  });
  const [a, b] = people;
  const pair = [a.rhythm, b.rhythm];
  let score = 82;
  if (a.lifePath.number === b.lifePath.number) score = 88;
  else if (a.rhythm !== b.rhythm) score = !pair.includes('Free spirits') ? 70 : pair.includes('Heart-led') ? 66 : 56;
  return { people, score, relation: score === 88 ? 'same number' : score === 82 ? 'same rhythm' : 'different rhythms' };
}
