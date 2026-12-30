/* Reference deck only: press C (or the "HTML" button) to see and copy a slide's source.
   Load before deck.js, because it reads the slides before reveal.js changes them. */
(() => {
  const source = new Map();
  document.querySelectorAll('.slides section').forEach((s) => {
    if (s.querySelector('section')) return;
    const lines = s.outerHTML.replace(/\t/g, '  ').split('\n');
    const indent = Math.min(...lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    source.set(s, lines.map((l, i) => (i && Number.isFinite(indent) ? l.slice(indent) : l)).join('\n'));
  });

  const box = document.createElement('dialog');
  box.className = 'source-viewer';
  box.innerHTML = '<header><strong>HTML of this slide</strong><button type="button" data-copy>Copy</button><button type="button" data-close>Close</button></header><pre tabindex="0"></pre>';
  const button = Object.assign(document.createElement('button'), { className: 'source-button', type: 'button', textContent: 'HTML', title: 'Show this slide’s HTML (C)' });
  document.body.append(box, button);
  const pre = box.querySelector('pre');
  const copy = box.querySelector('[data-copy]');

  const toggle = () => {
    if (box.open) return box.close();
    pre.textContent = source.get(Reveal.getCurrentSlide()) || '';
    copy.textContent = 'Copy';
    box.showModal();
    pre.scrollTop = 0;
  };
  button.addEventListener('click', toggle);
  box.querySelector('[data-close]').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => e.target === box && box.close());
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'c' && !e.ctrlKey && !e.metaKey) box.close(); });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      copy.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(pre);
      copy.textContent = 'Selected: press Ctrl/Cmd+C';
    }
  });

  window.deckConfig = { ...window.deckConfig, keyboard: { 67: toggle } };
})();
