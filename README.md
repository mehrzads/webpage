# Mehrzad Samadi

[mehrzad.ai](https://mehrzad.ai) is a static site served by GitHub Pages. Preview it locally with `python3 -m http.server --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000). There is no build step for the site.

- See [Updating the videos](UPDATE_VIDEOS.md) for the episode workflow.
- The sun and moon in the header switch themes. The coffee mug opens the full mountain scene. The browser remembers the selection. The animated layer respects reduced motion and stops when the scene leaves the viewport.
- The sound control starts a generative score using Web Audio. Opening an episode stops the music.
- The Geist and Vazirmatn font subsets and licenses are in `assets/fonts`.

## Workshop

The two workshop illustrations use the homepage portrait as a reference. Each object has a corresponding link or button in `index.html`. The arcade cabinet opens the competitive coding story and the medical monitor opens the story about fast diagnosis. Their shelf is a separate illustration layered into a cutout in the main scene. Positions in `site.css` are percentages of the illustration. Check both themes when changing the artwork.

`workshop.js` replays the head and apple positions from [episode 50’s game and hook recordings](https://github.com/mehrzads/slides/tree/main/50_reinforcement_learning/clips). The board on the whiteboard uses the move probabilities from the same slide deck. No model runs in the browser.

## Regenerating the landscape

The day and night prints and stipple masks in `assets` are checked in. If you change `_art/landscape.cjs`, run these commands from the repository root with Node.js and npm installed.

```sh
art_deps=$(mktemp -d)
npm install --prefix "$art_deps" pngjs@7
NODE_PATH="$art_deps/node_modules" node _art/landscape.cjs
```

The art and overlay share a 620 × 360 coordinate system. If you move the sun or lake, check the button position in `site.css` and the canvas coordinates in `site.js`.
