# Performance

This page explains how much time you have for each picture, how to find out what is using it, and what usually helps.

## The budget

A television on a 60 Hz signal shows about 60 pictures a second, so you have 16.7 milliseconds for each one. At 50 Hz you have 20.

| | 60 per second | 30 per second |
| --- | --- | --- |
| Time | 16.7 ms | 33.4 ms |
| Processor steps, at 486 MHz | 8.1 million | 16.2 million |
| Graphics chip steps, [at 162 MHz](https://www.gc-forever.com/yagcd/) | 2.7 million | 5.4 million |

If you finish a little late, you usually have to wait for the next picture. A game that needs 17 ms then runs at 30 pictures a second, not 58. Leave some room.

The processor (CPU) and the graphics chip (GPU) can work at the same time. The slower of the two sets your speed, and making the other one faster changes nothing.

## Measure first

[`gettime`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/timesupp.h#L59) reads a very fine clock. Include `ogc/lwp_watchdog.h`, and put it around the parts of a frame:

```c
u64 t0 = gettime();
update();
u64 t1 = gettime();
draw();
GX_CopyDisp(framebuffer, GX_TRUE);
u64 t2 = gettime();
GX_DrawDone();
u64 t3 = gettime();

u32 logic  = ticks_to_microsecs(t1 - t0);
u32 submit = ticks_to_microsecs(t2 - t1);
u32 gpu    = ticks_to_microsecs(t3 - t2);
```

`update` and `draw` stand for your own functions. [`GX_DrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1774) waits until the graphics chip has finished, so `gpu` is the time it still needed after the processor was done.

- If `gpu` is close to zero, the processor is the limit.
- If `gpu` is large, the graphics chip is the limit.

Do not include [`VIDEO_WaitVSync`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L177) in the measurement. It only waits.

> [!IMPORTANT]
> Measure on a real console. [Dolphin does not imitate the time](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/OpcodeDecoding.cpp) that drawing or memory access takes, so its timings tell you nothing about the hardware.

## Find the slow part of drawing

If the graphics chip is the limit, make one change: draw the same scene into a quarter of the screen with [`GX_SetViewport`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1838).

- **It gets faster.** The cost is in filling pixels.
- **It stays the same.** The cost is in the corners of your triangles, called vertices.

The chip can also count for you. This asks how long its vertex unit waited to pass on its results, next to the total time:

```c
u32 waiting, total;

GX_SetGPMetric(GX_PERF0_XF_WAIT_OUT, GX_PERF1_CLOCKS);
GX_ClearGPMetric();
draw();
GX_DrawDone();
GX_ReadGPMetric(&waiting, &total);
```

If `waiting` is a large part of `total`, pixels are the likely limit. The counters are [listed in libogc2's `gx.h`](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h).

## Spend less on pixels

In theory the graphics chip can fill [648 million pixels a second](https://www.copetti.org/writings/consoles/gamecube/): four in each of its 162 million steps. By that figure one full layer of 640 by 480 pixels takes about 3% of a frame at 60 pictures a second. Real scenes get less, and we know of no published measurements that say how much less.

- Draw solid things from front to back, so that hidden pixels are skipped before they are textured. Draw the sky last.
- Keep see-through effects small. Smoke that fills the screen adds a whole layer each time.
- Use fewer steps in the chip's colour mixer, called TEV. Expect each extra step to cost time.
- Use smaller texture formats, and mipmaps for things in the distance. Mipmaps are smaller copies of a picture. See [Textures](../hardware/textures.md).

## Spend less on vertices

- **Record what does not change.** A display list is a stored set of drawing commands. The processor then sends one short command instead of every vertex.
- **Use smaller numbers.** A vertex with a position, a normal (the direction a surface faces) and a texture coordinate takes 32 bytes as floats. With 16-bit positions and texture coordinates and 8-bit normals it takes 13.
- **Use strips.** In a [triangle strip](https://en.wikipedia.org/wiki/Triangle_strip), each new vertex makes another triangle. Separate triangles need three each.
- **Skip what is out of view.** Test a simple sphere around each object before you draw it.

[Graphics](../hardware/graphics.md) describes the drawing functions.

## Spend less on state changes

Most settings are cheap to change, but these are not:

- [`GX_SetPixelFmt`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3547) empties the pixel pipeline.
- [`GX_InvalidateTexAll`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L4277) clears the texture cache. Call it once or twice a frame, not for each picture you draw.
- `GX_DrawDone` in the middle of a frame makes the processor wait.

Group objects that share a texture and settings, and do not set what is already set.

## Spend less processor time

- Avoid `sqrtf` in code that runs often. The processor has no instruction for a square root, only one for a rough estimate of 1/√x (`frsqrte`). To compare distances, compare their squares.
- Use the [matrix functions that come with the library](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gu.h). On this processor they use instructions that work on two floats at once.
- Let the chips overlap. Call [`GX_SetDrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1670), work on the next frame, then call [`GX_WaitDrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1686) before you show the picture. This adds a frame of delay, and you must not change data the graphics chip is still reading.

## When it is still too slow

Aim for a steady 30 pictures a second on purpose. An even 30 usually looks better than a rate that jumps between 60 and 30.

## Sources

- [libogc2 gx.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h): drawing functions, counters and notes on their cost
- [libogc2 timesupp.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/timesupp.h) and [gu.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gu.h)
- [Yet Another GameCube Documentation](https://www.gc-forever.com/yagcd/): clock speeds
- [GameCube architecture](https://www.copetti.org/writings/consoles/gamecube/) by Rodrigo Copetti: pixel units
- [Dolphin's graphics command timing](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/OpcodeDecoding.cpp)
