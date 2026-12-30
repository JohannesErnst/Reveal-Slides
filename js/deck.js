/* Shared deck behaviour: starts reveal.js, draws charts, counts numbers up.
   Change reveal options for one deck by setting window.deckConfig before this script. */
(() => {
  const css = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const printing = /print-pdf|view=print/.test(location.search);
  const number = (s) => parseFloat(s.replace(/[^\d.-]/g, ''));

  Reveal.initialize({
    width: 1280,
    height: 720,
    margin: 0,
    center: false,
    display: 'flex',
    hash: true,
    slideNumber: 'c/t',
    transition: 'slide',
    transitionSpeed: 'fast',
    backgroundTransition: 'fade',
    pdfSeparateFragments: false,
    pdfMaxPagesPerSlide: 1,
    katex: { local: 'vendor/katex' },
    plugins: [RevealMarkdown, RevealHighlight, RevealMath.KaTeX, RevealNotes, RevealSearch, RevealZoom],
    ...window.deckConfig,
  }).then(() => {
    const show = (slide, animate) => slide && slide.querySelectorAll('.chart').forEach((el) => draw(el, animate));
    const all = () => document.querySelectorAll('.chart').forEach((el) => el.chart || draw(el, false));

    if (Reveal.isScrollView?.()) all();
    Reveal.on('pdf-ready', all);
    show(Reveal.getCurrentSlide(), !reduced);
    count(Reveal.getCurrentSlide());

    Reveal.on('slidechanged', ({ currentSlide }) => {
      if (Reveal.isScrollView?.()) return all();
      show(currentSlide, !reduced);
      count(currentSlide);
    });
    Reveal.on('overviewshown', all);
  });

  /* <div class="chart fill" data-chart="bar"><table>…</table></div>
     data-chart      bar | barh | line | doughnut
     data-stacked    stack the series
     data-highlight  row number (from 1) to keep dark while the rest go grey
     data-unit       text after each value, e.g. " %"
     The first row holds the series names, the first column the labels. */
  function draw(el, animate) {
    if (typeof Chart === 'undefined') return;
    el.chart?.destroy();
    el.querySelector('canvas')?.remove();
    const canvas = el.appendChild(document.createElement('canvas'));
    canvas.setAttribute('aria-hidden', 'true');

    const rows = [...el.querySelector('table').rows].map((r) => [...r.cells].map((c) => c.textContent.trim()));
    const [head, ...body] = rows;
    const { chart: type, highlight, unit = '' } = el.dataset;
    const stacked = 'stacked' in el.dataset;
    const ink = css(el, '--ink');
    const muted = css(el, '--muted');
    const paper = css(el, '--paper');
    const rest = css(el, '--series-rest');
    const series = [1, 2, 3].map((n) => css(el, `--series-${n}`));
    const single = head.length === 2;
    const round = type === 'doughnut';
    const line = type === 'line';
    const flat = type === 'barh';

    const datasets = head.slice(1).map((label, i) => {
      const colour = series[i] || rest;
      const perBar = highlight
        ? body.map((_, r) => (r === highlight - 1 ? ink : rest))
        : round ? body.map((_, r) => series[r] || rest) : colour;
      return {
        label,
        data: body.map((r) => number(r[i + 1])),
        backgroundColor: line ? colour : perBar,
        borderColor: line ? colour : paper,
        borderWidth: line ? 4 : round || stacked ? 2 : 0,
        borderRadius: line || round || stacked ? 0 : 4,
        pointRadius: line ? 0 : undefined,
        pointHoverRadius: 7,
        maxBarThickness: 64,
        tension: 0,
      };
    });

    const font = { family: css(el, '--font'), size: 18 };
    const value = (v) => `${v.toLocaleString()}${unit}`;
    const valueAxis = {
      stacked, beginAtZero: true, border: { display: false },
      grid: { color: css(el, '--line'), lineWidth: 1, drawTicks: false },
      ticks: { color: muted, font, padding: 10, maxTicksLimit: 6, callback: value },
    };
    const labelAxis = { stacked, grid: { display: false }, border: { color: ink }, ticks: { color: ink, font, autoSkip: false } };

    // values at the end of the bars, or series names at the end of the lines
    const labels = {
      id: 'labels',
      afterDatasetsDraw({ ctx, data }) {
        const c = el.chart || this.host;
        ctx.save();
        ctx.fillStyle = ink;
        ctx.font = `600 18px ${font.family}`;
        ctx.textBaseline = 'middle';
        if (line) data.datasets.forEach((d, i) => {
          const p = c.getDatasetMeta(i).data.at(-1);
          ctx.fillText(d.label, p.x + 12, p.y);
        });
        else if (single && !round) c.getDatasetMeta(0).data.forEach((p, i) => {
          const text = value(data.datasets[0].data[i]);
          if (flat) return ctx.fillText(text, p.x + 10, p.y);
          ctx.textAlign = 'center';
          ctx.fillText(text, p.x, p.y - 16);
        });
        ctx.restore();
      },
      beforeInit(c) { this.host = c; },
    };

    el.chart = new Chart(canvas, {
      type: flat ? 'bar' : type,
      data: { labels: body.map((r) => r[0]), datasets },
      plugins: [labels],
      options: {
        indexAxis: flat ? 'y' : 'x',
        maintainAspectRatio: false,
        devicePixelRatio: Math.max(2, devicePixelRatio),
        animation: animate ? { duration: 700 } : false,
        interaction: { mode: round ? 'nearest' : 'index', intersect: round },
        layout: { padding: { right: line ? 130 : flat ? 80 : 0, top: single && !flat && !round ? 30 : 0 } },
        cutout: round ? '62%' : undefined,
        scales: round ? {} : single && !line
          ? { [flat ? 'x' : 'y']: { display: false, beginAtZero: true }, [flat ? 'y' : 'x']: labelAxis }
          : { [flat ? 'x' : 'y']: valueAxis, [flat ? 'y' : 'x']: labelAxis },
        plugins: {
          legend: {
            display: round || (!single && !line), position: round ? 'right' : 'top', align: round ? 'center' : 'start',
            labels: { color: ink, font: { ...font, size: 20 }, boxWidth: 18, boxHeight: 18, padding: 20 },
          },
          tooltip: {
            backgroundColor: ink, titleColor: paper, bodyColor: paper, cornerRadius: 0, padding: 12,
            titleFont: font, bodyFont: font, boxPadding: 6,
            callbacks: { label: (t) => ` ${round ? t.label : t.dataset.label}: ${value(t.raw)}` },
          },
        },
      },
    });
  }

  /* <span data-count="1240">1,240</span> counts up when its slide appears. */
  function count(slide) {
    if (reduced || printing || !slide) return;
    slide.querySelectorAll('[data-count]').forEach((el) => {
      const end = +el.dataset.count;
      const start = performance.now();
      cancelAnimationFrame(el.frame);
      const step = (now) => {
        const t = Math.min((now - start) / 1200, 1);
        el.textContent = Math.round(end * (1 - (1 - t) ** 4)).toLocaleString('en');
        if (t < 1) el.frame = requestAnimationFrame(step);
      };
      el.frame = requestAnimationFrame(step);
    });
  }
})();
