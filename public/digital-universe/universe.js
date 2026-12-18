import { plotId, plotsPerTerritory, worlds } from "./catalog.js";

const byId = (id) => document.getElementById(id);
const endpoint = "/api/digital-universe";
const worldList = byId("universe-worlds");
const territoryList = byId("universe-territories");
const grid = byId("plot-grid");
const claimButton = byId("open-claim");
const dialog = byId("claim-dialog");
const form = byId("claim-form");
const claimStatus = byId("claim-status");
const registryStatus = byId("registry-status");
const retryRegistry = byId("retry-registry");
const confirm = byId("confirm-claim");
const cancel = byId("close-claim");
const territoryName = byId("territory-name");
const ownerName = byId("owner-name");
const formatDate = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const transitions = new WeakMap();
const state = { world: 0, territory: 0, plot: 0, claimed: new Set(), registry: "loading", saving: false, draft: null, certificate: null };

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function paint(orb, world) {
  world.palette.forEach((color, index) => orb.style.setProperty(["--planet-light", "--planet-mid", "--planet-shade"][index], color));
}

function settle(element, duration = 330, delay = 0) {
  transitions.get(element)?.cancel();
  if (!motion.matches) return;
  const animation = element.animate([
    { opacity: .48, transform: "translateY(7px)" },
    { opacity: 1, transform: "translateY(0)" },
  ], { duration, delay, fill: "backwards", easing: "cubic-bezier(.2,.65,.3,1)" });
  transitions.set(element, animation);
}

function revealSurvey() {
  if (!motion.matches) return;
  Array.from(grid.children).forEach((plot, index) => {
    const row = Math.floor(index / 3);
    const column = index % 3;
    settle(plot, 240, (row + column) * 37);
  });
}

motion.addEventListener("change", () => {
  if (motion.matches) return;
  for (const element of [...grid.children, byId("world-orb"), byId("certificate")]) transitions.get(element)?.cancel();
});

function getSelection() {
  const world = worlds[state.world];
  const [territory, description] = world.territories[state.territory];
  return { world, territory, description, plot: plotId(world, state.territory, state.plot) };
}

function markSelected(list, index) {
  Array.from(list.children).forEach((button, buttonIndex) => button.setAttribute("aria-pressed", String(buttonIndex === index)));
}

function renderWorld() {
  const { world } = getSelection();
  markSelected(worldList, state.world);
  byId("world-theme").textContent = `${world.number === 11 ? "Master Number" : "Number"} ${world.number} / ${world.theme}`;
  byId("world-name").textContent = world.name;
  byId("world-description").textContent = world.description;
  paint(byId("world-orb"), world);
  territoryList.replaceChildren(...world.territories.map(([name], index) => {
    const button = make("button", "", name);
    button.type = "button";
    button.addEventListener("click", () => {
      if (state.territory === index) return;
      state.territory = index;
      state.plot = 0;
      renderSelection();
      revealSurvey();
    });
    return button;
  }));
  renderSelection();
}

function renderSelection() {
  const { world, territory, description, plot } = getSelection();
  markSelected(territoryList, state.territory);
  markSelected(grid, state.plot);
  byId("map-title").textContent = `${territory} / Survey ${String(state.territory + 1).padStart(2, "0")}`;
  Array.from(grid.children).forEach((button, index) => {
    const id = plotId(world, state.territory, index);
    const taken = state.claimed.has(id);
    const status = taken ? "Claimed" : state.registry === "ready" ? "Open" : "Availability unconfirmed";
    button.dataset.state = taken ? "claimed" : "open";
    button.setAttribute("aria-label", `Plot ${id}, ${status}`);
    button.title = `${id} · ${status}`;
    button.lastElementChild.textContent = taken ? "×" : "·";
  });
  const taken = state.claimed.has(plot);
  byId("plot-title").textContent = plot;
  byId("plot-territory").textContent = `${world.name} · ${territory}`;
  byId("plot-description").textContent = description;
  byId("plot-number").textContent = world.number;
  byId("plot-status").textContent = taken ? "Claimed" : { ready: "Open for claim", loading: "Checking availability", error: "Unconfirmed" }[state.registry];
  claimButton.disabled = taken || state.registry !== "ready";
}

async function loadRegistry() {
  state.registry = "loading";
  retryRegistry.hidden = true;
  registryStatus.textContent = "Checking live availability…";
  renderSelection();
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error();
    const { claimed } = await response.json();
    state.claimed = new Set(claimed);
    state.registry = "ready";
    registryStatus.textContent = "";
  } catch {
    state.registry = "error";
    registryStatus.textContent = "The plot registry is unavailable. You can still explore the atlas.";
    retryRegistry.hidden = false;
  }
  renderSelection();
}

function showCertificate(claim, selection, name, owner) {
  const date = formatDate.format(new Date(claim.issuedAt));
  const location = `${selection.world.name} · ${selection.territory} · ${claim.plot}`;
  state.certificate = { plot: claim.plot, name, owner, date, location, reference: claim.reference };
  byId("certificate-edition").textContent = "Free preview edition";
  byId("certificate-name").textContent = name;
  byId("certificate-owner").textContent = `Issued to ${owner}`;
  byId("certificate-location").textContent = location;
  byId("certificate-date").textContent = `Issued ${date} (UTC)`;
  byId("certificate-date").hidden = false;
  byId("certificate-reference").textContent = `Ref. ${claim.reference}`;
  byId("certificate-actions").hidden = false;
  byId("registry-save").textContent = "Save this certificate before starting another claim or leaving the page. Your personalized copy is not stored in the registry.";
  byId("certificate-heading").focus();
  settle(byId("certificate"), 450);
}

function escapeXml(text) {
  const safeText = text.replace(/[\u0000-\u001f\ufffe\uffff]/g, "");
  return safeText.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]);
}

function downloadCertificate() {
  const { plot, name, owner, date, location, reference } = state.certificate;
  const nameFit = Array.from(name).length > 22 ? ' textLength="790" lengthAdjust="spacingAndGlyphs"' : "";
  const image = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="760" viewBox="0 0 1100 760" role="img" aria-labelledby="title">
  <title id="title">Digital Ownership Certificate — Free Preview Edition</title>
  <rect width="1100" height="760" fill="#f6ead4"/>
  <g fill="none" stroke="#976734"><rect x="24" y="24" width="1052" height="712"/><rect x="35" y="35" width="1030" height="690"/><circle cx="550" cy="155" r="51"/><circle cx="550" cy="155" r="43" stroke-dasharray="1 4"/><path d="M400 447h300"/></g>
  <path d="M550 116l7 31 29-15-21 24 29 14-32-3 6 31-18-26-18 26 6-31-32 3 29-14-21-24 29 15z" fill="#976734"/>
  <g text-anchor="middle" fill="#30211a">
  <text x="550" y="83" font-family="sans-serif" font-size="17" letter-spacing="4">NUMEROLOGIST.ORG · DIGITAL UNIVERSE</text>
  <text x="550" y="249" font-family="sans-serif" font-size="16" letter-spacing="5" fill="#794920">FREE PREVIEW EDITION</text>
  <text x="550" y="312" font-family="Georgia, serif" font-size="48">Digital Ownership Certificate</text>
  <text x="550" y="394" font-family="Georgia, serif" font-style="italic" font-size="48" fill="#794920"${nameFit}>${escapeXml(name)}</text>
  <text x="550" y="430" font-family="sans-serif" font-size="22">Issued to ${escapeXml(owner)}</text>
  <text x="550" y="496" font-family="sans-serif" font-size="21">${escapeXml(location)}</text>
  <text x="550" y="537" font-family="sans-serif" font-size="19">Issued ${escapeXml(date)} (UTC)</text>
  <text x="550" y="566" font-family="sans-serif" font-size="17">Ref. ${escapeXml(reference)}</text>
  <text x="550" y="666" font-family="sans-serif" font-size="18" fill="#6c5546">Symbolic virtual plot · No legal title or monetary value</text>
  </g></svg>`;
  const url = URL.createObjectURL(new Blob([image], { type: "image/svg+xml;charset=utf-8" }));
  const link = make("a");
  link.href = url;
  link.download = `numerologist-preview-${plot}.svg`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

worlds.forEach((world, index) => {
  const button = make("button", "universe-world");
  const orb = make("span", "universe-orb");
  button.type = "button";
  orb.setAttribute("aria-hidden", "true");
  paint(orb, world);
  button.append(orb, make("span", "universe-world-name", world.name), make("span", "universe-world-number", `No. ${world.number}`));
  button.addEventListener("click", () => {
    if (state.world === index) return;
    state.world = index;
    state.territory = 0;
    state.plot = 0;
    renderWorld();
    settle(byId("world-orb"));
    revealSurvey();
  });
  worldList.append(button);
});

for (let index = 0; index < plotsPerTerritory; index += 1) {
  const button = make("button", "universe-plot");
  const marker = make("span", "universe-plot-symbol");
  button.type = "button";
  marker.setAttribute("aria-hidden", "true");
  button.append(make("span", "", String(index + 1).padStart(2, "0")), marker);
  button.addEventListener("click", () => {
    state.plot = index;
    renderSelection();
  });
  grid.append(button);
}

claimButton.addEventListener("click", () => {
  const { world, territory, plot } = getSelection();
  if (state.draft?.plot !== plot) {
    state.draft = { plot, reference: crypto.randomUUID() };
    form.reset();
  }
  byId("claim-location").textContent = `${world.name} · ${territory} · ${plot}`;
  claimStatus.textContent = "";
  confirm.disabled = false;
  dialog.showModal();
});

cancel.addEventListener("click", () => dialog.close());
dialog.addEventListener("cancel", (event) => {
  if (state.saving) event.preventDefault();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.saving || !state.draft) return;
  const name = territoryName.value.trim();
  const owner = ownerName.value.trim();
  if (!name || !owner) {
    claimStatus.textContent = "Enter a territory name and a name or alias for the certificate.";
    (name ? ownerName : territoryName).focus();
    return;
  }

  const selection = getSelection();
  const draft = state.draft;
  state.saving = true;
  confirm.disabled = true;
  cancel.disabled = true;
  territoryName.readOnly = true;
  ownerName.readOnly = true;
  claimStatus.textContent = "Registering your plot…";
  let taken = false;
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft), signal: AbortSignal.timeout(12000),
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 409) {
        taken = data.taken === true;
        if (taken) state.claimed.add(draft.plot);
        else state.draft = { plot: draft.plot, reference: crypto.randomUUID() };
        renderSelection();
      }
      claimStatus.textContent = data.error || "The plot could not be registered. Please try again.";
      return;
    }
    state.claimed.add(draft.plot);
    state.draft = null;
    dialog.close();
    renderSelection();
    showCertificate(data.claim, selection, name, owner);
  } catch {
    claimStatus.textContent = "The registry did not respond. Retry this claim to check or finish it.";
  } finally {
    state.saving = false;
    confirm.disabled = taken;
    cancel.disabled = false;
    territoryName.readOnly = false;
    ownerName.readOnly = false;
    if (taken) cancel.focus();
  }
});

dialog.addEventListener("close", () => {
  if (!claimButton.disabled || !state.draft) return;
  grid.children[state.plot].focus();
});
retryRegistry.addEventListener("click", loadRegistry);
byId("download-certificate").addEventListener("click", downloadCertificate);
byId("print-certificate").addEventListener("click", () => window.print());
byId("universe-explorer").hidden = false;
renderWorld();
loadRegistry();
