// The nine-digit dial: each digit swells with the number of letters in the name that carry it,
// and digits missing from the name stay hollow.
const NS = 'http://www.w3.org/2000/svg';
const point = (digit, radius) => {
  const angle = (digit - 1) * 40 * Math.PI / 180 - Math.PI / 2;
  return [200 + radius * Math.cos(angle), 200 + radius * Math.sin(angle)];
};
const add = (parent, tag, attributes, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
};

export function createDial(svg) {
  const ring = add(svg, 'g', { class: 'dial-ring' });
  for (let tick = 0; tick < 108; tick += 1) {
    const angle = tick * Math.PI / 54;
    const inner = tick % 12 ? 184 : 176;
    add(ring, 'line', { x1: 200 + inner * Math.cos(angle), y1: 200 + inner * Math.sin(angle), x2: 200 + 190 * Math.cos(angle), y2: 200 + 190 * Math.sin(angle) });
  }
  add(svg, 'circle', { class: 'dial-orbit', cx: 200, cy: 200, r: 142 });
  add(svg, 'polygon', { class: 'dial-star', points: [1, 5, 9, 4, 8, 3, 7, 2, 6].map(digit => point(digit, 142).join()).join(' ') });
  const nodes = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => {
    const [x, y] = point(digit, 142);
    const group = add(svg, 'g', { class: 'dial-node', transform: `translate(${x} ${y})` });
    const disc = add(group, 'circle', { r: 27 });
    add(group, 'text', { 'text-anchor': 'middle', dy: '.34em' }, digit);
    return { group, disc };
  });
  const centre = add(svg, 'text', { class: 'dial-centre', x: 200, y: 200, 'text-anchor': 'middle', dy: '.33em' }, '');
  const caption = add(svg, 'text', { class: 'dial-label', x: 200, y: 262, 'text-anchor': 'middle' }, '');

  return ({ counts = null, number = '', label = '' }) => {
    const most = counts ? Math.max(...Object.values(counts)) : 0;
    nodes.forEach(({ group, disc }, index) => {
      const count = counts?.[index + 1] ?? 0;
      group.classList.toggle('lit', count > 0);
      group.classList.toggle('most', count > 0 && count === most);
      disc.style.transform = `scale(${count ? .72 + .55 * count / most : .62})`;
    });
    centre.textContent = number;
    caption.textContent = label;
  };
}
