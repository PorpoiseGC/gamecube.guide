# gamecube.guide

The source of [gamecube.guide](https://gamecube.guide): guides and tools for running your own software on a Nintendo GameCube.

**Early, and not announced.** The live site does not use this code yet.

## What is here

- **[The card tool](src/card)** prepares an SD card in the browser. It can put Swiss on a card for a GameCube, or prepare a Wii card that writes a save exploit to a GameCube memory card. It shows what it will write, never deletes, keeps a copy of any file it replaces, and reads every file back to check it. Browsers that cannot write to a card get a ZIP.

## What has been tested

| What | How |
|---|---|
| Every set of answers, the ZIP code, and adding, replacing and keeping files | Automatic tests |
| The whole page in Chrome, writing to Chrome's private storage in place of a card | Automatic test |
| Chrome opening the top folder of a FAT32 card | A disk image on a Mac |
| Swiss starting from a card with these files | The Dolphin emulator |
| The Melee save route from a Wii | A real Wii and GameCube, with a small test program as the boot file |

**Not tested yet:** writing to a real SD card from the page, Windows and Linux, and Swiss from this card on a real GameCube.

## Run it

You need Node 22 or newer, and `tar` with xz support.

```bash
npm install
npm run fetch
npm start
```

`fetch` downloads Swiss, gekkoboot and GCMM from their authors' releases, checks each against a known SHA-256, and unpacks what the cards need. None of it is kept in this repo. Then open http://localhost:8790.

`npm test` runs the quick tests. `npm run test:browser` tries the page in Chrome.

## Change what goes on a card

`src/card/recipes.js` holds the questions, files, steps and test notes. The tool and the written steps on the page both come from it. `data/sources.json` lists the programs, their versions, licences and checksums. When you change a version, say in the recipe what you tested and on what.

## How this was made

The code and text were written by Claude, an AI model, directed by Luke Towers. The facts come from the projects' own source code and documentation, and from trying things. If something is wrong, please open an issue here and not with the projects we use.

## Licence and credits

Our code is under the [MIT licence](LICENSE), and our text under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The programs the site passes on keep their own licences and belong to their authors: see `data/sources.json`. The heading font, Fredoka, is under the SIL Open Font License.

Not connected with Nintendo.
