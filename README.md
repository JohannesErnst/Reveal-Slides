# Reveal-Slides

Presentations and templates created with [reveal.js](https://revealjs.com). There is nothing to install or build: open `index.html` in a browser.

- **`main`** holds the template and a reference deck with every layout, table, chart and animation.
- **Every other branch** is one presentation.

All presentations are available as website via GitHub, listed here: https://johannesernst.github.io/Reveal-Slides/presentations/

## Website

GitHub Pages publishes all branches together after each push:

| Address | Shows |
| --- | --- |
| `/` | Reference deck (`main`) |
| `/<branch>/` | The presentation on that branch |
| `/presentations/` | List of all presentations |

A slash in a branch name becomes a dash. Deleting a branch removes its presentation. Branches starting with `claude/`, `dependabot/` or `renovate/` are not published.

One-time set-up: **Settings → Pages → Build and deployment → Source: GitHub Actions**. On a free GitHub plan the repository has to be public for this. The published site is public either way.

## Start a presentation

```sh
bash scripts/new-presentation.sh my-talk "Title of the talk"
# edit index.html
git push -u origin my-talk
```

Then open the reference deck, press <kbd>C</kbd> on a slide you like, and paste its HTML into your `index.html`.

To take over later template changes, run this on the presentation branch. It keeps your own slides:

```sh
git merge --no-commit main
git checkout HEAD -- index.html
git commit -m "Update template"
```

## Where things are

| File | Purpose |
| --- | --- |
| `index.html` | The slides |
| `starter.html` | Short deck that new presentations begin with |
| `css/theme.css` | Colours, type and layout classes; change the variables at the top to restyle a deck |
| `js/deck.js` | Starts reveal.js, draws charts from tables, counts numbers up |
| `assets/` | Pictures and videos |
| `vendor/` | reveal.js, Chart.js, KaTeX and fonts, stored here so decks work offline |
| `scripts/` | New presentation, website build, sample pictures |

Speaker view (<kbd>S</kbd>) works most reliably from a web server: `python3 -m http.server`, then <http://localhost:8000>.
