export const dayMinutes = 24 * 60;

export function parseClock(value) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

export function formatClock(minute) {
  return [Math.floor(minute / 60), minute % 60].map(part => String(part).padStart(2, '0')).join(':');
}

function wrapMinute(minute) {
  return ((minute % dayMinutes) + dayMinutes) % dayMinutes;
}

export function clueWindows(mode, start, end, spread) {
  const from = mode === 'approximate' ? wrapMinute(start - spread) : start;
  const through = mode === 'approximate' ? wrapMinute(start + spread) : mode === 'range' ? end : start;
  return through < from ? [[0, through], [from, dayMinutes - 1]] : [[from, through]];
}

export function compareClues(clues) {
  const counts = new Uint8Array(dayMinutes);
  const masks = new Uint16Array(dayMinutes);
  for (const [index, windows] of clues.entries()) {
    for (const [from, through] of windows) {
      for (let minute = from; minute <= through; minute += 1) {
        counts[minute] += 1;
        masks[minute] |= 1 << index;
      }
    }
  }

  const peak = Math.max(...counts);
  const bands = [];
  for (let from = 0; from < dayMinutes;) {
    let until = from + 1;
    while (until < dayMinutes && masks[until] === masks[from]) until += 1;
    if (counts[from]) bands.push({ from, through: until - 1, count: counts[from], mask: masks[from] });
    from = until;
  }
  const best = bands.filter(band => band.count === peak);
  const common = peak === clues.length ? best : [];
  const withoutCounts = clues.map((windows, index) => counts.reduce((total, count, minute) => {
    const covered = (masks[minute] >> index) & 1;
    return total + Number(count - covered === clues.length - 1);
  }, 0));
  return { peak, bands, best, common, withoutCounts };
}

export function clockMatches(number, windows = [[0, dayMinutes - 1]]) {
  const matches = [];
  for (const [from, through] of windows) {
    for (let minute = from; minute <= through; minute += 1) {
      const digits = formatClock(minute).replace(':', '');
      const sum = [...digits].reduce((total, digit) => total + Number(digit), 0);
      if (sum && (sum - 1) % 9 + 1 === number) matches.push(minute);
    }
  }
  return matches;
}
