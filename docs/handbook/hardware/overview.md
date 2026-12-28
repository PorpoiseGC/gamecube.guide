# Inside the GameCube

This page is a map of the machine: the main chips, where memory and devices appear to your program, what happens when you switch it on, and how console models differ. Read it first, then follow the links for detail.

## The short version

A GameCube is a [486 MHz PowerPC processor](https://en.wikipedia.org/wiki/Gekko_(microprocessor)) attached to one large companion chip. Nothing sits between your program and the hardware: there is no operating system, no drivers and no other programs running. A library such as [libogc2](https://github.com/extremscorner/libogc2) gives you functions to call, but it is part of your program.

Two names come up everywhere:

- **Gekko** is the processor (CPU). It runs your code.
- **Flipper** is the companion chip. It holds the graphics unit, the audio processor, the memory controller and the controllers for every port.

The CPU talks only to Flipper. [Flipper decides who gets to use main memory](https://www.copetti.org/writings/consoles/gamecube/) at any moment.

## The parts

- **Main memory.** 24 MB, shared by your code, your data and the finished pictures. Often called MEM1.
- **ARAM** (auxiliary RAM, or audio RAM). Another 16 MB on a slow bus of its own. The CPU cannot read or write it directly. You copy blocks in and out.
- **Graphics unit.** Draws triangles into a small picture memory inside Flipper. See [graphics](graphics.md).
- **Video interface.** Reads a finished picture from main memory and sends it to the television. See [video](video.md).
- **Audio processor** (DSP). A small 16-bit processor for mixing sound. See [audio](audio.md).
- **EXI, SI and DI.** The connections for memory cards and adapters, controllers, and the disc drive. See [ports and storage](ports-and-storage.md).

Most of these parts use **DMA** (direct memory access). You give the device an address and a length, it copies the data by itself, and it tells you when it has finished. Your code keeps running in the meantime.

> [!IMPORTANT]
> Devices do not see the CPU's cache. Forgetting this causes many of the bugs that look like random corruption. [Processor and memory](memory.md) explains the rules.

## Speeds

| Part | Clock |
|---|---|
| CPU | 486 MHz |
| Flipper and the CPU's bus to it | 162 MHz |
| Main memory | 324 MHz |
| Audio processor | 81 MHz |

[Some older documents](https://www.gc-forever.com/yagcd/) give 200 MHz for main memory. That looks like a specification from before release. Current [library and emulator code](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SystemTimers.h) use the figures above.

## The memory map

Addresses are 32 bits wide. [The same main memory appears twice](https://www.gc-forever.com/yagcd/chap4.html), once through the CPU's cache and once around it.

| Address | What is there |
|---|---|
| `0x80000000` to `0x817FFFFF` | Main memory, cached. Normal pointers point here |
| `0xC0000000` to `0xC17FFFFF` | The same memory, uncached |
| `0xCC000000` to `0xCC008000` | Hardware registers |

A **hardware register** is an address that controls a device. Writing a number there makes something happen; reading it tells you the device's state. You will rarely touch one yourself, because the library does it for you.

If you do, mark it `volatile`. This tells the compiler that the value can change by itself, so it must not remove a read that looks repeated.

```c
#include <gccore.h>

static vu32 *const pi = (vu32 *)0xCC003000;   /* vu32 is a volatile 32-bit value */

bool reset_button_held(void) {
    return !(pi[0] & 0x00010000);             /* the bit is 1 when NOT pressed */
}
```

## What happens at power-on

1. The CPU starts in the [boot ROM](https://www.gc-forever.com/wiki/index.php?title=Bootrom), a chip on the main board. Its first small program sets up the CPU and memory.
2. The second stage, called the **IPL** (initial program loader), runs. This is the cube animation and the system menu.
3. If there is a disc, the IPL reads a small program from it called the **apploader**.
4. The apploader tells the IPL which parts of the disc to copy into memory, then gives it the address of the game's first instruction.
5. [The IPL jumps there](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/Boot/Boot_BS2Emu.cpp). The game now has the whole machine.

Homebrew loaders step in somewhere along this path. Once your program has been loaded, it starts in the same way whichever route was used.

A GameCube program is a **DOL** file. It is a very simple format: up to seven blocks of code and eleven of data, the address each one is copied to, and where to start. Your compiler produces an ELF file, and a tool called [`elf2dol`](https://github.com/extremscorner/gamecube-tools/blob/master/elftool/elf2dol.c) converts it.

> [!WARNING]
> With libogc2, `main` starts with [a stack of only 16 KB](https://github.com/extremscorner/libogc2/blob/master/libogc/ogc_crt0.S). A large array declared inside a function can run past the end of it. Make big buffers `static`, or allocate them.

## Not every console is the same

| Model | What differs |
|---|---|
| DOL-001 | Has the Digital AV port. Most have serial port 2, but [some late ones do not](https://www.gc-forever.com/wiki/index.php?title=GameCube_versions) |
| DOL-101 | No Digital AV port and no serial port 2 |
| [Panasonic Q](https://en.wikipedia.org/wiki/Panasonic_Q) | A combined GameCube and DVD player with a different disc drive |

Your program should check for a port or adapter and carry on sensibly without it.

A Wii that supports GameCube discs can restart into a GameCube mode, where the clocks run at GameCube speed. Do not assume the two are identical: the CPU version differs, and disc drive behaviour is stricter.

## Where to go next

- [Processor and memory](memory.md) if you are about to write code.
- [Graphics](graphics.md) if you want to draw.
- [The tools](../making/tools.md) if you have nothing installed yet.

## Sources

- [GameCube architecture: a practical analysis](https://www.copetti.org/writings/consoles/gamecube/), Rodrigo Copetti
- [Yet Another GameCube Documentation, chapter 4: memory map](https://www.gc-forever.com/yagcd/chap4.html)
- [GC-Forever wiki: GameCube versions](https://www.gc-forever.com/wiki/index.php?title=GameCube_versions) and [Bootrom](https://www.gc-forever.com/wiki/index.php?title=Bootrom)
- [libogc2: start-up code](https://github.com/extremscorner/libogc2/blob/master/libogc/ogc_crt0.S) and [system.c](https://github.com/extremscorner/libogc2/blob/master/libogc/system.c)
- [Dolphin: system timing](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SystemTimers.h) and [boot emulation](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/Boot/Boot_BS2Emu.cpp)
