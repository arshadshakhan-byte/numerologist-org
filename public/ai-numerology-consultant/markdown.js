// Renders the small Markdown subset the consultant writes. Everything goes in as text nodes,
// so a reply can never add markup or scripts to the page.
function inline(parent, text) {
  for (const piece of text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]*\))/)) {
    const link = /^\[([^\]]+)\]\(([^)\s]*)\)$/.exec(piece);
    if (link) {
      // Only pages of this site become links; anything else stays plain text.
      if (/^\/(?![/\\])/.test(link[2])) {
        const anchor = parent.appendChild(document.createElement('a'));
        anchor.href = link[2];
        anchor.textContent = link[1];
      } else parent.append(link[1]);
    } else if (/^\*\*[^*]+\*\*$/.test(piece)) parent.appendChild(document.createElement('strong')).textContent = piece.slice(2, -2);
    else if (/^\*[^*]+\*$/.test(piece)) parent.appendChild(document.createElement('em')).textContent = piece.slice(1, -1);
    else if (piece) parent.append(piece);
  }
}

export function renderMarkdown(target, source) {
  const root = document.createDocumentFragment();
  let block = null;
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    const heading = /^#{1,6}\s+(.*)/.exec(line);
    const item = /^(?:([-*•])|\d+[.)])\s+(.*)/.exec(line);
    if (!line || /^-{3,}$/.test(line)) {
      // A blank line between list items keeps the same list.
      if (block?.tagName === 'P') block = null;
    } else if (heading) {
      inline(root.appendChild(document.createElement('h3')), heading[1].replace(/\*\*/g, ''));
      block = null;
    } else if (item) {
      const tag = item[1] ? 'UL' : 'OL';
      if (block?.tagName !== tag) block = root.appendChild(document.createElement(tag));
      inline(block.appendChild(document.createElement('li')), item[2]);
    } else {
      if (block?.tagName === 'P') block.append(document.createElement('br'));
      else block = root.appendChild(document.createElement('p'));
      inline(block, line);
    }
  }
  target.replaceChildren(root);
}
