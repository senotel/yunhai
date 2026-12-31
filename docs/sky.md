# The look: one sky

The whole app stands in one sky. By day it is blue, warm white below, with a breath of pink; by night the same clouds in the moonlight, a few stars and a waxing crescent, lit on the right.

- **The sky** is `css/sky.css` and two pictures (`img/sky-day.webp`, `img/sky-night.webp`, under 70 kB together). No WebGL behind the pages. `--night` is 0 or 1. A change of theme is one short nightfall or sunrise; with reduced motion it is a plain change.
- **The moon** never lies under text or an icon. Its place depends on the page (`html[data-at]`) and the width, and it leaves as the page scrolls.
- **Colors** come only from `css/base.css`, always as `light-dark(day, night)`. Navy ink, never black. White cloud cards by day, night-blue glass by night. Pink is light: the edge under the main button, the chosen tab. Red and green mean wrong and right, nothing else.
- **Filled with ink?** Text on it is `--on`. On the main button it is `--on-act`. Never `--card` or `--paper` as a text color: they are partly clear at night.
- **What keeps one color** in both themes (photographs, the scenes of Base Camp, chips on pictures) sets its own text color and its own navy shade.
- **Drawn on a canvas or by script**: take the color from `js/ink.js` and draw again when the theme changes (`follow`, `followInk`).
- **One main button** to a screen: `.btn.main`. Me and Progress have exactly one; what it does comes from the learner's own state (`nextUp` in `js/next.js`, `nextCard` in `js/week.js`).
- **Every width** is set in `css/wide.css`. From 1024 px, and on a phone turned on its side, the tabs stand at the left. `--rail` is their room, `--mid` the middle of the page, `--tb` the height of the bar at the bottom (0 when it stands at the side), `--tw` how much letters and measures grow. Pin things to `--mid`, not to 50%.
- **Check it**: `node tools/theme.cjs URL [pages|steps] [WxH]` turns every page and one step of every kind from day to night and measures each line of text against what is really behind it. Below 4.5:1 (3:1 when large) it fails.
