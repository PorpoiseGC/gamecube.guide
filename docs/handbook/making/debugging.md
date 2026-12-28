# Debugging

This page shows how to find out why a program failed: how to read the crash screen, turn its numbers into lines of your code, get messages out of a real console, and track down faults that appear only there.

## Read the crash screen

When a program does something the processor cannot accept, [libogc](https://github.com/devkitPro/libogc) and [libogc2](https://github.com/extremscorner/libogc2) [stop it and print a screen of numbers](https://github.com/extremscorner/libogc2/blob/master/libogc/exception.c). Take a photo of it. Here is part of one from libogc2:

```text
Exception (DSI) occurred!
...
LR 800033C4 SRR0 800035F4 SRR1 0000B032 MSR 00001000
DAR 00000004 DSISR 40000000

STACK DUMP:
800035f4 --> 800033c4 --> 80013030
```

| Field | Meaning |
| --- | --- |
| The name in brackets | The kind of failure |
| `SRR0` (`PC` in libogc) | The address of the instruction that failed |
| `LR` | Usually the place that called this function |
| `DAR` | The memory address the program tried to use |
| `STACK DUMP` | The chain of callers, newest first |

The kinds you will meet most:

| Name | Usual cause |
| --- | --- |
| DSI | Reading or writing through a bad pointer. A `DAR` close to zero means a null pointer |
| ISI | Jumping to a bad address, such as an empty function pointer |
| Alignment | Using a `float` at an address that is not a multiple of four |
| Program | Running something that is not code, often because memory was overwritten |

## Turn addresses into lines

The tool [`addr2line`](https://sourceware.org/binutils/docs/binutils/addr2line.html) looks the addresses up in your ELF file. It must be the ELF from the same build that crashed.

```sh
docker run --rm -v "$PWD:/work" -w /work ghcr.io/extremscorner/libogc2:latest \
  /opt/devkitpro/devkitPPC/bin/powerpc-eabi-addr2line -e crash.elf -f -i -p -C -a \
  0x800035f4 0x800033c4
```

```text
0x800035f4: add_score at /work/source/main.c:11
0x800033c4: main at /work/source/main.c:43
```

Line 11 of that program is `p->score += points;`. `DAR` was 4, and `score` is four bytes into the structure, so `p` was null.

The addresses of callers point just after the call. That is why the second line says 43 when the call is on line 42. If you see `??`, the address is outside your program.

This example is from a small program that crashes on purpose, run in [Dolphin](https://dolphin-emu.org) with its `MMU` setting on. Without that setting, Dolphin carries on and you see no crash. See [Testing in Dolphin](emulator.md).

## When there is no crash screen

| What you see | What to suspect |
| --- | --- |
| The picture is frozen | An endless loop, or two threads waiting for each other |
| Black from the start, or straight back to the loader | A crash before the video was set up. libogc2 then has nowhere to draw |
| A garbled picture | A wrong video mode, or bad graphics commands |

For a frozen picture, change a small block in the corner of the screen once per loop. If it stops changing, the main loop has stopped.

## Get messages out of a console

**On the screen.** `printf` is enough for many faults.

**Over the network.** If the console has a network adapter, send short lines to your computer over [UDP](https://en.wikipedia.org/wiki/User_Datagram_Protocol), a simple protocol that does not wait for an answer. It hardly changes the timing, but the last lines before a crash can be lost.

**USB Gecko.** This is a serial adapter for a memory card slot. One call copies the console text to it, here in Slot B:

```c
CON_EnableGecko(1, false);
```

**On the SD card.** Write a line, then call `fflush` and `fsync`, or close the file. It is slow, but the text survives a crash.

## Send builds over the network

Carrying an SD card back and forth gets tiring. [Swiss can receive a program over the network](https://github.com/emukidid/swiss-gc/blob/master/cube/swiss/source/wiiload.c) from a tool called [`wiiload`](https://wiibrew.org/wiki/Wiiload), which comes with [devkitPro](https://devkitpro.org)'s tools and is in the Docker images:

```sh
export WIILOAD=tcp:192.168.1.50
wiiload hello-cube.dol
```

Use your console's own address, and make sure that Swiss has started its network. If your program exits cleanly, you return to Swiss and can send the next build.

> [!WARNING]
> There is no password. While Swiss is listening, anyone on the same network can run a program on the console. Use it only on a network you trust.

## Step through code

Dolphin has a [built-in server for GDB](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/PowerPC/GDBStub.cpp), the debugger that comes with devkitPPC. Start your program with a port number, and Dolphin waits:

```sh
/Applications/Dolphin.app/Contents/MacOS/Dolphin --batch --exec="$PWD/crash.elf" -C Dolphin.General.GDBPort=5555
```

Then connect from a second terminal with `powerpc-eabi-gdb crash.elf` and the command `target remote localhost:5555`. From inside a Docker container on a Mac, the address is `host.docker.internal:5555`. We checked that this connects and sets a breakpoint, but not a full debugging session. Dolphin accepts connections from other computers too, so close it when you are done.

Build with [`-Og`](https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html) instead of `-O2` for this, or lines will seem to run out of order.

## Faults that appear only on a console

Work through these in order:

1. Run Dolphin with its stricter settings.
2. Check all memory that hardware reads or writes. It should start on a 32-byte boundary and have a length that is a multiple of 32. Call [`DCFlushRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L123) after you write it, and [`DCInvalidateRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L109) before the hardware fills it. [Memory](../hardware/memory.md) has the details.
3. Look for memory you never set. Fill new blocks with `0xCC` in test builds and see whether the behaviour changes.
4. Double the stack size of each thread. Nothing warns you when a stack overflows.
5. Turn off threads, network and sound one at a time.
6. Remove half of the program, again and again, until the smallest failing part is left.

That smallest program is also what a library's maintainers need in a bug report, together with the version, the way you started it and the devices that were connected.

## Sources

- [libogc2 crash screen](https://github.com/extremscorner/libogc2/blob/master/libogc/exception.c) and [libogc crash screen](https://github.com/devkitPro/libogc/blob/master/libogc/default_panic.c)
- [libogc2 cache.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/cache.h) and [consol.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/consol.h)
- [Swiss's wiiload receiver](https://github.com/emukidid/swiss-gc/blob/master/cube/swiss/source/wiiload.c)
- [Wiiload on WiiBrew](https://wiibrew.org/wiki/Wiiload)
- [Dolphin's GDB server](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/PowerPC/GDBStub.cpp)
