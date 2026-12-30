# Working in this repository

- `master` is the template and reference deck. Each other branch is one presentation; never merge a presentation into `master`.
- New presentation: `bash scripts/new-presentation.sh <branch> "<title>"`. The branch name is its address on the website.
- Copy slides from the reference deck on `master` (`git show master:index.html`) before inventing new layouts. If a new layout is reusable, add it to the reference deck on `master`.
- Slides are 1280×720. `class="fill"` takes the remaining height, `class="bottom"` pushes to the bottom edge.
- Restyle a deck through the variables at the top of `css/theme.css`.
- No build step and no CDN links: libraries live in `vendor/`.
- Check changed slides in a browser at 1280×720; content must not run past the slide edge.
