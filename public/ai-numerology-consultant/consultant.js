import { analyseName, buildProfile, dateProblem, dayForecast, longDate, nameProblem } from './engine.js';
import { createDial } from './dial.js';
import { renderMarkdown } from './markdown.js';
import { createNora } from './nora.js';
import { localToday, requestReply } from './reply.js';

const $ = id => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const button = (className, text, onClick) => {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
};

// Saved in this browser only. Each conversation keeps the profile it was about.
const KEY = 'numerologist-consultant-v1';
const maxChats = 40;
let state = { profile: null, chats: [], active: null };
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(saved?.chats)) state = saved;
} catch { /* Private browsing or damaged data: start fresh. */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* The chat still works, unsaved. */ }
}

const activeChat = () => state.chats.find(chat => chat.id === state.active);
let reply = null; // { controller, chat } while an answer is being written
let askedChips = new Set();

const drawIntro = createDial($('intro-dial'));
drawIntro({});

function showProblem(input, problem) {
  const error = $(`${input.id}-error`);
  error.textContent = problem ?? '';
  error.hidden = !problem;
  input.setAttribute('aria-invalid', String(Boolean(problem)));
  return problem ? input : null;
}

for (const input of document.querySelectorAll('.field input')) input.addEventListener('input', () => showProblem(input, null));

/* Introduction and profile form */
function introDial() {
  const name = $('name').value;
  if (!name.trim() || nameProblem(name)) return drawIntro({});
  const { counts, destiny } = analyseName(name);
  drawIntro({ counts, number: destiny.number, label: 'Destiny' });
}
$('name').addEventListener('input', introDial);
$('birth').max = $('other-birth').max = localToday();

$('intake').addEventListener('submit', event => {
  event.preventDefault();
  const [name, birth, used] = ['name', 'birth', 'used'].map($);
  const wrong = [
    showProblem(name, nameProblem(name.value)),
    showProblem(birth, dateProblem(birth.value, localToday())),
    showProblem(used, used.value.trim() ? nameProblem(used.value) : null),
  ].find(Boolean);
  if (wrong) return wrong.focus();
  state.profile = { name: name.value.trim(), birthDate: birth.value, usedName: used.value.trim() };
  startChat();
  openDesk();
});
$('intake-cancel').addEventListener('click', openDesk);

function openIntro() {
  const profile = state.profile;
  $('name').value = profile?.name ?? '';
  $('birth').value = profile?.birthDate ?? '';
  $('used').value = profile?.usedName ?? '';
  for (const id of ['name', 'birth', 'used']) showProblem($(id), null);
  $('intake-cancel').hidden = !activeChat();
  introDial();
  $('desk').hidden = $('tabs').hidden = true;
  $('intro').hidden = false;
  document.body.classList.remove('at-desk');
  scrollTo(0, 0);
}

function openDesk() {
  $('intro').hidden = true;
  $('desk').hidden = $('tabs').hidden = false;
  document.body.classList.add('at-desk');
  setView('chat');
  renderAll();
  if (matchMedia('(hover: hover)').matches) $('question').focus();
}

function setView(view) {
  $('desk').dataset.view = view;
  for (const tab of $('tabs').children) {
    if (tab.dataset.view === view) tab.setAttribute('aria-current', 'true');
    else tab.removeAttribute('aria-current');
  }
}
$('tabs').addEventListener('click', event => {
  const tab = event.target.closest('button');
  if (tab) setView(tab.dataset.view);
});

/* Conversations */
function startChat() {
  stopReply();
  // An unused conversation is replaced rather than piling up in the history.
  state.chats = state.chats.filter(chat => chat.messages.length);
  const chat = { id: crypto.randomUUID?.() ?? String(Date.now()), title: 'New conversation', at: Date.now(), profile: state.profile, messages: [] };
  state.chats.unshift(chat);
  state.chats.length = Math.min(state.chats.length, maxChats);
  state.active = chat.id;
  askedChips = new Set();
  save();
}

function openChat(id) {
  if (id !== state.active) stopReply();
  state.active = id;
  state.profile = activeChat().profile;
  askedChips = new Set();
  save();
  setView('chat');
  renderAll();
}

function deleteChat(id) {
  if (reply?.chat.id === id) stopReply();
  state.chats = state.chats.filter(chat => chat.id !== id);
  if (state.active === id) {
    if (state.chats.length) {
      state.active = state.chats[0].id;
      state.profile = state.chats[0].profile;
    } else startChat();
  }
  save();
  renderAll();
  $('new-chat').focus();
}

$('new-chat').addEventListener('click', () => { startChat(); setView('chat'); renderAll(); $('question').focus(); });
$('clear-all').addEventListener('click', () => $('confirm').showModal());
$('confirm-no').addEventListener('click', () => $('confirm').close());
$('confirm-yes').addEventListener('click', () => {
  stopReply();
  state = { profile: null, chats: [], active: null };
  try { localStorage.removeItem(KEY); } catch { /* Nothing was stored. */ }
  $('confirm').close();
  openIntro();
  $('name').focus();
});

function renderHistory() {
  $('chat-list').replaceChildren(...state.chats.map(chat => {
    const item = el('li');
    const open = button('open', '', () => openChat(chat.id));
    open.append(el('strong', '', chat.title), el('span', '', `${new Date(chat.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · ${chat.profile.name}`));
    if (chat.id === state.active) open.setAttribute('aria-current', 'true');
    const remove = button('remove', '×', () => deleteChat(chat.id));
    remove.setAttribute('aria-label', `Delete conversation: ${chat.title}`);
    item.append(open, remove);
    return item;
  }));
}

/* Profile panel */
function tile(label, part, note) {
  if (!part) return null;
  const node = button('tile', '', () => ask(`What does my ${label} ${part.shown ?? part.number} say about me?`, `My ${label} ${part.shown ?? part.number}`));
  node.append(el('b', '', part.shown ?? part.number), el('strong', '', label), el('span', '', note ?? part.working));
  node.setAttribute('aria-label', `${label} ${part.shown ?? part.number}. Ask about it.`);
  return node;
}
const withDebt = part => part && { ...part, shown: part.debt ? `${part.debt}/${part.number}` : part.number };

function renderProfile() {
  const person = activeChat().profile;
  const chart = buildProfile(person);
  const now = dayForecast(person.birthDate, localToday());
  const section = (title, ...children) => {
    const node = el('section');
    node.append(el('h3', '', title), ...children.filter(Boolean));
    return node;
  };
  const group = (...tiles) => {
    const node = el('div', 'tiles');
    node.append(...tiles.filter(Boolean));
    return node;
  };
  const facts = rows => {
    const list = el('dl');
    for (const [term, value] of rows) list.append(el('dt', '', term), el('dd', '', value));
    return list;
  };

  const head = el('div', 'profile-head');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 400 400');
  svg.setAttribute('class', 'dial');
  svg.setAttribute('aria-hidden', 'true');
  createDial(svg)({ counts: chart.counts, number: chart.lifePath.number, label: 'Life Path' });
  head.append(svg, el('h2', '', chart.name), el('p', '', longDate(person.birthDate)), button('quiet', 'Change details', openIntro));

  const chaldean = chart.chaldean;
  $('profile').replaceChildren(
    head,
    section('Core numbers', group(
      tile('Life Path', withDebt(chart.lifePath)),
      tile('Destiny', withDebt(chart.destiny)),
      tile('Soul Urge', withDebt(chart.soulUrge)),
      tile('Personality', withDebt(chart.personality)),
      tile('Birthday', { number: chart.birthday.number }, chart.birthday.number > 9 ? `root ${chart.birthday.root}` : 'its own root'),
      tile('Maturity', chart.maturity),
    )),
    section('Today', group(
      tile('Personal Year', { number: now.personalYear, working: now.working.year }),
      tile('Personal Month', { number: now.personalMonth, working: now.working.month }),
      tile('Personal Day', { number: now.personalDay, working: now.working.day }),
    )),
    section('Chaldean', el('p', 'note', `Read from the name in use: ${chaldean.name}`), facts([
      ['Name root', chaldean.root], ['Compound', chaldean.compound ?? 'None'], ['Working', chaldean.working], ['Birth root', chaldean.birthRoot],
    ])),
    section('Also in your name', facts([
      ['Balance', chart.balance.number], ['Hidden Passion', chart.hiddenPassion.join(', ')], ['Karmic lessons', chart.karmicLessons.join(', ') || 'None'],
    ])),
    section('Life periods', facts(chart.pinnacles.map(({ ages, number, challenge }) => [`Ages ${ages}`.replace('Ages birth', 'Birth'), `Pinnacle ${number}, challenge ${challenge}`]))),
  );
}

/* Suggested questions */
function suggestions() {
  const chart = buildProfile(activeChat().profile);
  const year = Number(localToday().slice(0, 4));
  const list = [
    ['Full reading', 'Give me a full personal reading of my chart.'],
    ['Today’s insight', 'What is my numerology insight for today?'],
    [`${year + 1} forecast`, `Give me my numerology forecast for ${year + 1}, month by month.`],
    ['Compatibility', null],
    ['Analyse my name', 'Analyse my name in both the Pythagorean and Chaldean systems. Where do they agree?'],
  ];
  if (chart.debts[0]) list.push([`My karmic debt ${chart.debts[0].number}`, `What is my karmic debt ${chart.debts[0].number} asking me to learn?`]);
  if (chart.karmicLessons[0]) list.push(['What my name leaves out', 'What do my karmic lessons suggest I practise?']);
  list.push(['Career themes', 'Which working styles do my numbers point to?'], ['Where my numbers pull apart', 'Which of my numbers are in tension, and how could I balance them?']);
  return list.filter(([label]) => !askedChips.has(label));
}

function renderChips() {
  $('chips').replaceChildren(...suggestions().map(([label, question]) => button('chip', label, () => {
    if (question) {
      if (ask(question, label)) { askedChips.add(label); renderChips(); }
    } else if (!reply) $('compare').showModal();
  })));
}

$('compare-cancel').addEventListener('click', () => $('compare').close());
$('compare-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('other-name');
  const birth = $('other-birth');
  const wrong = [
    showProblem(name, name.value.trim() ? nameProblem(name.value) : null),
    showProblem(birth, dateProblem(birth.value, localToday())),
  ].find(Boolean);
  if (wrong) return wrong.focus();
  const who = name.value.trim() ? `${name.value.trim()}, born ${longDate(birth.value)}` : `someone born ${longDate(birth.value)}`;
  $('compare').close();
  event.target.reset();
  ask(`How compatible am I with ${who}?`, `Compatibility with ${who}`);
});

/* Messages */
const log = $('log');
// Long replies are read from their start, so the view rests on the newest question.
const toLatest = () => { log.scrollTop = ([...log.querySelectorAll('.question')].at(-1)?.offsetTop ?? 0) - 20; };

function cardNode({ title, rows }) {
  const node = el('details', 'card');
  const summary = el('summary');
  summary.append(el('span', '', 'Calculated'), el('strong', '', title));
  const table = el('table');
  for (const [label, value, working] of rows) {
    const row = table.insertRow();
    const head = el('th', '', label);
    head.scope = 'row';
    row.append(head, el('td', 'value', value), el('td', '', working));
  }
  node.append(summary, table);
  node.open = rows.length <= 6;
  return node;
}

function answerNode(message) {
  const node = el('article', 'answer');
  const cards = el('div', 'cards');
  cards.append(...(message.cards ?? []).map(cardNode));
  const body = el('div', 'body');
  renderMarkdown(body, message.content);
  node.append(cards, body);
  return { node, cards, body };
}

function copyButton(message) {
  const copy = button('quiet copy', 'Copy', async () => {
    try {
      await navigator.clipboard.writeText(message.content.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|^#+\s/gm, ''));
      copy.textContent = 'Copied';
    } catch { copy.textContent = 'Copy failed'; }
    setTimeout(() => { copy.textContent = 'Copy'; }, 1600);
  });
  return copy;
}

function problemNode(text) {
  const node = el('div', 'problem');
  node.append(el('p', '', text), button('quiet', 'Try again', () => { node.remove(); answer(); }));
  return node;
}

function renderLog() {
  const chat = activeChat();
  if (!chat.messages.length) {
    const welcome = el('div', 'welcome');
    const first = (chat.profile.usedName || chat.profile.name).split(/\s+/)[0];
    const nora = createNora('nora-round');
    setTimeout(() => nora.mood('wave', 3400), 500);
    welcome.append(nora.node, el('h2', '', `Hi ${first}! I’m Nora, your personal Numerology Consultant.`), el('p', '', 'Your chart is ready. Choose a starting point below, tap any number in your profile, or ask in your own words.'));
    log.replaceChildren(welcome);
    return;
  }
  log.replaceChildren(...chat.messages.map(message => {
    if (message.role === 'user') return el('p', 'question', message.content);
    const { node } = answerNode(message);
    node.append(copyButton(message));
    return node;
  }));
  // The page was closed or the reply stopped before an answer arrived.
  if (chat.messages.at(-1).role === 'user' && !reply) log.append(problemNode('This question has no reply yet.'));
  toLatest();
}

function renderAll() {
  renderHistory();
  renderProfile();
  renderChips();
  renderLog();
}

function setBusy(busy) {
  document.body.classList.toggle('thinking', busy);
  $('send').hidden = busy;
  $('stop').hidden = !busy;
  $('status').textContent = busy ? 'Nora is replying.' : '';
}

function stopReply() {
  reply?.controller.abort();
}
$('stop').addEventListener('click', () => { stopReply(); $('question').focus(); });

/** Adds a question to the open conversation. Returns false while a reply is still being written. */
function ask(text, title = text.trim()) {
  const question = text.trim();
  if (!question || reply) return false;
  const chat = activeChat();
  // A question that never got its answer is replaced, so roles keep alternating.
  if (chat.messages.at(-1)?.role === 'user') chat.messages.pop();
  if (!chat.messages.length) chat.title = title.slice(0, 80);
  chat.at = Date.now();
  chat.messages.push({ role: 'user', content: question });
  save();
  setView('chat');
  renderHistory();
  answer();
  return true;
}

async function answer() {
  if (reply) return;
  const chat = activeChat();
  const current = { controller: new AbortController(), chat };
  reply = current;
  renderLog();
  setBusy(true);
  const message = { role: 'assistant', content: '', cards: [] };
  const { node, cards, body } = answerNode(message);
  const waiting = el('p', 'waiting', 'Nora is reading your numbers');
  node.append(waiting);
  log.append(node);
  toLatest();

  let frame = 0;
  const paint = () => {
    frame = 0;
    renderMarkdown(body, message.content);
  };
  const problem = await requestReply({
    profile: chat.profile,
    messages: chat.messages,
    signal: current.controller.signal,
    onText(text) {
      message.content += text;
      waiting.remove();
      frame ||= requestAnimationFrame(paint);
    },
    onCard(card) {
      message.cards.push(card);
      cards.append(cardNode(card));
    },
  });

  cancelAnimationFrame(frame);
  reply = null;
  setBusy(false);
  const stopped = current.controller.signal.aborted;
  // A stopped reply keeps what was written; a failed one is asked again in full.
  if (message.content.trim() && (!problem || stopped)) chat.messages.push(message);
  save();
  if (activeChat()?.id !== chat.id || $('desk').hidden) return;
  const position = log.scrollTop;
  renderLog();
  if (problem) log.lastElementChild.replaceWith(problemNode(problem));
  log.scrollTop = position;
  $('status').textContent = problem ?? (stopped ? 'Reply stopped.' : 'The reply is ready.');
}

const question = $('question');
const fit = () => { question.style.height = 'auto'; question.style.height = `${question.scrollHeight}px`; };
question.addEventListener('input', fit);
question.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $('composer').requestSubmit();
  }
});
$('composer').addEventListener('submit', event => {
  event.preventDefault();
  if (ask(question.value)) { question.value = ''; fit(); }
});

if (activeChat()) openDesk();
