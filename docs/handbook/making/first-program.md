# Your first program

This page is a complete GameCube program in C with its Makefile. It shows two lines of text and exits when you press START, and it explains each step.

You need [the tools](tools.md), either in Docker or installed on your computer.

## Make the project

Create a folder with this layout:

```text
hello-cube/
  Makefile
  source/
    main.c
```

Put this in `source/main.c`:

```c
#include <gccore.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char **argv)
{
	// Start the video and controller drivers.
	VIDEO_Init();
	PAD_Init();

	// Ask for a picture mode that suits this console, and memory to hold one picture.
	GXRModeObj *mode = VIDEO_GetPreferredMode(NULL);
	void *framebuffer = MEM_K0_TO_K1(SYS_AllocateFramebuffer(mode));

	// Paint it black, then let printf draw text into it.
	VIDEO_ClearFrameBuffer(mode, framebuffer, COLOR_BLACK);
	CON_Init(framebuffer, 20, 20, mode->fbWidth - 40, mode->xfbHeight - 40, mode->fbWidth * VI_DISPLAY_PIX_SZ);

	// Show it on the television.
	VIDEO_Configure(mode);
	VIDEO_SetNextFramebuffer(framebuffer);
	VIDEO_SetBlack(false);
	VIDEO_Flush();
	VIDEO_WaitVSync();

	printf("\n\n  Hello, GameCube!\n\n");
	printf("  Press START to exit.\n");

	// Once per picture: read the controller, and leave if START was pressed.
	while (SYS_MainLoop()) {
		VIDEO_WaitVSync();
		PAD_ScanPads();
		if (PAD_ButtonsDown(0) & PAD_BUTTON_START)
			break;
	}

	exit(0);
}
```

Put this in `Makefile`. The line under `clean:` must start with a tab, not spaces:

```make
TARGET  := hello-cube
SOURCES := $(wildcard source/*.c)
OBJECTS := $(SOURCES:.c=.o)

# libogc2's shared rules: the compiler, its options, and how to make .o, .elf and .dol files.
include $(DEVKITPRO)/libogc2/gamecube_rules

export DEPSDIR := $(CURDIR)
CFLAGS   := -g -O2 -Wall $(MACHDEP) -I$(LIBOGC_INC)
LDFLAGS  := -g $(MACHDEP)
LIBPATHS := -L$(LIBOGC_LIB)
LIBS     := -logc -lm
LD       := $(CC)

.DEFAULT_GOAL := $(TARGET).dol
$(TARGET).elf: $(OBJECTS)

.PHONY: clean
clean:
	rm -f $(OBJECTS) $(OBJECTS:.o=.d) $(TARGET).elf $(TARGET).dol

-include $(OBJECTS:.o=.d)
```

## Build it

Run this in the `hello-cube` folder:

```sh
docker run --rm -v "$PWD:/work" -w /work ghcr.io/extremscorner/libogc2:latest make
```

If you installed the tools directly, run `make`. You should see:

```text
main.c
linking ... hello-cube.elf
output ... hello-cube.dol
```

`hello-cube.dol` is your program. `hello-cube.elf` is the same program with names and line numbers for [debugging](debugging.md).

## Run it

In [Dolphin](https://dolphin-emu.org), choose **Open** and pick `hello-cube.dol`. Press the button you have mapped to START, and emulation stops. [Testing in Dolphin](emulator.md) shows how to do this from the command line.

On a console, copy the DOL file to an SD card and start it from [Swiss](https://github.com/emukidid/swiss-gc). The Guide has [the steps](/guide/first-program/).

## What the code does

**Drivers.** [`VIDEO_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L63) and [`PAD_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L123) start the video and controller code. "Pad" is the old name for a controller, and you will see it everywhere.

**The picture.** [`VIDEO_GetPreferredMode`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L243) describes a picture that suits the console's settings and cable: its size, and whether it runs at 50 or 60 Hz. [`SYS_AllocateFramebuffer`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L327) sets aside memory for one such picture. That memory is called the framebuffer. The video hardware reads it again and again and sends it to the television.

**[`MEM_K0_TO_K1`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L172).** The processor keeps recent writes in a small, fast memory of its own, called the cache. The video hardware cannot see the cache, so text could sit there and never appear. This macro gives you a second address for the same memory that goes around the cache.

**The text.** [`CON_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/consol.h#L21) makes `printf` draw letters into the framebuffer. The numbers are the left and top edges, the width and height, and the length of one row in bytes. It clears only its own area, so the program paints the whole picture black first.

**Switching it on.** [`VIDEO_Configure`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L148) and the two lines after it only prepare settings. [`VIDEO_Flush`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L72) makes them take effect at the next picture, and [`VIDEO_WaitVSync`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L177) waits for that moment.

**The loop.** There are no events. Once per picture you call [`PAD_ScanPads`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/pad.h#L140), then ask what changed. `PAD_ButtonsDown(0)` gives the buttons that were pressed since the last scan on the first controller. [`SYS_MainLoop`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L304) becomes false when someone presses the console's reset button.

**Leaving.** [`exit(0)`](https://github.com/extremscorner/libogc2/blob/master/libogc/system.c) returns to the program that started yours, such as Swiss, if it left a way back in memory. If not, the console resets.

## What the Makefile does

The included file, [`gamecube_rules`](https://github.com/extremscorner/libogc2/blob/master/gamecube_rules), comes with [libogc2](https://github.com/extremscorner/libogc2). It knows how to run the compiler and how to turn an ELF into a DOL. Your part only names things:

- `TARGET` is the name of the output files.
- `SOURCES` finds every `.c` file in `source`. Add a file there and it is built too.
- `LIBS` lists the libraries to link. Put a library before the ones it depends on, so new ones usually go before `-logc`.

## If it does not build

| Message | Likely cause |
| --- | --- |
| `missing separator` | The line under `clean:` starts with spaces instead of a tab |
| `No rule to make target` for `gamecube_rules` | `make` is running outside the container, or libogc2 is not installed |
| `undefined reference to ...` | A library is missing from `LIBS`, or is in the wrong order |

## How this was tested

On 28 December 2026 this exact program was built with the `ghcr.io/extremscorner/libogc2:latest` image and run in Dolphin 2612 on a Mac. The text appeared, and START ended the program. This version has not been tested on a real console.

## Things to try

- Move the text. `printf("\x1b[10;5H")` puts the cursor on row 10, column 5.
- Print `PAD_StickX(0)` and `PAD_StickY(0)` inside the loop to see the control stick move.
- Read about [the graphics chip](../hardware/graphics.md) and draw a triangle with one of the [GX examples](https://github.com/extremscorner/gamecube-examples/tree/master/graphics/gx).

## Sources

- libogc2 headers: [video.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/video.h), [consol.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/consol.h), [pad.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/pad.h) and [system.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/system.h)
- [How libogc2 exits](https://github.com/extremscorner/libogc2/blob/master/libogc/system.c)
- [libogc2's gamecube_rules](https://github.com/extremscorner/libogc2/blob/master/gamecube_rules)
- [GameCube examples for libogc2](https://github.com/extremscorner/gamecube-examples)
