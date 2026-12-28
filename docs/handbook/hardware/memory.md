# Processor and memory

This page explains how the GameCube's processor and memory behave, and the cache rules you must follow whenever a device reads or writes your data. It also covers living within 24 MB, the extra 16 MB of ARAM, and what a crash screen tells you.

## The processor

The CPU, called [Gekko](https://en.wikipedia.org/wiki/Gekko_(microprocessor)), is a [PowerPC 750](https://en.wikipedia.org/wiki/PowerPC_7xx) running at 486 MHz, with some extra instructions for games. Two things matter from the start.

**It is [big-endian](https://en.wikipedia.org/wiki/Endianness).** The most significant byte of a number comes first in memory. Your computer almost certainly does the opposite. If you prepare a file on your computer with 16-bit or 32-bit numbers in it, swap the bytes, or write them big-endian in the first place.

**It can work on two floats at once.** These instructions are called [*paired singles*](https://www.copetti.org/writings/consoles/gamecube/). You do not need to write them yourself: [libogc](https://github.com/devkitPro/libogc)'s [matrix functions already use them](https://github.com/extremscorner/libogc2/blob/master/libogc/gu_psasm.S).

## The cache

Main memory is slow compared with the CPU, so the CPU keeps copies of recently used memory in a **cache**. It never fetches one byte. It fetches a **line**: 32 bytes, starting at an address that divides by 32.

Writes go to the cache first. They reach main memory later, at a time you do not control.

That is invisible while only the CPU uses the data. But the graphics unit, the audio hardware, the disc drive and the ports read main memory directly. Nothing keeps them in step with the cache, so you have to.

## The three rules

| Situation | Call this | When |
|---|---|---|
| You wrote data and a device will read it | [`DCFlushRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L123) or [`DCStoreRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L138) | After writing, before the device starts |
| A device will write data and you will read it | [`DCInvalidateRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L109) | Before the device starts. Then leave the buffer alone until it finishes |
| Any buffer a device uses | Align to 32 bytes, and make the size a multiple of 32 | When you create it |

`DCStoreRange` writes the lines to memory and keeps them in the cache. `DCFlushRange` writes them and drops them. `DCInvalidateRange` drops them **without** writing.

```c
#include <gccore.h>
#include <string.h>

static u8 out[1024] ATTRIBUTE_ALIGN(32);

void prepare(void) {
    memset(out, 0x55, sizeof out);      /* may still be only in the cache */
    DCStoreRange(out, sizeof out);      /* now a device can read it */
}
```

For memory from the heap, use `memalign(32, size)` and round the size up: `(size + 31) & ~31`.

> [!WARNING]
> Never invalidate a buffer that shares a cache line with something else. `DCInvalidateRange` works on whole lines, so a variable just before or after an unaligned buffer can lose its latest value. This is why both the start and the size must be multiples of 32.

Some library functions do this work for you and some do not. In [libogc2](https://github.com/extremscorner/libogc2), [`CARD_Read`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/card.h#L275) and [`CARD_Write`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/card.h#L421) do. [`AUDIO_InitDMA`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/audio.h#L189) and [`ARQ_PostRequest`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/arqueue.h#L72) do not. Check before you rely on it.

> [!CAUTION]
> [Dolphin](https://dolphin-emu.org) [does not imitate the CPU's data cache by default](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/Config/MainSettings.cpp), so a missing flush looks fine there and fails on a console. See [the emulator](../making/emulator.md).

## Living in 24 MB

There is no virtual memory and no swap file. When memory runs out, `malloc` returns `NULL`, so check it every time.

A small program might use memory like this. The sizes are calculated, not measured.

| Item | Size |
|---|---|
| Two 640×480 pictures for the television | 1.2 MB |
| The queue of drawing commands | 0.25 MB |
| libogc2's own heap | 1 MB |
| Your code and fixed data | 1 to 3 MB |
| Left for pictures, sound and everything else | About 18 to 20 MB |

Allocate big, long-lived buffers first. Keep [textures](textures.md) in compact formats. Load large files in pieces instead of all at once.

## ARAM

ARAM is the 16 MB that the CPU cannot address. Use it as a shelf: sound samples, or data you will need later. You ask for a copy in one direction or the other, and it happens in the background.

```c
#include <gccore.h>

static ARQRequest request;
static u8 block[4096] ATTRIBUTE_ALIGN(32);

void put_away(u32 aram_address) {
    DCStoreRange(block, sizeof block);
    ARQ_PostRequest(&request, 0, ARQ_MRAMTOARAM, ARQ_PRIO_LO,
                    aram_address, MEM_VIRTUAL_TO_PHYSICAL(block), sizeof block);
}
```

Call [`AR_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/aram.h#L108) and [`ARQ_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/arqueue.h#L66) once at the start, and get addresses from [`AR_Alloc`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/aram.h#L172). [The first 16 KB is reserved](https://github.com/extremscorner/libogc2/blob/master/libogc/aram.c).

Addresses and lengths that are not multiples of 32 are rounded down without an error. Dolphin's authors [measured a speed](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/DSP.cpp) that works out at about 63 MB a second, so copying 1 MB takes about 16 ms. That is a whole frame at 60 pictures a second. Spread large copies over several frames.

## Interrupts

An **interrupt** is a device asking for attention. The CPU stops what it is doing, runs a short function, then goes back. When a libogc function takes a *callback*, that callback often runs inside an interrupt.

Keep those functions very short. Do not wait, allocate memory, print or open files in them. Set a flag and do the work in your main loop. Mark the flag `volatile`.

## Measuring time

[`gettime()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/timesupp.h#L59) returns a counter that goes up [40.5 million times a second](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SystemTimers.h).

```c
#include <gccore.h>
#include <ogc/lwp_watchdog.h>

u32 time_it(void (*work)(void)) {
    u64 start = gettime();
    work();
    return ticks_to_microsecs(gettime() - start);
}
```

## When it crashes

libogc [draws a crash screen](https://github.com/extremscorner/libogc2/blob/master/libogc/exception.c) with the CPU's registers. Three are worth writing down:

- **SRR0** is the address of the instruction that failed.
- **DAR** is the memory address it tried to use. A value near zero usually means a `NULL` pointer.
- **LR** is roughly where the function was called from.

[Debugging](../making/debugging.md) shows what to do with them.

## Sources

- [GameCube architecture: a practical analysis](https://www.copetti.org/writings/consoles/gamecube/), Rodrigo Copetti
- libogc2: [cache functions](https://github.com/extremscorner/libogc2/blob/master/libogc/cache_asm.S), [ARAM](https://github.com/extremscorner/libogc2/blob/master/libogc/aram.c), [ARAM queue](https://github.com/extremscorner/libogc2/blob/master/libogc/arqueue.c), [exceptions](https://github.com/extremscorner/libogc2/blob/master/libogc/exception.c)
- Dolphin: [ARAM transfers](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/DSP.cpp) and [system timing](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/SystemTimers.h)
