# Ports and storage

This page explains what you can plug into a GameCube and how a program uses it: controllers, SD cards, the serial ports, the built-in clock and settings, and the disc drive. It also says how fast storage really is.

## Three connections

| Name | Stands for | What uses it |
|---|---|---|
| SI | Serial Interface | The four controller ports |
| EXI | External Interface | Memory card slots, serial ports, boot ROM, clock and settings |
| DI | DVD Interface | The disc drive |

You will seldom use these names in code, but they appear in library functions, error messages and forum posts.

## Controllers

Read the controllers once per frame:

```c
#include <gccore.h>

void read_controller(void) {
    PAD_ScanPads();

    u32 pressed = PAD_ButtonsDown(0);     /* newly pressed on port 1 */
    s8 x = PAD_StickX(0);                 /* 0 is the centre */

    if (pressed & PAD_BUTTON_A) { /* jump */ }
    if (x > 20)                 { /* move right */ }
}
```

Call [`PAD_Init()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L123) once at the start. [`PAD_ButtonsDown`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L143) reports a button only in the frame it was pressed. [`PAD_ButtonsHeld`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L144) reports it for as long as it is down. [`PAD_ControlMotor`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L130) controls rumble.

A stick at rest may not read exactly zero. Ignore small values, as the `20` above does.

> [!CAUTION]
> [Two button combinations](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SI/SI_DeviceGCController.cpp) belong to the controller itself, when held for three seconds. X, Y and Start sets a new centre for the sticks. B, X and Start resets the console. Do not use either as a shortcut.

The same ports accept a Game Boy Advance on a link cable, and the official keyboard. Each needs its own code.

## EXI: slots and serial ports

EXI is close to [**SPI**](https://en.wikipedia.org/wiki/Serial_Peripheral_Interface), a simple bus used by many small chips. It has [three channels](https://www.gc-forever.com/yagcd/chap10.html) that can work at the same time.

| Channel | What is on it |
|---|---|
| 0 | Memory card slot A, serial port 1, the boot ROM, the clock and the settings |
| 1 | Memory card slot B |
| 2 | Serial port 2 |

Things on one channel take turns. A busy network adapter in serial port 1 can delay a card in slot A.

The serial ports are under the console. They are not computer-style RS-232 ports. **Serial port 1** was made for the official network adapter and modem. **Serial port 2** was never used by an official accessory, so it became the usual home for SD cards, using an adapter called an [SD2SP2](https://github.com/Extrems/SD2SP2). The DOL-101 model has no serial port 2, and neither do [some late DOL-001 consoles](https://www.gc-forever.com/wiki/index.php?title=GameCube_versions).

## SD cards

SD cards can speak SPI, so an SD adapter is little more than wires. All the work is in software, and [libogc](https://github.com/devkitPro/libogc) has it ready. Combined with [libfat](https://github.com/devkitPro/libfat), which understands the FAT file system, you can use ordinary C file functions.

```c
#include <gccore.h>
#include <sdcard/gcsd.h>
#include <fat.h>
#include <stdio.h>

bool open_card(void) {
    return fatMountSimple("sd", get_io_gcsd2())   /* serial port 2 */
        || fatMountSimple("sd", get_io_gcsdb())   /* slot B */
        || fatMountSimple("sd", get_io_gcsda());  /* slot A or serial port 1 */
}

void read_file(void) {
    FILE *file = fopen("sd:/hello.txt", "r");
    if (!file) return;
    /* ... */
    fclose(file);
}
```

libfat is a separate library, so it has to be installed and linked. See [the tools](../making/tools.md).

The `get_io_` functions are in current [libogc2](https://github.com/extremscorner/libogc2). Older versions and the original libogc use the objects directly, for example `&__io_gcsd2`.

> [!NOTE]
> A memory card and an SD adapter can sit in the same kind of slot, but different code drives each one. Unmount a [memory card](memory-cards.md) before you look for an SD card in its slot.

## How fast is it?

| Storage | Speed |
|---|---|
| SD card on EXI | At most about 3.4 MB/s, before overhead |
| Disc drive | About 2.1 to 3.3 MB/s, with pauses of 35 ms or more to move |

The SD figure is a calculated ceiling: [the top EXI clock is 27 MHz](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/exi.h#L96), although libraries call it "32 MHz". The disc figures are [Dolphin's estimates](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/DVD/DVDMath.cpp), based on measurements made on Wiis.

Either way, 1 MB takes about a third of a second or more. Load in small pieces, on a separate thread, and show something on the screen while people wait.

If a card gives errors, a slower clock may help. libogc2's SD driver [drops to the next speed by itself](https://github.com/extremscorner/libogc2/blob/master/libogc/sdgecko.c) after repeated failures.

## The clock and settings

The console keeps the time and a few settings with a battery. The settings live in 64 bytes called **SRAM**, shared with the system menu: language, stereo or mono, progressive scan, and the horizontal position of the picture.

The normal C function `time()` gives the current time. For the settings, use library functions such as [`SYS_GetLanguage()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L414) and [`SYS_GetSoundMode()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L418). Do not write to SRAM directly. It has a checksum, and the memory card system also keeps data there.

## The disc drive

The drive is a small computer of its own. You send it commands, and it answers when it is done. It rejects ordinary recorded discs unless it is modified or specially unlocked, so most homebrew is loaded from an SD card.

If you write a program that reads discs:

- Offsets are given to the drive divided by four, and buffers follow the [32-byte rule](memory.md).
- After a reset, the drive refuses to read until its disc ID has been read.
- An optical drive emulator replaces the drive and answers the same basic commands, but each product adds its own.

[A disc holds 1,459,978,240 bytes](https://www.gc-forever.com/yagcd/chap13.html). A `.gcm` or `.iso` file is normally those bytes in order, starting with a header that names the game. Then comes the apploader, described in [the overview](overview.md), and a table listing the files.

## Sources

- libogc2: [exi.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/exi.h), [exi.c](https://github.com/extremscorner/libogc2/blob/master/libogc/exi.c), [gcsd.c](https://github.com/extremscorner/libogc2/blob/master/libogc/gcsd.c), [sdgecko.c](https://github.com/extremscorner/libogc2/blob/master/libogc/sdgecko.c), [pad.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/pad.h), [dvd.c](https://github.com/extremscorner/libogc2/blob/master/libogc/dvd.c)
- Dolphin: [EXI](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/EXI/EXI.cpp), [controller](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SI/SI_DeviceGCController.cpp), [disc timing](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/DVD/DVDMath.cpp)
- Yet Another GameCube Documentation: [chapter 10, external devices](https://www.gc-forever.com/yagcd/chap10.html) and [chapter 13, disc format](https://www.gc-forever.com/yagcd/chap13.html)
- [GC-Forever wiki: SDGecko](https://www.gc-forever.com/wiki/index.php?title=SDGecko)
- [GameCube architecture: a practical analysis](https://www.copetti.org/writings/consoles/gamecube/), Rodrigo Copetti
