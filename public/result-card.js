// Draws a result built around a Life Path number as a portrait PNG in the browser. The birth date is never included.
const size = { width: 1080, height: 1350 };

export async function resultCard(number, title, traits, heading = 'MY LIFE PATH NUMBER') {
  await Promise.all(['600 400px "Cormorant Garamond"', 'italic 400 80px "Cormorant Garamond"', '600 30px "Instrument Sans"'].map(font => document.fonts.load(font))).catch(() => {});
  const canvas = Object.assign(document.createElement('canvas'), size);
  const context = canvas.getContext('2d');
  const center = size.width / 2;
  const wheel = 560;
  const wash = context.createRadialGradient(center, wheel, 40, center, wheel, 760);
  wash.addColorStop(0, '#5a3b27');
  wash.addColorStop(1, '#211812');
  context.fillStyle = wash;
  context.fillRect(0, 0, size.width, size.height);

  context.strokeStyle = '#dfb477';
  const circle = (x, y, radius) => { context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.stroke(); };
  context.lineWidth = 2;
  context.globalAlpha = .35;
  for (let petal = 0; petal < 12; petal++) {
    context.beginPath();
    context.ellipse(center + Math.sin(petal * Math.PI / 6) * 165, wheel - Math.cos(petal * Math.PI / 6) * 165, 110, 195, petal * Math.PI / 6, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalAlpha = .8;
  circle(center, wheel, 372);
  circle(center, wheel, 440);
  context.globalAlpha = 1;
  context.fillStyle = '#2b1e16';
  context.beginPath(); context.arc(center, wheel, 205, 0, Math.PI * 2); context.fill();
  circle(center, wheel, 205);

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const text = (value, y, font, color) => { context.font = font; context.fillStyle = color; context.fillText(value, center, y); };
  const base = number > 9 ? [...String(number)].reduce((sum, digit) => sum + Number(digit), 0) : number;
  for (let digit = 1; digit <= 9; digit++) {
    const angle = (digit - 1) * Math.PI * 2 / 9 - Math.PI / 2;
    context.font = '600 48px "Cormorant Garamond", Georgia, serif';
    context.fillStyle = digit === base ? '#fff1dc' : '#b17d42';
    context.fillText(digit, center + Math.cos(angle) * 406, wheel + Math.sin(angle) * 406);
  }
  text(number, wheel + 4, '600 270px "Cormorant Garamond", Georgia, serif', '#f1c78d');
  text(heading, 70, '600 28px "Instrument Sans", sans-serif', '#e2b87d');
  text(title, 1100, 'italic 400 104px "Cormorant Garamond", Georgia, serif', '#fbefdb');
  text(traits.join('  ·  '), 1190, '600 32px "Instrument Sans", sans-serif', '#d5bfa8');
  text('Find yours free at numerologist.org', 1282, '600 28px "Instrument Sans", sans-serif', '#e2b87d');
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image unavailable')), 'image/png'));
}
