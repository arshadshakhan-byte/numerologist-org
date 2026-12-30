// Destiny Matrix arithmetic. Totals of 22 or less are kept, so each one names a Major Arcana card.
export function arcana(total) {
  while (total > 22) total = [...String(total)].reduce((sum, digit) => sum + Number(digit), 0);
  return total;
}

export function destinyMatrix(date) {
  const [year, month, birthDay] = date.split('-').map(Number);
  const day = arcana(birthDay);
  const years = arcana([...String(year)].reduce((sum, digit) => sum + Number(digit), 0));
  const base = arcana(day + month + years);
  const center = arcana(day + month + years + base);
  const corners = { fatherTalent: arcana(day + month), motherTalent: arcana(month + years), fatherLesson: arcana(years + base), motherLesson: arcana(base + day) };
  // Each arm of the diamond has a point beside the center, and one halfway between that and the tip.
  const arm = tip => { const inner = arcana(tip + center); return { inner, middle: arcana(tip + inner) }; };
  const arms = { day: arm(day), month: arm(month), years: arm(years), base: arm(base) };
  const crossing = arcana(arms.years.inner + arms.base.inner);
  const sky = arcana(month + base);
  const earth = arcana(day + years);
  const personal = arcana(sky + earth);
  const social = arcana(arcana(corners.fatherTalent + corners.fatherLesson) + arcana(corners.motherTalent + corners.motherLesson));
  return {
    day, month, years, base, center, corners, arms, crossing,
    money: arcana(crossing + arms.years.inner),
    love: arcana(crossing + arms.base.inner),
    tail: [arms.base.inner, arms.base.middle, base],
    purposes: { personal, social, spiritual: arcana(personal + social) },
  };
}
