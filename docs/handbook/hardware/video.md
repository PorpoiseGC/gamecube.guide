# Getting a picture on the TV

This page explains how a finished picture gets from memory to the television: the video modes, how to choose one, how to swap pictures without tearing, and what cables and HDMI adapters change.

## The part that talks to the television

The **video interface** (VI) reads a picture from main memory, line by line, and turns it into a TV signal. It does this all the time, whatever your program is doing.

The picture it reads is the **XFB** (external framebuffer). It does not hold red, green and blue. It holds brightness for every pixel, and colour shared between each pair of pixels, in a format called [YCbCr 4:2:2](https://en.wikipedia.org/wiki/Chroma_subsampling). That takes two bytes per pixel, so a 640×480 picture is 614,400 bytes. When you draw with GX, the copy to the XFB does the conversion for you.

Because colour is shared between pairs, one-pixel details in bright red or blue smear sideways. Make thin coloured lines at least two pixels wide.

## Words you need

- **Interlaced** (480i, 576i): the TV gets the odd lines, then the even lines. Each half is called a **field**. There are about 60 or 50 fields a second.
- **Progressive** (480p, 576p): every line, every time. It needs a component or digital connection.
- **240p** and **288p**: half the lines, the same ones every time. This is how older consoles looked.
- **NTSC** regions use 480 lines at about 60 Hz. **PAL** regions use 576 lines at 50 Hz. PAL consoles can also output 60 Hz, if the television accepts it.
- **Vertical retrace**, or **vsync**: the moment between one picture and the next.

The real rate for 480i and 480p is 59.94 Hz, not 60. Measure time with a clock instead of counting frames if it has to be exact.

## Setting up

```c
#include <gccore.h>

static GXRModeObj *mode;
static void *xfb[2];

void start_video(void) {
    VIDEO_Init();
    mode = VIDEO_GetPreferredMode(NULL);

    xfb[0] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(mode));
    xfb[1] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(mode));
    VIDEO_ClearFrameBuffer(mode, xfb[0], COLOR_BLACK);
    VIDEO_ClearFrameBuffer(mode, xfb[1], COLOR_BLACK);

    VIDEO_Configure(mode);
    VIDEO_SetNextFramebuffer(xfb[0]);
    VIDEO_SetBlack(false);
    VIDEO_Flush();
    VIDEO_WaitVSync();
}
```

[`VIDEO_GetPreferredMode`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L243) picks a sensible mode for the console. [`MEM_K0_TO_K1`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/system.h#L172) gives the uncached address of the same memory, so old data in the CPU's cache cannot land on top of the picture.

> [!IMPORTANT]
> Video settings do nothing until you call [`VIDEO_Flush()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L72). They then take effect at the next retrace. If the screen stays black, look for this first.

## Three heights

A mode has three heights, and mixing them up squashes the picture.

| Field | Meaning | Use it for |
|---|---|---|
| `efbHeight` | Lines you draw | Viewport, scissor and copy source |
| `xfbHeight` | Lines in memory after the copy | Size of the copied picture |
| `viHeight` | Lines on the TV signal | Placing the picture on the screen |

They are often all 480, but not always. Some PAL modes draw 480 lines and stretch them to 576 during the copy.

## Showing one picture while drawing the next

Use two XFBs. The television shows one while you fill the other. This is called **double buffering**.

```c
void show_frame(void) {
    static int current = 0;

    current ^= 1;
    GX_CopyDisp(xfb[current], GX_TRUE);     /* copy, then clear for next time */
    GX_DrawDone();                          /* wait until the picture is complete */

    VIDEO_SetNextFramebuffer(xfb[current]);
    VIDEO_Flush();
    VIDEO_WaitVSync();                      /* the old picture is now off screen */
}
```

At 60 Hz you have about 16.7 ms for each frame. If you take 17 ms, you miss the retrace and wait for the next one, so the program drops to 30 frames a second. There is nothing in between with this simple loop.

## Choosing a mode

The two common libraries choose differently. [libogc2 picks progressive only](https://github.com/extremscorner/libogc2/blob/master/libogc/video.c) if the console's own progressive setting is on and a component cable is found, or if the loader was already using progressive. [The original libogc picks it](https://github.com/devkitPro/libogc/blob/master/libogc/video.c) whenever a component cable is found.

[`VIDEO_HaveComponentCable()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L236) detects the kind of cable, not what the television can show. Some adapters may not signal correctly.

> [!TIP]
> If you let people change the video mode, give them a way back. A button held at start-up that forces 480i works even when they cannot see anything.

## Flicker and blur

On an interlaced screen, a line one pixel tall appears in only one of the two fields, so it flickers. The usual cure is a slight vertical blur, applied during the copy to the XFB:

```c
#include <gccore.h>

void set_filter(const GXRModeObj *mode, bool soft) {
    if (soft)
        GX_SetCopyFilter(mode->aa, mode->sample_pattern, GX_TRUE, mode->vfilter);
    else
        GX_SetCopyFilter(GX_FALSE, NULL, GX_FALSE, NULL);
}
```

Use the soft filter for text and menus in 480i. Leave it off in 480p, where there is no flicker to hide. The weights come from the mode, and the usual 480p mode already contains weights that do nothing.

## Shape and edges

[Pixels are not exactly square](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/VideoInterface.cpp). A 640-wide picture shown 640 units wide leaves bars at the sides and looks slightly narrow. Setting `viWidth` to 704 and `viXOrigin` to 8 is closer to the right shape, at the cost of a little sharpness.

For a 3D projection, use `4.0f / 3.0f` as the aspect ratio. Do not calculate it from the width and height of the buffer.

Older televisions hide the edges of the picture, by an amount that varies. Keep important text away from the edge. About 5 to 8% on each side is a common rule of thumb, not a measured figure.

## Digital video

Early consoles have a **Digital AV port** beside the normal one. It carries the picture before it becomes an analogue signal. GCVideo is open firmware for adapters that turn this into an HDMI-compatible signal.

Such an adapter shows what you send it. If you output 480i, it receives 480i. Prefer 480p when a digital cable is attached, and stay close to the standard modes: [GCVideo's documentation warns](https://github.com/ikorb/gcvideo/blob/main/Firmware/README.md) that some homebrew uses timings too unusual to correct.

[Later consoles, model DOL-101](https://www.gc-forever.com/wiki/index.php?title=GameCube_versions), have no such port.

## Sources

- libogc2: [video.c](https://github.com/extremscorner/libogc2/blob/master/libogc/video.c), [video.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/video.h), [gx.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h)
- [libogc: video.c](https://github.com/devkitPro/libogc/blob/master/libogc/video.c)
- [Dolphin: picture shape](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/VideoInterface.cpp)
- [GCVideo](https://github.com/ikorb/gcvideo)
- [GC-Forever wiki: GameCube versions](https://www.gc-forever.com/wiki/index.php?title=GameCube_versions)
