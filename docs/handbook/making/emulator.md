# Testing in Dolphin

Dolphin is an emulator: a program that runs GameCube software on your computer. This page shows how to use it as a developer, and which mistakes it will not show you.

Use Dolphin for every small change, because a test takes seconds. Then test on a real console before you call anything finished.

## Run a program

Give Dolphin your ELF or DOL file. On a Mac:

```sh
/Applications/Dolphin.app/Contents/MacOS/Dolphin --batch --exec="$PWD/hello-cube.elf"
```

`--exec` starts the file, and `--batch` hides the main window and closes Dolphin when the program ends. [The same options work](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/UICommon/CommandLineParse.cpp) with Dolphin on Windows and Linux.

Use the ELF while you work, because Dolphin reads the function names in it. Use the DOL for a last check, because that is the file people will run.

> [!NOTE]
> Use a current version of Dolphin. [libogc2 asks for 2609-441 or newer](https://github.com/extremscorner/libogc2/blob/master/README.md) and says older ones have significant problems.

If Dolphin closes at once with no error, check whether your program simply returned from `main`. That ends emulation.

## Read your program's messages

Real development consoles sent text to a debugging port. Dolphin has that port too, and shows what arrives in its log.

```c
SYS_Report("score is %d\n", score);
```

Turn the log on for one run:

```sh
/Applications/Dolphin.app/Contents/MacOS/Dolphin --batch --exec="$PWD/hello-cube.elf" -C Logger.Logs.OSREPORT=True
```

The message then appears in the terminal, on a line marked `OSREPORT`. In the window, use **View > Show Log** and turn on the log type "OSReport EXI".

End each message with `\n`. Dolphin prints a line only when it is complete. To send ordinary `printf` text there instead of to the screen, call `SYS_STDIO_Report(true)`.

## Make Dolphin stricter

By default Dolphin favours speed. [The option `-C` changes a setting](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/Config/MainSettings.cpp) for one run only, without saving it:

| Setting | What it does |
| --- | --- |
| `-C Dolphin.Core.MMU=True` | A bad pointer stops the program with a crash screen, as on a console |
| `-C Dolphin.Core.AccurateCPUCache=True` | Imitates the processor's cache, so that some missing cache calls show up. Slower |
| `-C Dolphin.Core.DSPHLE=False` | Runs the audio chip's real program instead of a rewritten one. Try it when sound is wrong |

Use the first one every day. Add `-u` and a folder name to keep these tests away from your normal Dolphin settings.

> [!CAUTION]
> In our tests with version 2612, `AccurateCPUCache` made correct programs fail, for example when they saved to a memory card. Adding `-C Dolphin.Core.CPUCore=0` avoided that but is very slow. A later version may behave differently.

## What Dolphin hides

These mistakes work in Dolphin and fail on a console.

**Missing cache calls.** The graphics, audio and storage hardware read main memory directly and cannot see the processor's cache. On a console you must call [`DCFlushRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L123) or [`DCStoreRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L138) after you write data for them. [Dolphin does not imitate the cache by default](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/PowerPC/MMU.cpp), so nothing goes wrong when you forget. [Memory](../hardware/memory.md) explains the cache.

**Bad pointers.** Without the `MMU` setting, reading a bad address gives 0 and the program carries on. Dolphin may show a warning first. Never dismiss that warning in your own program.

**Memory you never set.** Dolphin starts with memory full of zeros. On a console it holds whatever the last program left there. Set your variables, and do not assume that `malloc` returns zeros.

**Alignment.** A console stops when you read a `float` from an address that is not a multiple of four. Dolphin does not.

**Time.** Many transfers finish at once in Dolphin and take real time on a console, so timing faults between threads and interrupts may never appear. Dolphin's speed also says nothing about the console's. See [Performance](performance.md).

## Storage and network

Memory cards work without any setup. By default Dolphin keeps the saves as separate files in a folder.

Official Dolphin [does not imitate SD card adapters](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/EXI/EXI_Device.h) for the GameCube. The SD card settings you find in its menus belong to the Wii. A public fork by the [Dolphin Depot](https://dolphindepot.org) project adds one, on its [`sd-gecko` branch](https://github.com/DolphinDepot/dolphin/tree/sd-gecko), and you would have to build it yourself. Otherwise, put test data inside the program.

For the network, choose the built-in [Broadband Adapter](https://en.wikipedia.org/wiki/GameCube_Broadband_Adapter_and_Modem_Adapter) for serial port 1. It needs no driver. Dolphin does not imitate the W5500 or ENC28J60 adapters, so test those on a console.

## Look at one frame

**Tools > FIFO Player** records the drawing commands of a few frames and lists them one by one. It helps when a shape is missing and your code looks right.

A recording contains the pictures and models it draws. Do not publish one made from a commercial game.

## Test without an emulator

Dolphin is not needed for rules, maths or reading file formats. Keep that code free of console functions, then build and test it on your own computer. The music player [dolphin-hifi](https://github.com/rvansoest/dolphin-hifi) does this with a [separate Makefile](https://github.com/rvansoest/dolphin-hifi/blob/HEAD/host/Makefile) for its tests. [Structuring a game](structure.md) shows where to draw the line.

## Sources

- [Dolphin source](https://github.com/dolphin-emu/dolphin): [command line](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/UICommon/CommandLineParse.cpp), [settings](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/Config/MainSettings.cpp), [memory access](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/PowerPC/MMU.cpp), [port devices](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/EXI/EXI_Device.h)
- [libogc2 README](https://github.com/extremscorner/libogc2/blob/master/README.md): minimum Dolphin version
- [libogc2 system.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/system.h) and [cache.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/cache.h)
