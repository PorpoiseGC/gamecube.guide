<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme/lockup-dark.svg">
  <img src="readme/lockup-light.svg" height="64" alt="gamecube.guide">
</picture>

# gamecube.guide

The source of [gamecube.guide](https://gamecube.guide): guides and tools for running your own software on a Nintendo GameCube.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme/home-dark.webp">
  <img src="readme/home-light.webp" width="100%" alt="The home page: Your GameCube can still learn new things, beside a purple GameCube coming apart">
</picture>

## What is here

- **[The card tool](src/card)** prepares an SD card in the browser. It can put Swiss on a card for a GameCube, or prepare a Wii card that writes a save exploit to a GameCube memory card. It shows what it will write, never deletes, keeps a copy of any file it replaces, and reads every file back to check it. Browsers that cannot write to a card get a ZIP.

- **[The Guide](docs/guide)** takes someone from a console in a cupboard to their first program.
- **[The Handbook](docs/handbook)** explains how a GameCube works and how to write for it.
- **[Cubeaway](https://github.com/PorpoiseGC/cubeaway)**, the GameCube you can take apart in 3D, is shown at `/explore/`. It lives in its own repo. `data/cubeaway.json` names the version we use.
- **[The docs builder](scripts/docs.mjs)** turns folders of Markdown with a `toc.yaml` into the site's pages, with breadcrumbs, a list of what is on the page, and search. `data/sections.json` lists the folders.
- **[Porpoise](https://github.com/PorpoiseGC/framework) and [gcdev](https://github.com/PorpoiseGC/gcdev)**, our tools for making games and programs, have a page each in [`src/projects`](src/projects). Their docs come from their own repos. `data/projects.json` names the version of each.
- **[The worker](src/worker.js)** answers with Markdown when a program asks for it.

## What has been tested

| What | How |
|---|---|
| Every set of answers, the ZIP code, and adding, replacing and keeping files | Automatic tests |
| The whole page in Chrome, writing to Chrome's private storage in place of a card | Automatic test |
| Chrome opening the top folder of a FAT32 card | A disk image on a Mac |
| Swiss starting from a card with these files | The Dolphin emulator |
| Every written page, at two sizes, light and dark | Automatic test in Chrome |
| The C samples in the Handbook | Compiled with libogc2, not all run |
| The Melee save route from a Wii | A real Wii and GameCube, with a small test program as the boot file |

**Not tested yet:** writing to a real SD card from the page, and Windows and Linux.

## Run it

You need Node 22 or newer, and `tar` with xz support.

```bash
npm install
npm run fetch
npm start
```

`fetch` downloads Swiss, gekkoboot and GCMM from their authors' releases, checks each against a known SHA-256, and unpacks what the cards need. None of it is kept in this repo. It also gets Cubeaway. Then open http://localhost:8790.

To work on Cubeaway at the same time, install its packages (`npm install` in its `web` folder) and start with `CUBEAWAY=../cubeaway npm start`.

| Command | What it does |
|---|---|
| `npm test` | The quick tests |
| `npm run build` | Builds the site, and stops if a link goes nowhere or a page is missing from a `toc.yaml` |
| `node test/docs.mjs` | Opens every page in Chrome, wide and narrow, fails on any console message or failed request, and tries the search, the colours, the Markdown copies and Cubeaway |
| `node scripts/pictures.mjs` | Takes the pictures of the model again, after a build. Needs `cwebp` |
| `node test/samples.mjs` | Compiles the C samples. Needs Docker and the libogc2 image |
| `npm run test:browser` | Tries the card tool in Chrome |

Visits are counted with Fathom, and with Cloudflare's own script, which Cloudflare adds. The local server leaves Fathom out. `COUNT=1 npm start` puts it back, and your visits then count.

## Change a page

Pages are in `docs/`. One paragraph is one line. Add a new page to that folder's `toc.yaml`, and say on the page what you tried yourself.

Link to a source where you make the claim. Links that leave the site open in a new tab by themselves.

## Read it as Markdown

Every page of the Guide and the Handbook is also plain Markdown, for programs and for people who prefer it:

```bash
curl -H "Accept: text/markdown" https://gamecube.guide/guide/chip/
```

The same text is at `/guide/chip.md`, and `/llms.txt` lists every page. This works on the live site once this code is there.

## Install guides

`/explore/install/<product>/` opens that product's interactive guide in Cubeaway. The list comes from `guides` in Cubeaway's `data/install.json`, and shop links and discounts from its `data/shop.json`. Both have room for more makers.

Makers link to these addresses, so keep them. Give each maker links with `utm_source`, `utm_medium` and `utm_campaign`, and Fathom shows their visits apart.

## Count what people do

`window.count('Name')` in `src/site/site.js` sends an event to Fathom. Put the product or place in the name, never anything about the person, and use plain words without symbols.

## Change what goes on a card

`src/card/recipes.js` holds the questions, files, steps and test notes. The tool and the written steps on the page both come from it. `data/sources.json` lists the programs, their versions, licences and checksums. When you change a version, say in the recipe what you tested and on what.

## How this was made

The code and text were written by Claude, an AI model, directed by Luke Towers. The facts come from the projects' own source code and documentation, and from trying things. If something is wrong, please open an issue here and not with the projects we use.

## Licence and credits

Our code is under the [MIT licence](LICENSE), and our text under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The programs the site passes on keep their own licences and belong to their authors: see `data/sources.json`. The design started from Winter CMS's Nabu theme. The fonts, Fredoka, Geist and Geist Mono, are under the SIL Open Font License. The small icons are based on Lucide, under the ISC licence.

Not connected with Nintendo.
