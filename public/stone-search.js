// Filters the stone library. A stone matches when each search word starts a word in its card.
const input = document.getElementById('stone-query');
const status = document.getElementById('stone-status');
const toWords = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const sections = [...document.querySelectorAll('.stone-number')].map(section => ({
  section,
  stones: [...section.querySelectorAll('.stone')].map(stone => ({
    stone,
    // Read block by block so words in neighboring elements stay separate.
    words: [...stone.querySelectorAll('h3, p, dd')].flatMap(node => toWords(node.textContent)),
  })),
}));

function filter() {
  const query = toWords(input.value);
  let matches = 0;
  for (const { section, stones } of sections) {
    let shown = 0;
    for (const { stone, words } of stones) {
      stone.hidden = !query.every(term => words.some(word => word.startsWith(term)));
      if (!stone.hidden) shown++;
    }
    section.hidden = shown === 0;
    section.classList.toggle('is-filtered', query.length > 0);
    matches += shown;
  }
  status.textContent = !query.length ? '' : matches ? `${matches} ${matches === 1 ? 'stone' : 'stones'} found.` : 'No stones match. Try a color, a country, or a zodiac sign.';
}

// A link to a stone or number that the search has hidden clears the search first.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !input.value || !document.getElementById(link.hash.slice(1))?.closest('[hidden]')) return;
  input.value = '';
  filter();
});
input.addEventListener('input', filter);
document.getElementById('stone-search').hidden = false;
if (input.value) filter();
