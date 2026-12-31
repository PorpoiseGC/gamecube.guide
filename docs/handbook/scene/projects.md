# Projects

This page lists the main GameCube homebrew projects, one line each, so you know what exists before you build something new. The order inside each table is alphabetical and is not a ranking.

The list was checked in December 2026 and is not complete. Being listed is not a promise that a project works with your console. Follow the link and read its own notes first.

## Starting programs

Hardware and software that get a console from power-on to your program.

| Project | What it is |
| --- | --- |
| [cubeboot](https://github.com/OffBroadway/cubeboot) | Plays the console's start-up animation on consoles with a modchip that skips it |
| [cubiboot](https://github.com/silverstee1/cubiboot) | A version of cubeboot with support for more SD adapters |
| [FlippyDrive](https://docs.flippydrive.com/) | A board that works with the disc drive and loads from an SD card |
| [GC Loader](https://github.com/danielkraak/GC-Loader) | A replacement for the disc drive that reads an SD card |
| [gekkoboot](https://github.com/redolution/gekkoboot) | A small program that starts other programs from storage |
| [KunaiGC](https://github.com/KunaiGC/KunaiGC) | An open modchip that replaces the start-up program |
| [PicoBoot](https://github.com/webhdx/PicoBoot) | An open modchip based on the Raspberry Pi Pico |
| [PicoLoader](https://github.com/makeo/PicoLoader) | An open modchip that connects between the disc drive and the main board |
| [Swiss](https://github.com/emukidid/swiss-gc) | Browses storage devices, starts programs and games, and manages files |

## Storage, network and video

| Project | What it is |
| --- | --- |
| [ETH2GC](https://github.com/webhdx/ETH2GC) | Network adapters made from common Ethernet boards |
| [FlipperMCE](https://github.com/FlipperMCE/firmware) | A memory card emulator, which keeps many cards on one SD card |
| [GCVideo](https://github.com/ikorb/gcvideo) | Digital video output from the console |
| [SD2SP1](https://github.com/silverstee1/SD2SP1) | A microSD adapter for Serial Port 1 |
| [SD2SP2](https://github.com/Extrems/SD2SP2) | A microSD adapter for Serial Port 2 |

[Ports and storage](../hardware/ports-and-storage.md) explains where these connect.

## Tools for the console

| Project | What it is |
| --- | --- |
| [240p Test Suite](https://github.com/ArtemioUrbina/240pTestSuite) | Test pictures and sounds for televisions and converters |
| [CleanRip](https://github.com/emukidid/cleanrip) | Makes backup copies of your own discs |
| [Dolphin Depot](https://dolphindepot.org) | An app store that runs on the console |
| [dolphin-hifi](https://github.com/rvansoest/dolphin-hifi) | A music player for home servers, SD cards and internet radio |
| [Game Boy Interface](https://www.gc-forever.com/wiki/index.php?title=Game_Boy_Interface) | Software for the Game Boy Player. It is not open source and must not be sold |
| [GC HTTP Server](https://github.com/emukidid/gchttpserver) | A small web server, and a short example of network code |
| [GCC Test Suite](https://github.com/greenwave-1/GTS) | Tests controllers |
| [GCMM](https://github.com/suloku/gcmm) | Copies saves between memory cards and an SD card |

## Libraries and development tools

| Project | What it is |
| --- | --- |
| [devkitPro](https://devkitpro.org) | The compiler and packages that most GameCube homebrew is built with |
| [Dolphin](https://github.com/dolphin-emu/dolphin) | An emulator for GameCube and Wii |
| [GRRLIB](https://github.com/GRRLIB/GRRLIB) | A library for 2D and simple 3D drawing |
| [libansnd](https://github.com/Oaisus/libansnd) | A sound library by Oaisus, for plain and compressed samples |
| [libogc](https://github.com/devkitPro/libogc) | The hardware library maintained by devkitPro |
| [libogc2](https://github.com/extremscorner/libogc2) | The hardware library maintained by Extrems |
| [Octave](https://github.com/mholtkamp/octave) | A 3D game engine for GameCube and other systems |
| [OpenGX](https://github.com/devkitPro/opengx) | Runs OpenGL drawing code on the GameCube |
| [raylib4Consoles](https://github.com/raylib4Consoles/raylib4Gamecube) | The raylib game library for GameCube |

[Tools and libraries](../making/tools.md) helps you choose.

## Studying released games

A decompilation is source code written so that it builds into the same program as a released game. To build one, you need your own copy of the game.

| Project | What it is |
| --- | --- |
| [Animal Crossing](https://github.com/ACreTeam/ac-decomp) | Decompilation of the game |
| [decomp-toolkit](https://github.com/encounter/decomp-toolkit) | Splits a game's program into parts that can be replaced one by one |
| [Mario Party 4](https://github.com/mariopartyrd/marioparty4) | Decompilation of the game |
| [Pikmin 2](https://github.com/projectPiki/pikmin2) | Decompilation of the game |
| [Super Smash Bros. Melee](https://github.com/doldecomp/melee) | Decompilation of the game |

[Structuring a game](../making/structure.md) says what a homebrew author can learn from them, and why not to copy from them.

## Other guides and references

This site is one path through a large subject. These go further in their own directions.

| Where | What it is good for |
| --- | --- |
| [Awesome GameCube Development](https://github.com/command-tab/awesome-gamecube-development) | A list of links for developers, with many more decompilations than the table above |
| [ConsoleMods](https://consolemods.org/wiki/GameCube:GameCube_Mods_Wiki) | A wiki about changing and repairing consoles, with GameCube pages on chips, drive replacements and ways to start homebrew |
| [GameCube Architecture](https://www.copetti.org/writings/consoles/gamecube/) | A readable, illustrated tour of how the hardware works |
| [GC-Forever wiki](https://www.gc-forever.com/wiki/) | The scene's own reference: hardware, chips old and new, Swiss, and how-to pages |
| [Yet Another GameCube Documentation](https://www.gc-forever.com/yagcd/) | The hardware in detail, down to single registers. It says itself that parts may be wrong |

## Where people meet

- The [GC-Forever](https://www.gc-forever.com/) forums and wiki hold much of what is known about the hardware.
- Most projects take bug reports on GitHub. Search for your problem before you open a new one.
- Many projects link a chat server from their README.

To read code, start with the [libogc2 examples](https://github.com/extremscorner/gamecube-examples) or [devkitPro's examples](https://github.com/devkitPro/gamecube-examples). Each shows one thing at a time.

For games and emulators, browse the [Dolphin Depot registry](https://github.com/DolphinDepot/registry/tree/main/registry). Each entry gives the author, the licence where it is known, and where the program comes from.

## Sources

- The README of each project linked above
- [The Dolphin Depot registry](https://github.com/DolphinDepot/registry)
- [Projects using libogc2](https://github.com/extremscorner/libogc2/blob/master/README.md), a longer list in its README
