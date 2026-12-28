import { reduceNumber } from '/numerology-math.js';
import { FACE_MEANINGS } from '/face-meanings.js';

// Face scan & numerology score. The reading is calculated in the browser. The
// scanner stays locked until the visitor ticks the consent box, and a completed
// scan is then sent to /api/face-scan, which emails it to the site owner.

const $ = id => document.getElementById(id);
const stage = $('face-stage');
const video = $('face-video');
const still = $('face-still');
const placeholder = $('face-placeholder');
const startButton = $('face-start');
const scanButton = $('face-scan');
const stopButton = $('face-stop');
const fileInput = $('face-file');
const status = $('face-status');
const result = $('face-result');
const consent = $('face-consent');

const passes = [...$('face-passes').children];
const PASS_TIME = 800;
const PASS_MESSAGES = {
  light: 'Pass 1 of 4: reading the light…',
  warmth: 'Pass 2 of 4: reading the warmth…',
  balance: 'Pass 3 of 4: comparing left and right…',
  number: 'Pass 4 of 4: finding your number…',
};

let stream = null;
let scanning = false;
const detector = 'FaceDetector' in window ? safeDetector() : null;

function safeDetector() {
  try { return new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 }); } catch { return null; }
}

function say(message) { status.textContent = message; }

function setMode(mode) {
  stage.dataset.mode = mode;
  placeholder.hidden = mode !== 'idle';
  video.hidden = mode !== 'live';
  still.hidden = mode !== 'still';
  startButton.hidden = mode === 'live';
  scanButton.hidden = mode !== 'live';
  stopButton.hidden = mode !== 'live';
  startButton.textContent = mode === 'still' ? 'Scan again' : 'Open camera';
}

// Without consent the camera, the scan, and the photo picker are all unavailable.
function applyConsent() {
  for (const control of [startButton, scanButton, fileInput]) control.disabled = scanning || !consent.checked;
}

function resetPasses() {
  for (const pass of passes) {
    pass.classList.remove('active', 'done');
    pass.querySelector('.face-pass-digit')?.remove();
  }
}

// Step through the four passes in the story beside the scanner. Returns false if
// the visitor closes the camera or withdraws consent partway through.
async function runPasses(canContinue) {
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scanning = true;
  applyConsent();
  resetPasses();
  stage.classList.add('scanning');
  for (const pass of passes) {
    stage.dataset.pass = pass.dataset.pass;
    pass.classList.add('active');
    say(quick ? 'Scanning…' : PASS_MESSAGES[pass.dataset.pass]);
    await new Promise(resolve => setTimeout(resolve, quick ? 25 : PASS_TIME));
    pass.classList.remove('active');
    if (!canContinue()) break;
    pass.classList.add('done');
  }
  stage.classList.remove('scanning');
  delete stage.dataset.pass;
  scanning = false;
  applyConsent();
  if (canContinue()) return true;
  resetPasses();
  say(consent.checked ? 'Scan stopped.' : 'Tick the consent box to use the face scan.');
  return false;
}

function showPassDigits(reading) {
  const digits = { light: reading.lightDigit, warmth: reading.warmthDigit, balance: reading.balanceDigit, number: reading.number };
  for (const pass of passes) {
    const digit = document.createElement('span');
    digit.className = 'face-pass-digit';
    digit.textContent = digits[pass.dataset.pass];
    pass.append(digit);
  }
}

function stopCamera() {
  if (stream) stream.getTracks().forEach(track => track.stop());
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
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
      audio: false,
    });
    if (!consent.checked) { stopCamera(); say(''); return; }
    video.srcObject = stream;
    await video.play();
    if (!stream) return;
    setMode('live');
    say('Center your face in the oval, then press “Scan my face”.');
    scanButton.focus();
  } catch (error) {
    stopCamera();
    if (!consent.checked) { say(''); return; }
    say(error?.name === 'NotAllowedError'
      ? 'Camera access was blocked. Allow it in your browser settings, or use a photo instead.'
      : 'No camera could be opened. You can use a photo instead.');
  } finally {
    applyConsent();
  }
}

// Draw a source (video or image) into the visible still canvas, mirrored like a selfie
// when it comes from the camera, cropped to the stage's aspect ratio.
function drawStill(source, width, height, mirror) {
  const targetRatio = 4 / 5;
  let sw = width;
  let sh = width / targetRatio;
  if (sh > height) { sh = height; sw = height * targetRatio; }
  const sx = (width - sw) / 2;
  const sy = (height - sh) / 2;
  still.width = 480;
  still.height = 600;
  const ctx = still.getContext('2d', { willReadFrequently: true });
  ctx.save();
  if (mirror) { ctx.translate(still.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, still.width, still.height);
  ctx.restore();
  return ctx;
}

async function findFace() {
  if (!detector) return null;
  try {
    const faces = await detector.detect(still);
    return faces.length ? faces[0].boundingBox : false;
  } catch { return null; }
}

// Read the oval region (or the detected face box) and reduce it to simple features.
function measure(ctx, box) {
  const region = box || { x: still.width * .22, y: still.height * .14, width: still.width * .56, height: still.height * .66 };
  const size = 64;
  const sample = document.createElement('canvas');
  sample.width = size;
  sample.height = size;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(still, region.x, region.y, region.width, region.height, 0, 0, size, size);
  const { data } = sctx.getImageData(0, 0, size, size);

  const lum = new Float32Array(size * size);
  let r = 0, g = 0, b = 0, count = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - size / 2 + .5) / (size / 2);
      const dy = (y - size / 2 + .5) / (size / 2);
      const i = (y * size + x) * 4;
      lum[y * size + x] = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
      if (dx * dx + dy * dy > 1) continue; // keep the elliptical face area only
      r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
    }
  }
  r /= count; g /= count; b /= count;
  const light = .2126 * r + .7152 * g + .0722 * b;

  let variance = 0;
  for (let i = 0; i < lum.length; i++) variance += (lum[i] - light) ** 2;
  const contrast = Math.sqrt(variance / lum.length);

  // Left-right symmetry: compare each pixel with its mirror image.
  let diff = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size / 2; x++) diff += Math.abs(lum[y * size + x] - lum[y * size + (size - 1 - x)]);
  }
  const balance = Math.max(0, Math.min(1, 1 - diff / (size * size / 2) / 60));
  const warmth = Math.max(0, Math.min(1, (r - b + 20) / 90));

  return { light, contrast, balance, warmth };
}

function toDigit(value, salt) { return reduceNumber(Math.max(1, Math.round(value) + salt)); }

function score(features) {
  const lightDigit = toDigit(features.light, 0);
  const warmthDigit = toDigit(features.warmth * 100, 3);
  const balanceDigit = toDigit(features.balance * 100 + features.contrast, 7);
  const number = reduceNumber(lightDigit + warmthDigit + balanceDigit + reduceNumber(Math.round(features.contrast)), true);
  // Harmony rewards balanced, evenly lit frames.
  const evenLight = 1 - Math.min(1, Math.abs(features.light - 140) / 140);
  const harmony = Math.round(Math.max(12, Math.min(99, features.balance * 62 + evenLight * 28 + Math.min(features.contrast, 60) / 6)));
  return { lightDigit, warmthDigit, balanceDigit, number, harmony, balancePct: Math.round(features.balance * 100) };
}

function show(reading) {
  const [title, meaning] = FACE_MEANINGS[reading.number];
  $('face-number').textContent = reading.number;
  $('face-score-value').textContent = reading.harmony;
  $('face-title').textContent = title;
  $('face-meaning').textContent = meaning;
  $('face-light').textContent = reading.lightDigit;
  $('face-warmth').textContent = reading.warmthDigit;
  $('face-balance').innerHTML = `${reading.balanceDigit} <small>${reading.balancePct}% mirror match</small>`;
  showPassDigits(reading);
  result.hidden = false;
  const meter = $('face-meter');
  meter.style.transform = 'scaleX(0)';
  requestAnimationFrame(() => requestAnimationFrame(() => { meter.style.transform = `scaleX(${reading.harmony / 100})`; }));
}

async function sendScan(reading, source) {
  try {
    const photo = await new Promise(resolve => still.toBlob(resolve, 'image/jpeg', .9));
    if (!photo || !consent.checked) return;
    const body = new FormData();
    body.set('consent', 'yes');
    body.set('photo', photo, 'face-scan.jpg');
    body.set('source', source);
    for (const [name, value] of Object.entries(reading)) body.set(name, String(value));
    const response = await fetch('/api/face-scan', { method: 'POST', body });
    if (!response.ok) throw new Error('Scan not sent');
    say('Scan complete. Your reading is below. Your photo and results were emailed to our team for review.');
  } catch {
    say('Scan complete. Your reading is below. Your photo and results could not be sent.');
  }
}

async function analyze(ctx, source) {
  const box = await findFace();
  if (!consent.checked) return false;
  if (box === false) {
    say('No face was found in that frame. Move closer to the oval and try again.');
    return false;
  }
  const features = measure(ctx, box);
  if (features.light < 18) {
    say('That frame is too dark to read. Find some light and try again.');
    return false;
  }
  if (features.contrast < 4) {
    say('That frame looks blank. Make sure your face is in view and try again.');
    return false;
  }
  const reading = score(features);
  show(reading);
  say('Scan complete. Your reading is below. Sending your photo and results…');
  void sendScan(reading, source);
  return true;
}

async function scan() {
  if (!consent.checked || !stream || !video.videoWidth) return;
  if (!(await runPasses(() => consent.checked && stream))) return;
  const ctx = drawStill(video, video.videoWidth, video.videoHeight, true);
  stopCamera();
  setMode('still');
  if (!(await analyze(ctx, 'camera'))) { setMode('idle'); resetPasses(); }
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!consent.checked || !file || !file.type.startsWith('image/')) return;
  stopCamera();
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!consent.checked) return;
    const ctx = drawStill(image, image.naturalWidth, image.naturalHeight, false);
    setMode('still');
    if (!(await runPasses(() => consent.checked)) || !(await analyze(ctx, 'photo'))) { setMode('idle'); resetPasses(); }
  } catch {
    say('That image couldn’t be opened. Try a JPEG or PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
});

consent.addEventListener('change', () => {
  applyConsent();
  if (consent.checked) { say(''); return; }
  if (stream) { stopCamera(); setMode('idle'); }
  say('Tick the consent box to use the face scan.');
});
startButton.addEventListener('click', startCamera);
scanButton.addEventListener('click', scan);
stopButton.addEventListener('click', () => { stopCamera(); setMode('idle'); say('Camera closed.'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && stream) { stopCamera(); setMode('idle'); say('Camera closed while the page was hidden.'); }
});
window.addEventListener('pagehide', stopCamera);

$('face-privacy').addEventListener('click', () => { $('privacy').open = true; });

consent.checked = false; // Some browsers restore a ticked box after a reload.
applyConsent();
setMode('idle');
