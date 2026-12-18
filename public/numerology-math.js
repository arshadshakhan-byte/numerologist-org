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
