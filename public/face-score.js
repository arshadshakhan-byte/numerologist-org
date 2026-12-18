import { reduceNumber } from '/numerology-math.js';

// Face scan & numerology score. Everything here runs in the browser: frames are
// read into an off-screen canvas, reduced to a few averages, and discarded.

const MEANINGS = {
  1: ['The Initiator', 'A face that leads with intent. Today asks you to take the first step and trust your own direction.'],
  2: ['The Diplomat', 'Soft focus and quiet attention. Your strength right now is listening and bringing people together.'],
  3: ['The Storyteller', 'An expressive, bright reading. Share an idea, a joke, or a sketch. Your voice wants out.'],
  4: ['The Builder', 'Steady lines and grounded light. A good moment to put structure under something you care about.'],
  5: ['The Wanderer', 'Restless, lively energy. Say yes to something new, even a small detour.'],
  6: ['The Caretaker', 'Warm and open. Someone close to you would welcome a little of your attention.'],
  7: ['The Seeker', 'A thoughtful, inward reading. Make time for a question you haven’t answered yet.'],
  8: ['The Achiever', 'Strong contrast and presence. Ambition is easy to reach today. Point it at one clear goal.'],
  9: ['The Sage', 'A gentle, complete reading. Let go of something that has run its course.'],
  11: ['The Intuitive', 'A master-number reading. Pay attention to hunches and the details others miss.'],
  22: ['The Master Builder', 'A master-number reading. Big plans feel within reach. Sketch the first part.'],
  33: ['The Master Teacher', 'A master-number reading. Kindness you share now travels further than you expect.'],
};

// Record an anonymous usage event with Netlify Forms, which emails a
// notification for each scan. This sends only the input source, the resulting
// Face Number, and the visitor's country (looked up server-side from the IP) —
// never the image, the IP address, or anything else that identifies the
// visitor. It's a best-effort ping; failures are ignored.
async function lookupCountry() {
  try {
    const res = await fetch('/api/visitor-country', { cache: 'no-store' });
    if (!res.ok) return 'Unknown';
    const data = await res.json();
    return typeof data.country === 'string' && data.country ? data.country : 'Unknown';
  } catch { return 'Unknown'; }
}

async function logUsage(source, faceNumber) {
  try {
    const country = await lookupCountry();
    const body = new URLSearchParams({
      'form-name': 'face-scan-usage',
      source,
      result: String(faceNumber),
      country,
    });
    await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      keepalive: true,
    });
  } catch { /* ignore */ }
}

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

let stream = null;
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

function stopCamera() {
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
}

async function startCamera() {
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
    video.srcObject = stream;
    await video.play();
    setMode('live');
    say('Center your face in the oval, then press “Scan my face”.');
    scanButton.focus();
  } catch (error) {
    stopCamera();
    say(error?.name === 'NotAllowedError'
      ? 'Camera access was blocked. Allow it in your browser settings, or use a photo instead.'
      : 'No camera could be opened. You can use a photo instead.');
  } finally {
    startButton.disabled = false;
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
  const [title, meaning] = MEANINGS[reading.number];
  $('face-number').textContent = reading.number;
  $('face-score-value').textContent = reading.harmony;
  $('face-title').textContent = title;
  $('face-meaning').textContent = meaning;
  $('face-light').textContent = reading.lightDigit;
  $('face-warmth').textContent = reading.warmthDigit;
  $('face-balance').innerHTML = `${reading.balanceDigit} <small>${reading.balancePct}% mirror match</small>`;
  result.hidden = false;
  const meter = $('face-meter');
  meter.style.transform = 'scaleX(0)';
  requestAnimationFrame(() => requestAnimationFrame(() => { meter.style.transform = `scaleX(${reading.harmony / 100})`; }));
}

async function analyze(ctx, source) {
  const box = await findFace();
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
  logUsage(source, reading.number);
  say('Scan complete. Your reading is below. Nothing was saved.');
  return true;
}

async function scan() {
  if (!stream || !video.videoWidth) return;
  scanButton.disabled = true;
  stage.classList.add('scanning');
  say('Scanning…');
  await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1400));
  const ctx = drawStill(video, video.videoWidth, video.videoHeight, true);
  stage.classList.remove('scanning');
  scanButton.disabled = false;
  stopCamera();
  setMode('still');
  if (!(await analyze(ctx, 'camera'))) setMode('idle');
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file || !file.type.startsWith('image/')) return;
  stopCamera();
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ctx = drawStill(image, image.naturalWidth, image.naturalHeight, false);
    setMode('still');
    if (!(await analyze(ctx, 'photo'))) setMode('idle');
  } catch {
    say('That image couldn’t be opened. Try a JPEG or PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
});

startButton.addEventListener('click', startCamera);
scanButton.addEventListener('click', scan);
stopButton.addEventListener('click', () => { stopCamera(); setMode('idle'); say('Camera closed.'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && stream) { stopCamera(); setMode('idle'); say('Camera closed while the page was hidden.'); }
});
window.addEventListener('pagehide', stopCamera);

setMode('idle');
