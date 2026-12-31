# Tools and libraries

This page lists what you need to turn C or C++ source into a program that a GameCube can run, what each part does, and how to choose between the two main hardware libraries.

You write and build on an ordinary computer, for a different kind of processor. This is called [cross-compiling](https://en.wikipedia.org/wiki/Cross_compiler). The GameCube's processor is a PowerPC chip, so a compiler made for your own computer's programs will not do.

## The short version

If you have [Docker](https://docs.docker.com/get-started/get-docker/), one container image holds everything:

```sh
docker pull ghcr.io/extremscorner/libogc2:latest
docker run --rm -v "$PWD:/work" -w /work ghcr.io/extremscorner/libogc2:latest make
```

The second command runs `make` on the project in the current folder. [Your first program](first-program.md) gives you a project to try it on.

You also need the [Dolphin emulator](emulator.md) for quick tests, and in time a real console.

## What is in the box

| Part | What it does |
| --- | --- |
| [devkitPPC](https://github.com/devkitPro/pacman-packages) | The compiler, linker and debugger. Its programs have names that start with `powerpc-eabi-` |
| [newlib](https://sourceware.org/newlib/) | The standard C library: `printf`, `malloc`, `fopen` |
| [libogc](https://github.com/devkitPro/libogc) or [libogc2](https://github.com/extremscorner/libogc2) | The hardware library: video, controllers, threads, files, network, graphics |
| [gamecube-tools](https://github.com/extremscorner/gamecube-tools) | `elf2dol` makes the final program file, and `gxtexconv` converts pictures to the graphics chip's formats |
| [wiiload](https://wiibrew.org/wiki/Wiiload) | Sends a program to a console over the network |
| portlibs | Common libraries already built for the console, such as [zlib](https://zlib.net/), libpng and FreeType |

devkitPro makes devkitPPC, libogc and the package system that delivers them. If you would rather not use Docker, you can install the packages directly by following [devkitPro's instructions](https://devkitpro.org/wiki/Getting_Started). libogc2 has [its own package source](https://github.com/extremscorner/pacman-packages) that you add to devkitPro's.

## libogc and libogc2

Both libraries do the same job and began as the same code. Since 2019 they have developed separately, and they are no longer interchangeable.

| | libogc | libogc2 |
| --- | --- | --- |
| Maintained by | devkitPro | Extrems |
| Releases | Numbered versions | A new package for each change |
| Docker image | [`devkitpro/devkitppc`](https://hub.docker.com/r/devkitpro/devkitppc) | `ghcr.io/extremscorner/libogc2`, which also contains libogc |
| SD cards in [SD2SP2](https://github.com/Extrems/SD2SP2) and [SD Gecko](https://www.gc-forever.com/wiki/index.php?title=SDGecko) adapters | Yes | Yes |
| [exFAT cards](https://github.com/extremscorner/libdvm) | Not in the packaged file library | Yes, with the libdvm package |
| Network adapters | Nintendo's [Broadband Adapter](https://en.wikipedia.org/wiki/GameCube_Broadband_Adapter_and_Modem_Adapter) | The same, plus W5500, W6x00 and ENC28J60 boards |
| Network functions | `net_*` and standard BSD sockets | `net_*` |
| [Reads settings passed by Swiss](https://github.com/emukidid/swiss-gc/blob/master/README.md) | No | Yes |

Choose libogc if you want numbered releases, devkitPro's support or standard sockets. Choose libogc2 if you want the newer storage and network adapters, or close cooperation with Swiss, the program many people use to start homebrew. The examples in this Handbook use libogc2.

> [!WARNING]
> Never link a library built for one with the other. Packages named `libogc2-*` are for libogc2, `gamecube-*` are for libogc, and `ppc-*` work with both.

To move a Makefile from libogc to libogc2, change one line, then run `make clean` before you build again:

```diff
-include $(DEVKITPPC)/gamecube_rules
+include $(DEVKITPRO)/libogc2/gamecube_rules
```

Some function signatures differ too, so expect a few compiler errors in a larger program. [Coming from libogc](/libogc2/coming-from-libogc/) lists what to change, and what the compiler does not find.

## Look up a function

- [libogc API reference](/libogc/api/)
- [libogc2 API reference](/libogc2/api/), which marks what is new or changed since libogc

## ELF and DOL files

A build gives you two files.

- An **ELF** file is what the linker makes. It holds the program and, with `-g`, the names of functions and the line numbers of your source.
- A **DOL** file is the GameCube's own program format. It has a small header and the raw program, with no names. This is the file you put on an SD card.

Keep the ELF of every build you give to someone. When the program crashes on their console, the screen shows only addresses, and the ELF turns those into lines of your code. See [Debugging](debugging.md).

## Other libraries

| You want | Look at |
| --- | --- |
| Full control of the graphics chip | GX, which is part of both libogc and libogc2 |
| 2D pictures and text with little code | [GRRLIB](https://github.com/GRRLIB/GRRLIB) |
| To port a program that uses SDL | [SDL2](https://www.libsdl.org/), packaged for both |
| To port older OpenGL code | [OpenGX](https://github.com/devkitPro/opengx) |
| A small game library | [raylib for GameCube](https://github.com/raylib4Consoles/raylib4Gamecube) |
| Files on an SD card | `fat.h`, linked with `-lfat` |
| Simple sound effects | [ASND](https://github.com/extremscorner/libogc2/blob/master/include/asndlib.h) or [AESND](https://github.com/extremscorner/libogc2/blob/master/include/aesndlib.h), part of both libogc and libogc2 |
| Many voices, with plain or compressed samples | [libansnd](https://github.com/Oaisus/libansnd) |

The sound libraries each load their own program into the audio chip, so use only one of them at a time.

There is no ready-made package for HTTPS in either image. A common way round this is a small program on another computer in your home, which the console talks to over plain HTTP.

## Check the licences

What you link becomes part of your program, so its licence matters when you publish.

- libogc, libogc2, SDL2, raylib, GRRLIB, OpenGX and libansnd have permissive licences. Include their notices.
- [libmad](https://www.underbit.com/products/mad/), often used for MP3, is [under the GPL](https://www.gnu.org/licenses/old-licenses/gpl-2.0.html). A program that contains it must be offered with its source under compatible terms.
- SDL 1.2 and [mpg123](https://www.mpg123.de/) are [under the LGPL](https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html), which also asks that people can relink your program with a changed copy of the library.

This is a plain reading, not legal advice.

## Sources

- [libogc2 README](https://github.com/extremscorner/libogc2/blob/master/README.md): images, packages and moving from libogc
- [libogc](https://github.com/devkitPro/libogc) and its header [gc/network.h](https://github.com/devkitPro/libogc/blob/master/gc/network.h)
- [Swiss README](https://github.com/emukidid/swiss-gc/blob/master/README.md): devices that need libogc2
- [libdvm for libogc2](https://github.com/extremscorner/libdvm)
- [devkitPPC make rules](https://github.com/devkitPro/devkitppc-rules)
- [gamecube-tools, elf2dol](https://github.com/extremscorner/gamecube-tools/blob/master/elftool/elf2dol.c)
- [devkitPro package recipes](https://github.com/devkitPro/pacman-packages)
