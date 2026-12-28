// Filters the guide library as the reader types.
const input = document.getElementById('library-query');
const status = document.getElementById('library-status');
const clusters = [...document.querySelectorAll('.library-cluster')];

function filter() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;
  for (const cluster of clusters) {
    let shown = 0;
    for (const item of cluster.querySelectorAll('li')) {
      const text = `${item.textContent} ${item.dataset.also ?? ''}`.toLowerCase();
      item.hidden = !words.every(word => text.includes(word));
      if (!item.hidden) shown++;
    }
    cluster.hidden = shown === 0;
    matches += shown;
  }
  status.textContent = !words.length ? '' : matches ? `${matches} ${matches === 1 ? 'guide' : 'guides'} found.` : 'No guides match. Try a number, or a word such as “love” or “name”.';
}

input.addEventListener('input', filter);
document.getElementById('library-search').hidden = false;
if (input.value) filter();
