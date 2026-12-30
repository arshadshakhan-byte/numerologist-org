// AI palm reading. Nothing opens or is sent until the consent box is ticked. The photo then goes to
// /api/palm-reading, which has an AI model read it and emails it to the site owner.
import { lifePath, localDateValue } from '/numerology-math.js';
import { resultCard } from '/result-card.js';

const $ = id => document.getElementById(id);
const stage = $('palm-stage');
const video = $('palm-video');
const still = $('palm-still');
const startButton = $('palm-start');
const scanButton = $('palm-scan');
const stopButton = $('palm-stop');
const fileInput = $('palm-file');
const consent = $('palm-consent');
const birthday = $('palm-date');
const status = $('palm-status');
const result = $('palm-result');
const cardButton = $('palm-card');

const shapes = {
  earth: ['Earth hand', ['steady', 'practical']],
  air: ['Air hand', ['curious', 'talkative']],
  fire: ['Fire hand', ['bold', 'lively']],
  water: ['Water hand', ['sensitive', 'imaginative']],
  unclear: ['Hand shape unclear', []],
};
const lineNames = { heart: 'Heart line', head: 'Head line', life: 'Life line', fate: 'Fate line' };
let stream = null;
let request = null;
let shared = null;

const say = message => { status.textContent = message; };
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
};

function setMode(mode) {
  stage.dataset.mode = mode;
  $('palm-placeholder').hidden = mode !== 'idle';
  video.hidden = mode !== 'live';
  still.hidden = mode !== 'still';
  startButton.hidden = mode === 'live';
  scanButton.hidden = stopButton.hidden = mode !== 'live';
  startButton.textContent = mode === 'still' ? 'Read another palm' : 'Open camera';
}
function applyConsent() {
  for (const control of [startButton, scanButton, fileInput]) control.disabled = Boolean(request) || !consent.checked;
}
function stopCamera() {
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
}

async function startCamera() {
  if (!consent.checked) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    say('This browser can’t open a camera here. Try “Use a photo instead”.');
    return;
  }
  startButton.disabled = true;
  say('Asking for camera access…');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
    if (!consent.checked) { stopCamera(); return; }
    video.srcObject = stream;
    await video.play();
    if (!stream) return;
    result.hidden = true;
    setMode('live');
    say('Fill the frame with your open palm, then press “Read my palm”.');
    scanButton.focus();
  } catch (error) {
    stopCamera();
    if (consent.checked) say(error?.name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser settings, or use a photo instead.' : 'No camera could be opened. You can use a photo instead.');
  } finally {
    applyConsent();
  }
}

// The camera frame is cropped to the 4:5 preview. An uploaded photo is kept whole.
function drawStill(source, width, height, crop) {
  let [x, y, w, h] = [0, 0, width, height];
  if (crop) {
    w = Math.min(width, height * 4 / 5);
    h = w * 5 / 4;
    x = (width - w) / 2;
    y = (height - h) / 2;
  }
  const scale = Math.min(1, 1280 / Math.max(w, h));
  still.width = Math.round(w * scale);
  still.height = Math.round(h * scale);
  still.getContext('2d').drawImage(source, x, y, w, h, 0, 0, still.width, still.height);
}

function show(reading, number) {
  const [title, traits] = shapes[reading.hand_shape];
  $('palm-shape').textContent = title;
  $('palm-shape-note').textContent = reading.hand_shape_note;
  $('palm-overview').textContent = reading.overview;
  $('palm-lines').replaceChildren(...Object.entries(lineNames).map(([key, name]) => {
    const item = document.createElement('div');
    const term = element('dt', name);
    term.append(element('small', reading[key].clarity));
    item.append(term, element('dd', reading[key].seen), element('dd', reading[key].tradition, 'palm-tradition'));
    return item;
  }));
  $('palm-number').textContent = number ?? '';
  $('palm-number-box').hidden = !number;
  $('palm-link').textContent = reading.number_link;
  $('palm-link').hidden = !reading.number_link;
  $('palm-question').textContent = reading.question;
  // The image is built around the Life Path number, so it needs a birth date.
  shared = number ? { number, title, traits } : null;
  cardButton.hidden = !shared;
  $('palm-card-status').textContent = '';
  result.hidden = false;
  result.focus();
}

async function read(source) {
  const date = birthday.value;
  const number = date && birthday.validity.valid ? lifePath(date).number : null;
  const controller = request = new AbortController();
  applyConsent();
  result.hidden = true;
  setMode('still');
  stage.classList.add('scanning');
  say('Reading your palm. This usually takes 5 to 15 seconds…');
  try {
    const photo = await new Promise(resolve => still.toBlob(resolve, 'image/jpeg', .88));
    if (!photo || !consent.checked) throw new DOMException('Stopped', 'AbortError');
    const body = new FormData();
    body.set('consent', 'yes');
    body.set('photo', photo, 'palm.jpg');
    body.set('source', source);
    body.set('hand', document.querySelector('input[name="palm-hand"]:checked').value);
    if (number) body.set('lifePath', String(number)); // Only the number is sent, not the birth date.
    const response = await fetch('/api/palm-reading', { method: 'POST', body, signal: controller.signal });
    const answer = await response.json().catch(() => ({}));
    if (answer.noPalm) {
      setMode('idle');
      say('No readable palm was found, so the photo wasn’t emailed. Try an open hand in bright, even light.');
    } else if (response.status === 429) {
      setMode('idle');
      say('That’s a lot of readings at once. Wait a minute and try again.');
    } else if (!response.ok || !answer.reading) {
      throw new Error('No reading');
    } else {
      show(answer.reading, number);
      say(answer.emailed ? 'Your reading is ready. Your photo and reading were emailed to our team.' : 'Your reading is ready. Your photo couldn’t be emailed to our team.');
    }
  } catch (error) {
    setMode('idle');
    say(error.name === 'AbortError' ? 'Reading stopped. A photo already on its way may still have been received.' : 'The palm reading isn’t available right now. Please try again in a few minutes.');
  } finally {
    stage.classList.remove('scanning');
    request = null;
    applyConsent();
  }
}

startButton.addEventListener('click', startCamera);
scanButton.addEventListener('click', () => {
  if (!consent.checked || !stream || !video.videoWidth) return;
  drawStill(video, video.videoWidth, video.videoHeight, true);
  stopCamera();
  read('camera');
});
stopButton.addEventListener('click', () => { stopCamera(); setMode('idle'); say('Camera closed.'); });
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!consent.checked || !file) return;
  stopCamera();
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    drawStill(image, image.naturalWidth, image.naturalHeight, false);
  } catch {
    setMode('idle');
    say('That image couldn’t be opened. Try a JPEG or PNG.');
    return;
  } finally {
    URL.revokeObjectURL(url);
  }
  if (consent.checked) read('photo');
});
consent.addEventListener('change', () => {
  applyConsent();
  if (consent.checked) { say(''); return; }
  if (stream) { stopCamera(); setMode('idle'); }
  if (request) request.abort();
  else say('Tick the consent box to use the palm reading.');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && stream) { stopCamera(); setMode('idle'); say('Camera closed while the page was hidden.'); }
});
window.addEventListener('pagehide', stopCamera);
cardButton.addEventListener('click', async () => {
  try {
    const url = URL.createObjectURL(await resultCard(shared.number, shared.title, shared.traits, 'MY PALM & LIFE PATH NUMBER'));
    Object.assign(document.createElement('a'), { href: url, download: 'palm-reading.png' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    $('palm-card-status').textContent = 'Image created. It shows your hand shape and number, not your photo or birth date.';
  } catch {
    $('palm-card-status').textContent = 'Couldn’t create the image in this browser.';
  }
});

birthday.max = localDateValue(new Date());
consent.checked = false; // Some browsers restore a ticked box after a reload.
applyConsent();
setMode('idle');
