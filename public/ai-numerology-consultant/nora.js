// Nora, the consultant's face: matching portrait frames, stacked and switched to blink, smile, wink, and wave.
const folder = '/ai-numerology-consultant/nora/';
const frames = ['rest', 'blink', 'smile', 'wink', 'wave', 'wave-out'];
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** Creates one portrait. `mood` shows 'smile', 'wink', or 'wave' for a while, then returns to rest. */
export function createNora(className = '') {
  const node = document.createElement('span');
  node.className = `nora ${className}`.trim();
  node.dataset.mood = 'rest';
  node.setAttribute('aria-hidden', 'true');
  const figure = document.createElement('span');
  figure.className = 'nora-figure';
  for (const frame of frames) {
    const image = document.createElement('img');
    image.src = `${folder}${frame}.webp`;
    image.alt = '';
    image.width = image.height = 640;
    image.className = `nora-${frame}`;
    image.draggable = false;
    figure.append(image);
  }
  node.append(figure);

  let timer = 0;
  return {
    node,
    mood(name, duration = 2000) {
      if (still.matches) return;
      clearTimeout(timer);
      node.dataset.mood = name;
      timer = setTimeout(() => { node.dataset.mood = 'rest'; }, duration);
    },
  };
}
