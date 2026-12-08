# Rucha Tekale — Portfolio

Static site. No build step: `index.html`, its images, the Gloock font and two scripts, all in this folder.

- `runtime.js` renders the page template and keeps the interactive parts live (typing hello, process stages, clocks, hovers).
- `morphdom.min.js` is [morphdom](https://github.com/patrick-steele-idem/morphdom) (MIT, see `morphdom.LICENSE`).

Deploy: import this repo in Vercel (Framework preset: **Other**, no build command, output directory `.`).
