/* Geschichte zum Mitentscheiden: Entscheidungen, Zurück, Quizfragen.
   Eine Folie ist ein <section id="…">. Wohin es geht, steht nur in den Links: <nav><a href="#ziel">. */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const folien = $$('.slides > section');
  const folie = (id) => folien.find((f) => f.id === id);
  const farben = { nacht: '#123a3f', lese: '#f0f5d2', keller: '#4a2140', tod: '#d8412f', deckel: '#ffc48a' };

  /* ---------- Folien ergänzen ---------- */
  for (const f of folien) {
    f.dataset.backgroundColor = farben[f.classList[0]];
    f.dataset.transition = f.classList.contains('tod') ? 'zoom-in fade-out' : 'convex';
    const text = $('.text', f);
    if (f.classList.contains('tod')) {
      $('h2', f).insertAdjacentHTML('beforebegin', '<p class="ende">Verloren</p>');
      text.insertAdjacentHTML('beforeend', '<nav><a href="#zurueck">Zurück zur letzten Entscheidung</a></nav>');
    }
    const links = $$('nav a', f);
    links.forEach((a, i) => {
      a.innerHTML = `${links.length > 1 ? `<span class="bst">${'ABCD'[i]}</span>` : ''}<span>${a.innerHTML}</span>`;
    });
  }

  /* ---------- Weg merken, damit „Zurück“ stimmt ---------- */
  let weg = [];
  const merken = () => { try { sessionStorage.setItem('cacciata-weg', JSON.stringify(weg)); } catch {} };
  try { weg = JSON.parse(sessionStorage.getItem('cacciata-weg')) || []; } catch {}

  const jetzt = () => Reveal.getCurrentSlide();
  const zeige = (id) => Reveal.slide(folien.indexOf(folie(id)));
  const geh = (id) => {
    const von = jetzt().id;
    if (!folie(id) || id === von) return;
    weg.push(von);
    merken();
    zeige(id);
  };
  const vorher = (id) => folien.find((f) => $$('nav a', f).some((a) => a.hash === `#${id}`))?.id || 'titel';
  const zurueck = () => { const id = weg.pop() || vorher(jetzt().id); merken(); zeige(id); };

  let gesperrt = false;
  const waehle = (a) => {
    if (!a || gesperrt) return;
    if ('neu' in a.dataset) { weg = []; merken(); quizZurueck(); return zeige('titel'); }
    const id = a.hash.slice(1);
    if (id === 'zurueck') return zurueck();
    gesperrt = true;
    a.classList.add('gewaehlt');
    setTimeout(() => { gesperrt = false; a.classList.remove('gewaehlt'); geh(id); }, ruhig ? 0 : 260);
  };

  // vor reveal.js abfangen, das Links mit # sonst selbst öffnet
  addEventListener('click', (e) => {
    const a = e.target.closest?.('nav a');
    if (a) { e.preventDefault(); e.stopImmediatePropagation(); waehle(a); }
  }, true);

  /* Tastatur und Presenter: nie einfach zur nächsten Folie blättern, das würde die Geschichte verraten */
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Tab|Escape)$/.test(e.key)) return;
    const k = e.key.toLowerCase();
    if (k === 'f' || k === 's') return; // Vollbild und Notizen macht reveal.js
    if ((k === 'enter' || k === ' ') && document.activeElement?.matches('nav a, button')) {
      if (document.activeElement.matches('button')) { e.stopImmediatePropagation(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      return document.activeElement.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    e.stopImmediatePropagation();
    const offen = jetzt().matches('.quiz:not(.geloest)');
    const links = offen ? $$('.antworten button', jetzt()) : $$('nav a', jetzt());
    const nr = 'abcd'.includes(k) ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
    if (nr >= 0 && links[nr]) return offen ? links[nr].click() : waehle(links[nr]);
    if (['arrowright', 'pagedown', ' ', 'enter', 'arrowdown'].includes(k)) {
      e.preventDefault();
      if (links.length === 1) offen ? links[0].click() : waehle(links[0]);
    }
    if (['arrowleft', 'pageup', 'backspace', 'arrowup'].includes(k)) { e.preventDefault(); zurueck(); }
  }, true);

  /* ---------- Bedienleiste ---------- */
  const bild = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const leiste = document.createElement('div');
  leiste.className = 'leiste';
  leiste.innerHTML = `
    <button data-tun="zurueck" aria-label="Eine Seite zurück" title="Zurück">${bild('M15 5l-7 7 7 7')}</button>`;
  $('.slides').after(leiste);
  leiste.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    zurueck();
    b.blur();
  });

  /* ---------- Quiz: erst antworten, dann erscheinen Erklärung und Weiter ---------- */
  for (const f of $$('.quiz')) {
    const knoepfe = $$('.antworten button', f);
    knoepfe.forEach((b, i) => {
      if (knoepfe.length > 1) b.innerHTML = `<span class="bst">${'ABC'[i]}</span><span>${b.innerHTML}</span>`;
      b.addEventListener('click', () => {
        if (f.classList.contains('geloest')) return;
        knoepfe[f.dataset.richtig].classList.add('richtig');
        if (i !== +f.dataset.richtig) b.classList.add('falsch');
        f.classList.add('geloest');
        b.blur();
      });
    });
  }
  const quizZurueck = () => $$('.quiz').forEach((f) => { f.classList.remove('geloest'); $$('button', f).forEach((b) => b.classList.remove('richtig', 'falsch')); });

  /* ---------- Beim Betreten einer Folie ---------- */
  function betreten(f) {
    $('[data-tun=zurueck]').hidden = f.id === 'titel';
    leiste.classList.toggle('rechts-unten', f.classList.contains('tod') );
  }

  Reveal.initialize({
    width: 1280, height: 720, margin: 0, center: false, display: 'flex', hash: true,
    controls: false, progress: false, slideNumber: false, touch: false, overview: false, jumpToSlide: false, help: false,
    scrollActivationWidth: null, transitionSpeed: ruhig ? 'fast' : 'default', backgroundTransition: 'fade', viewDistance: 2,
    plugins: window.RevealNotes ? [RevealNotes] : [],
  }).then(() => {
    betreten(jetzt());
    Reveal.on('slidechanged', ({ currentSlide }) => betreten(currentSlide));
  });
}
