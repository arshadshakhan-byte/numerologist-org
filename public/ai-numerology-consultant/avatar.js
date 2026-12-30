// The consultant's avatar on the homepage: it appears once the reader scrolls and opens a small chat.
// Without JavaScript the launcher stays hidden and is an ordinary link to the full page.
import { renderMarkdown } from './markdown.js';
import { createNora } from './nora.js';
import { requestReply } from './reply.js';

const launch = document.getElementById('oracle-launch');
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Nine points circle the portrait, one for each number.
const orbit = `<svg class="oracle-orbit" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle cx="60" cy="60" r="56"/>${
  Array.from({ length: 9 }, (_, index) => {
    const angle = index * 40 * Math.PI / 180;
    return `<circle class="oracle-star" cx="${(60 + 56 * Math.sin(angle)).toFixed(1)}" cy="${(60 - 56 * Math.cos(angle)).toFixed(1)}" r="${index ? 1.9 : 3.4}"/>`;
  }).join('')}</svg>`;

// Private browsing can refuse storage; the chat then lasts until the page closes.
const read = (store, key) => { try { return JSON.parse(window[store].getItem(key)); } catch { return null; } };
const write = (key, value, store = 'sessionStorage') => { try { window[store].setItem(key, JSON.stringify(value)); } catch { /* Not saved. */ } };
const threadKey = 'numerologist-oracle-thread';
const quietKey = 'numerologist-oracle-quiet';
const dismissedKey = 'numerologist-oracle-dismissed';
const saved = read('sessionStorage', threadKey);
const thread = Array.isArray(saved) ? saved : [];
// A profile made on the full page is used here too. It is read again for every question.
const profile = () => read('localStorage', 'numerologist-consultant-v1')?.profile ?? null;

let panel = null;
let log;
let form;
let input;
let send;
let status;
let reply = null;

// The portraits load only once the avatar is needed.
let nora = null;
let host = null;
function arrive() {
  if (nora) return;
  nora = createNora('nora-round');
  launch.replaceChildren(nora.node);
  launch.insertAdjacentHTML('beforeend', orbit);
  // Wait for the frames, so the first wave is seen.
  Promise.all([...nora.node.querySelectorAll('img')].map(image => image.decode().catch(() => {}))).then(() => nora.mood('wave', 3600));
}
launch.addEventListener('pointerenter', () => nora?.mood('smile', 2400));
launch.setAttribute('role', 'button');
launch.setAttribute('aria-label', 'Chat with Nora, the AI numerology consultant');
launch.setAttribute('aria-expanded', 'false');

const bubble = el('div', 'oracle-bubble');
bubble.hidden = true;
const invite = el('button', 'oracle-invite', 'Hi! I’m Nora, your personal Numerology Consultant.');
const hush = el('button', 'oracle-hush', '×');
invite.type = hush.type = 'button';
hush.setAttribute('aria-label', 'Dismiss this message');
bubble.append(invite, hush);
launch.before(bubble);

const dismiss = el('button', 'oracle-dismiss');
dismiss.type = 'button';
dismiss.title = 'Hide chat';
dismiss.setAttribute('aria-label', 'Hide the chat with Nora');
dismiss.innerHTML = '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="13"/><path d="m9.5 9.5 9 9m0-9-9 9"/></svg>';
dismiss.hidden = true;
launch.after(dismiss);
// Hidden for good in this browser. The footer still links to the full page.
dismiss.addEventListener('click', () => {
  write(dismissedKey, true, 'localStorage');
  removeEventListener('scroll', follow);
  reply?.abort();
  launch.hidden = bubble.hidden = dismiss.hidden = true;
});

function quiet() {
  bubble.hidden = true;
  write(quietKey, true);
}
const isOpen = () => Boolean(panel && !panel.hidden);
function follow() {
  const past = scrollY > Math.min(innerHeight * .7, 600);
  if (past && launch.hidden) {
    launch.hidden = dismiss.hidden = false;
    arrive();
    bubble.hidden = Boolean(read('sessionStorage', quietKey));
  } else if (!past && !launch.hidden && !isOpen() && !launch.contains(document.activeElement) && document.activeElement !== dismiss) {
    launch.hidden = bubble.hidden = dismiss.hidden = true;
  }
}
if (!read('localStorage', dismissedKey)) {
  addEventListener('scroll', follow, { passive: true });
  follow();
}

function build() {
  panel = el('section', 'oracle-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Nora, AI numerology consultant');
  const head = el('div', 'oracle-top');
  host = createNora('nora-round oracle-face');
  const title = el('div');
  title.append(el('strong', '', 'Nora'), el('span', '', 'Your AI numerology consultant'));
  const close = el('button', 'oracle-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close chat');
  close.addEventListener('click', shut);
  head.append(host.node, title, close);

  log = el('div', 'oracle-log');
  log.tabIndex = 0;
  log.setAttribute('role', 'region');
  log.setAttribute('aria-label', 'Conversation');
  status = el('p', 'visually-hidden');
  status.setAttribute('role', 'status');

  form = el('form', 'oracle-form');
  input = el('textarea');
  input.rows = 1;
  input.maxLength = 1000;
  input.placeholder = 'Ask about your numbers';
  input.setAttribute('aria-label', 'Your question');
  send = el('button', '', 'Send');
  form.append(input, send);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (reply) return reply.abort();
    if (ask(input.value)) { input.value = ''; fit(); }
  });
  input.addEventListener('input', fit);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!reply) form.requestSubmit();
    }
  });

  const foot = el('p', 'oracle-foot', 'Messages go to OpenAI to write replies. For reflection, not advice. ');
  const full = el('a', '', 'Open your full chart');
  full.href = launch.href;
  foot.append(full);
  panel.append(head, log, status, form, foot);
  // The contact form is on this page, so step aside to show it.
  log.addEventListener('click', event => { if (event.target.closest('a[href^="/#"]')) shut(); });
  panel.addEventListener('keydown', event => { if (event.key === 'Escape') shut(); });
  launch.before(panel);
}

const fit = () => { input.style.height = 'auto'; input.style.height = `${input.scrollHeight}px`; };

function open() {
  if (!panel) build();
  quiet();
  panel.hidden = false;
  launch.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('oracle-open');
  if (!reply) render();
  host.mood('wink', 1500);
  input.focus({ preventScroll: true });
}
function shut() {
  panel.hidden = true;
  launch.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('oracle-open');
  launch.focus({ preventScroll: true });
}
invite.addEventListener('click', open);
hush.addEventListener('click', quiet);
launch.addEventListener('click', event => {
  // Opening the full page in a new tab still works.
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (isOpen()) shut(); else open();
});
launch.addEventListener('keydown', event => {
  if (event.key === ' ') { event.preventDefault(); launch.click(); }
});

function answerNode(message) {
  const node = el('div', 'oracle-answer');
  renderMarkdown(node, message.content);
  return node;
}

function render() {
  const known = profile();
  const nodes = [answerNode({ content: known ? `Hi ${(known.usedName || known.name).split(/\s+/)[0]}! It’s Nora, your personal Numerology Consultant. I have your chart open. What would you like to look at?` : 'Hi! I’m Nora, your personal Numerology Consultant. Ask me anything, or tell me your date of birth and I’ll work out your Life Path.' })];
  if (!thread.length) {
    const large = createNora('nora-wide oracle-portrait');
    nodes.unshift(large.node);
    setTimeout(() => large.mood('wave', 3000), 500);
    const starters = el('div', 'oracle-starters');
    for (const question of known
      ? ['What is my insight for today?', 'What stands out in my chart?']
      : ['Find my Life Path number', 'What does the number 7 mean?', 'Pythagorean or Chaldean?']) {
      const starter = el('button', '', question);
      starter.type = 'button';
      starter.addEventListener('click', () => { ask(question); input.focus({ preventScroll: true }); });
      starters.append(starter);
    }
    nodes.push(starters);
  }
  for (const message of thread) nodes.push(message.role === 'user' ? el('p', 'oracle-question', message.content) : answerNode(message));
  if (thread.at(-1)?.role === 'user' && !reply) nodes.push(problemNode('This question has no reply yet.'));
  log.replaceChildren(...nodes);
  toLatest();
}
const toLatest = () => { log.scrollTop = ([...log.querySelectorAll('.oracle-question')].at(-1)?.offsetTop ?? 0) - 12; };

function problemNode(text) {
  const node = el('div', 'oracle-problem', text);
  const retry = el('button', '', 'Try again');
  retry.type = 'button';
  retry.addEventListener('click', () => { answer(); input.focus({ preventScroll: true }); });
  node.append(retry);
  return node;
}

function ask(text) {
  const question = text.trim();
  if (!question || reply) return false;
  if (thread.at(-1)?.role === 'user') thread.pop();
  thread.push({ role: 'user', content: question });
  answer();
  return true;
}

async function answer() {
  if (reply) return;
  const controller = reply = new AbortController();
  write(threadKey, thread);
  render();
  const message = { role: 'assistant', content: '' };
  const node = el('div', 'oracle-answer');
  node.append(el('p', 'oracle-waiting', 'Nora is reading the numbers…'));
  log.append(node);
  toLatest();
  document.documentElement.classList.add('oracle-thinking');
  send.textContent = 'Stop';
  status.textContent = 'Nora is replying.';

  let frame = 0;
  const problem = await requestReply({
    profile: profile(), messages: thread, brief: true, signal: controller.signal,
    onText(text) {
      message.content += text;
      frame ||= requestAnimationFrame(() => { frame = 0; renderMarkdown(node, message.content); });
    },
    onCard() { /* The small window shows the reply only; the full page shows the working. */ },
  });
  cancelAnimationFrame(frame);
  reply = null;
  document.documentElement.classList.remove('oracle-thinking');
  send.textContent = 'Send';
  if (message.content.trim() && !problem) {
    thread.push(message);
    host.mood('smile', 2600);
  }
  write(threadKey, thread);
  const position = log.scrollTop;
  render();
  if (problem) log.lastElementChild.replaceWith(problemNode(problem));
  log.scrollTop = position;
  status.textContent = problem ?? (controller.signal.aborted ? 'Reply stopped.' : 'The reply is ready.');
}
