// Loads a podcast's Spotify or Apple Podcasts player only when the visitor asks for it.
document.addEventListener('click', event => {
  const button = event.target.closest('.podcast-play');
  if (!button) return;
  const player = document.getElementById(button.getAttribute('aria-controls'));
  const label = button.lastChild;
  if (button.getAttribute('aria-expanded') === 'true') {
    player.replaceChildren();
    player.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.firstElementChild.textContent = '▶';
    label.textContent = ' Listen here';
    return;
  }
  const frame = document.createElement('iframe');
  frame.src = button.dataset.embed;
  frame.title = `${button.dataset.title} – ${button.dataset.source} player`;
  frame.loading = 'lazy';
  frame.allow = 'autoplay *; clipboard-write; encrypted-media *; fullscreen; picture-in-picture';
  frame.setAttribute('sandbox', 'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation');
  if (button.dataset.source !== 'Spotify') frame.className = 'apple';
  player.replaceChildren(frame);
  player.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  button.firstElementChild.textContent = '■';
  label.textContent = ' Close player';
});
