# When something goes wrong

Find what you see in the list below and try the fixes in order. Change one thing at a time, so you know what helped.

## The GameCube starts as normal

The starter did not run.

- **With a chip:** check that the cable is straight and fully in. A PicoLoader's own light helps: steady is good, blinking means no program is on it, and off means it has no firmware.
- **With a game save:** in Melee, Name Entry opens as usual when the special save is not on the card in Slot A.

## "No DOL found"

[gekkoboot](https://github.com/redolution/gekkoboot) is running but cannot find Swiss.

- The file must be called `ipl.dol` and sit at the top of the card, not in a folder.
- On Windows, check that it is not really called `ipl.dol.dol`. Turn on file name extensions to see.
- Take the card out and put it back in firmly.
- With [SD2SP1](https://github.com/silverstee1/SD2SP1), gekkoboot r9.4 will not find the card. Put Swiss on the chip or memory card instead.

## The game freezes at Name Entry

- The save does not match the disc. Read the code on the disc again.
- There is no `boot.dol` on the memory card. Restore the boot file with [GCMM](https://github.com/suloku/gcmm).

## Swiss does not see the SD card

- Try the card in a computer. If it does not open there, format it.
- Turn the console off, take the adapter out, and put it back in.
- Try another SD card. Some do not work with simple adapters.
- Update Swiss, especially with newer adapters.

## The Wii shows no Contentbomb pictures

- [Wii Menus before 4.0](https://wiibrew.org/wiki/System_Menu_4.0) need an SD card of 2 GB or less.
- The `private` folder must be at the top of the card.
- Turn the page once with the arrow at the side. The pictures can start on the next page.

## BootMii asks to format the card

Say no. It wants a layout of its own. Copy your files off the card first if you do decide to let it.

## A program does not start

- Check that it is for the GameCube. A Wii program will not run.
- Copy it to the card again. A card pulled out too early can leave half a file.
- Read the program's own page. It may need a certain adapter.

## Ask for help

Say which console you have, how you start homebrew, which adapter you use, which version of Swiss, and exactly what you see. A photo of the screen helps a lot.

- Our [card tool or this guide](https://github.com/PorpoiseGC/gamecube.guide/issues)
- [Swiss](https://github.com/emukidid/swiss-gc/issues): search first, because most questions have been answered before
- [PicoLoader](https://github.com/makeo/PicoLoader) and [PicoBoot](https://github.com/webhdx/PicoBoot)
