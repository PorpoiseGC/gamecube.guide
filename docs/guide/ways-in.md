# Choose a way in

A GameCube needs help to start anything that is not a Nintendo disc. This page compares the ways to do it, so you can pick one before you spend money.

## The quick answer

| You want | Choose |
|---|---|
| To try it without opening the console, and you own a Wii and the right game | [A game save](game-save.md) |
| To turn it on and have it work every time | [A chip](chip.md) |
| A chip with no soldering | A ready-made [PicoLoader](https://github.com/makeo/PicoLoader) ([where to buy one](chip.md#where-to-buy-one)), or a [PicoBoot](https://github.com/webhdx/PicoBoot) with a flexible cable |
| To replace a broken disc drive | A drive replacement |

If you are not sure, start with a game save. It costs little and leaves the console as it was. You can add a chip later and use the same SD card.

## Game save

Some games have a mistake in how they read a save. A specially made save uses it to start a program of your choice.

- **Good:** nothing to open, nothing to solder, nothing left behind.
- **Less good:** you need the exact game disc, and something that can write the save to a memory card, usually a Wii. You repeat a few button presses each time you turn the console on.

The time this takes depends on the game. People have [timed them](https://github.com/GameCubeHomebrew/GameSave-Exploits): about 20 seconds for Melee, and under 10 for the fastest.

## Chip

A small board inside the console that starts your program when you press the power button. The disc drive still works.

| | PicoLoader | PicoBoot |
|---|---|---|
| Made by | makeo | webhdx |
| Built on | [Raspberry Pi Pico](https://www.raspberrypi.com/products/raspberry-pi-pico/) | Raspberry Pi Pico |
| Where it connects | Between the disc drive and the main board | To the main board |
| Soldering | None with the ready-made module. Otherwise the Pico is soldered to its own flexible board | Wires, or a flexible cable, to the main board |
| Design | Open | Open |

Both do the job well. They are different designs, and **files for one do not work on the other**. [KunaiGC](https://github.com/KunaiGC/KunaiGC) is a third option: its own board with its own storage, soldered in.

## Drive replacement

[GC Loader](https://github.com/danielkraak/GC-Loader) and CUBEODE take the place of the disc drive and read an SD card instead. [FlippyDrive](https://docs.flippydrive.com/) sits beside the drive, so discs still work. They read files faster than an SD adapter can. They also cost more, and they have their own instructions.

## Other ways

There are more, such as cheat discs and older chips. GC-Forever keeps [a longer list](https://www.gc-forever.com/wiki/index.php?title=Booting_Homebrew), which also names the games that have a working save. [ConsoleMods](https://consolemods.org/wiki/GameCube:Booting_Homebrew) covers them too.

## Can it break my console?

A game save cannot damage the console. It can replace a save you already have for that game, so back up the memory card first.

Fitting a chip means opening the console, unplugging parts with fine cables, and sometimes soldering. People do it at home all the time, but you can damage a cable or a connector. Follow the maker's own instructions, take your time, and unplug the console first.
