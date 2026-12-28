# Sharing your work

This page is about publishing a GameCube program well: what to check first, what to put in the release, how to get it into the Dolphin Depot app store, and what some projects say about contributions made with AI.

## Before you start

**Check whether it exists.** Look through [Projects](projects.md) and the [Dolphin Depot registry](https://github.com/DolphinDepot/registry/tree/main/registry). If something close is already there, an improvement to it may help more people than a second version. Ask its author first if the change is large.

**Check who may use it.** If you build on someone's code, read its licence. [Code with no licence](https://choosealicense.com/no-permission/) is not free to copy, even when you can read it.

## Test it

Test on a real console before you publish. Dolphin hides several kinds of mistake, which [Testing in Dolphin](../making/emulator.md) describes. When you do use Dolphin, use a current version, because old ones have faults that were fixed long ago.

Then say exactly what you tested:

```text
Tested on: GameCube DOL-101, started from Swiss, SD card in an SD Gecko in Slot B
Also run in: Dolphin 2612
Not tested: PAL consoles, network adapters other than the Broadband Adapter
```

If you have no console, say that too, and ask whether someone can try it. "Not tested on a console" helps people more than silence.

A short test that finds a lot: start it from Swiss, load a file, save a file, exit, start it again, press reset. Then do it once more with no SD card.

## What to put in a release

Dolphin Depot documents a folder layout that other programs understand too:

```text
apps/
  my-app/
    default.dol
    opening.bnr
```

`default.dol` is your program under a fixed name. `opening.bnr` is optional: a small picture with a title and description, [in the format that game discs use](https://www.gc-forever.com/yagcd/chap14.html). Swiss can show it.

Make a zip file that people can unpack straight onto the SD card, and add:

- a README that says what it does, what it needs and what you tested
- your licence, and the notices of the libraries you used
- a version number and a list of changes
- the source, or a link to it. The GPL and some other licences require this

Keep the ELF file from the same build, so that you can read crash reports later. See [Debugging](../making/debugging.md).

## What to leave out

- Game data: discs, pictures, music, sounds or text from commercial games.
- Files from Nintendo's development kit, or anything that came from leaked material.
- Copies of the console's built-in software.
- Other people's work without permission. "I found it online" is not a licence.

If your program needs files from a game, let people supply their own.

## Give credit

Name the libraries, code, pictures and sounds you used, and who made them. Keep the copyright notices that came with them.

## Submit it to Dolphin Depot

Dolphin Depot is an app store that runs on the console. Its list is [a public repository](https://github.com/DolphinDepot/registry), and anyone can propose an entry. [It copies release files to its own servers](https://dolphindepot.org/docs/distribute/), so your licence must allow redistribution.

1. Publish a release at a public, stable address, for example on GitHub.
2. Choose a short name made of lowercase letters, digits and hyphens.
3. In a copy of the registry, add `registry/my-app/manifest.json`. This describes the program and says where to find it. The project has [a generator](https://dolphindepot.org/tools/manifest-json-generator/) for the file.
4. Add pictures if you have them, as PNG files: `banner.png` at 96 by 32 pixels, up to three screenshots at 640 by 480, and `hero.png` at 640 by 160.
5. Run `npm run validate`.
6. Open a pull request and [fill in its checklist](https://github.com/DolphinDepot/registry/blob/main/.github/PULL_REQUEST_TEMPLATE.md). One item asks you to confirm that you installed the program through the store on a real GameCube and that it starts.

After that, the store finds your new releases by itself. [A moderator approves each one](https://github.com/DolphinDepot/registry/pull/110) before it appears, so an update may take a while.

The [submission guide](https://dolphindepot.org/submit/) has the full steps. Follow it where it differs from this page.

## Look after it

Publishing is the start of a small duty. Say where to report faults, and answer when you can. If you stop, write that in the README, so that someone else can carry on.

Fix faults in a library by reporting them to that library, with the smallest program that shows the problem.

## Projects and AI-written work

Projects have different rules about code or text made with AI tools, such as large language models (LLMs). Check before you contribute, not after. This is what three of them said in December 2026:

| Project | Rule |
| --- | --- |
| [Swiss](https://github.com/emukidid/swiss-gc/blob/master/AGENTS.md) | Takes no contributions made with LLMs. It also discourages using them to understand, debug or test its code |
| [libogc2](https://github.com/extremscorner/libogc2/blob/master/CONTRIBUTING.md) | Does not accept contributions generated by LLMs |
| [Dolphin](https://github.com/dolphin-emu/dolphin/blob/master/Contributing.md) | Takes contributions from people, not AI agents. You must disclose significant generated parts. LLMs may not be used for changes to how the console is emulated, or to obtain information about the console |

Rules change, so read the linked file itself. If a project says nothing, ask. In your own project, it helps users and other developers if you say how it was made.

## Sources

- [Dolphin Depot registry README](https://github.com/DolphinDepot/registry/blob/main/README.md), [pull request checklist](https://github.com/DolphinDepot/registry/blob/main/.github/PULL_REQUEST_TEMPLATE.md) and [manifest schema](https://github.com/DolphinDepot/registry/blob/main/manifest.schema.json)
- [Dolphin Depot packaging guide](https://dolphindepot.org/docs/distribute/)
- [Dolphin Depot on approving releases](https://github.com/DolphinDepot/registry/pull/110)
- [Swiss AGENTS.md](https://github.com/emukidid/swiss-gc/blob/master/AGENTS.md), [libogc2 CONTRIBUTING.md](https://github.com/extremscorner/libogc2/blob/master/CONTRIBUTING.md) and [Dolphin Contributing.md](https://github.com/dolphin-emu/dolphin/blob/master/Contributing.md)
