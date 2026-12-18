import { lifePathReflection } from './life-path-reflections.js';

const studio = document.getElementById('reading-studio');
const explainButton = document.getElementById('explain-reading');
const speakButton = document.getElementById('speak-reading');
const speakTitle = document.getElementById('speak-title');
const sealButton = document.getElementById('show-seal');
const aiPanel = document.getElementById('studio-ai');
const aiStatus = document.getElementById('ai-status');
const aiText = document.getElementById('ai-explanation');
const speechStatus = document.getElementById('speech-status');
const transcript = document.getElementById('reading-transcript');
const sealPanel = document.getElementById('studio-seal');
const sealStatus = document.getElementById('seal-status');
const viewerSlot = document.getElementById('seal-viewer');

let result;
let explanationRequest;
let playback;
let viewerLibrary;
let viewerSession = 0;

function setListening(active) {
  speakTitle.textContent = active ? 'Stop narration' : 'Read aloud';
  speakButton.toggleAttribute('data-playing', active);
}

function stopSpeaking() {
  const current = playback;
  playback = undefined;
  current?.stop();
  setListening(false);
}

function finishSpeaking(current, message) {
  if (playback !== current) return;
  playback = undefined;
  setListening(false);
  speechStatus.textContent = message;
}

function closeSeal() {
  viewerSession++;
  sealPanel.hidden = true;
  sealButton.setAttribute('aria-expanded', 'false');
  viewerSlot.replaceChildren();
}

document.addEventListener('life-path:change', ({ detail }) => {
  if (result?.number === detail?.number) return;
  result = detail;
  studio.hidden = !result;
  explanationRequest?.abort();
  explanationRequest = undefined;
  explainButton.disabled = false;
  aiPanel.hidden = true;
  aiText.replaceChildren();
  aiStatus.textContent = '';
  stopSpeaking();
  speechStatus.textContent = '';
  transcript.hidden = true;
  transcript.open = false;
  transcript.querySelector('p').textContent = '';
  closeSeal();
});

explainButton.addEventListener('click', async () => {
  if (!result || explanationRequest || aiText.childElementCount) return;
  const request = new AbortController();
  explanationRequest = request;
  explainButton.disabled = true;
  aiPanel.hidden = false;
  aiStatus.textContent = 'Writing your explanation…';

  try {
    const response = await fetch(`/api/life-path-reading/${result.number}`, { signal: request.signal });
    if (!response.ok) throw new Error('Reading unavailable');
    const { explanation } = await response.json();
    if (typeof explanation !== 'string' || !explanation.trim()) throw new Error('Empty reading');
    if (explanationRequest !== request) return;
    const paragraphs = explanation.trim().split(/\n\s*\n/).map(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    });
    aiText.replaceChildren(...paragraphs);
    aiStatus.textContent = 'Explanation ready.';
  } catch {
    if (explanationRequest === request) aiStatus.textContent = 'AI is unavailable right now. Your original reading is still above. You can try again.';
  } finally {
    if (explanationRequest === request) {
      explanationRequest = undefined;
      explainButton.disabled = aiText.childElementCount > 0;
    }
  }
});

async function playRecordedReading() {
  const audio = new Audio(`/life-path-audio/${result.number}.mp3`);
  transcript.querySelector('p').textContent = lifePathReflection(result.number);
  transcript.hidden = false;
  const current = { stop: () => audio.pause() };
  playback = current;
  setListening(true);
  speechStatus.textContent = 'Loading your guided reading…';
  audio.addEventListener('ended', () => finishSpeaking(current, 'Narration finished.'), { once: true });
  audio.addEventListener('error', () => finishSpeaking(current, 'Narration could not play. Your reading is available in text.'), { once: true });
  try {
    await audio.play();
    if (playback === current) {
      speechStatus.textContent = 'Playing your guided reflection.';
    }
  } catch {
    finishSpeaking(current, 'Narration could not play. Your reading is available in text.');
  }
}

speakButton.addEventListener('click', () => {
  if (!result) return;
  if (playback) {
    stopSpeaking();
    speechStatus.textContent = 'Narration stopped.';
    return;
  }
  void playRecordedReading();
});

window.addEventListener('pagehide', stopSpeaking);

function loadViewer() {
  if (customElements.get('model-viewer')) return Promise.resolve();
  viewerLibrary ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
    script.crossOrigin = 'anonymous';
    script.integrity = 'sha384-wjsPzEO+lXOf7d9csIDfAQpPt2OKuUU3m0K9qsdKIuzX4N8czSF6hdh23eAbZa3p';
    script.referrerPolicy = 'no-referrer';
    script.addEventListener('load', () => {
      if (customElements.get('model-viewer')) resolve();
      else reject(new Error('3D viewer unavailable'));
    }, { once: true });
    script.addEventListener('error', reject, { once: true });
    document.head.append(script);
  }).catch(error => {
    viewerLibrary = undefined;
    throw error;
  });
  return viewerLibrary;
}

sealButton.addEventListener('click', async () => {
  if (!result) return;
  if (!sealPanel.hidden) {
    closeSeal();
    return;
  }
  const session = ++viewerSession;
  const { number } = result;
  sealPanel.hidden = false;
  sealButton.setAttribute('aria-expanded', 'true');
  sealStatus.textContent = `Loading your Life Path ${number} seal…`;
  const showError = message => {
    if (viewerSession !== session) return;
    viewerSlot.replaceChildren();
    sealStatus.textContent = message;
  };

  try {
    await loadViewer();
    if (viewerSession !== session) return;
    const viewer = document.createElement('model-viewer');
    viewer.setAttribute('alt', `Life Path ${number} in raised brass on a dark circular stand`);
    viewer.setAttribute('loading', 'eager');
    viewer.setAttribute('camera-controls', '');
    viewer.setAttribute('interaction-prompt', 'none');
    viewer.setAttribute('touch-action', 'pan-y');
    viewer.setAttribute('camera-orbit', '18deg 76deg 105%');
    viewer.setAttribute('shadow-intensity', '0.65');
    viewer.setAttribute('ar', '');
    viewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
    viewer.addEventListener('load', () => {
      if (viewerSession === session) sealStatus.textContent = `Life Path ${number} seal ready.`;
    });
    viewer.addEventListener('error', () => showError('The 3D preview could not load on this device. Your reading is still above.'));
    viewer.addEventListener('ar-status', event => {
      if (viewerSession === session && event.detail.status === 'failed') {
        sealStatus.textContent = 'AR could not start. You can still rotate your seal in 3D.';
      }
    });
    const place = document.createElement('button');
    place.type = 'button';
    place.slot = 'ar-button';
    place.textContent = 'Place in your space';
    place.className = 'studio-place';
    viewer.append(place);
    viewer.setAttribute('src', `/life-path-models/${number}.glb`);
    viewerSlot.replaceChildren(viewer);
  } catch {
    showError('The 3D viewer is unavailable right now. Your reading is still above.');
  }
});
