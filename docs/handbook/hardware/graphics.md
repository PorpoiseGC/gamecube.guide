# Graphics

This page explains how the GameCube draws: the queue between the CPU and the graphics chip, the path a triangle takes to the screen, and the settings that most often leave a new program with a black screen. The examples use GX, the graphics library in libogc.

## How drawing works

There are no shaders to write. The graphics unit is [a fixed set of stages](https://www.copetti.org/writings/consoles/gamecube/), and you choose how each stage behaves. Then you send it corners of triangles, called **vertices**.

GX calls do not draw at once. They add commands to a queue in main memory called the **FIFO** (first in, first out). The graphics processor, or **GP**, works through the queue while the CPU carries on.

This has [three results](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h):

- **Settings stay set.** Whatever the last piece of code chose for blending or textures applies to your next triangle too. Set everything your drawing code depends on.
- **Data is read late.** The GP reads textures and vertex arrays when it reaches the command, not when you queued it. Do not change or free them until it has finished.
- **You have to wait at some point.** `GX_DrawDone()` sends the queue and waits until the GP has done everything in it. Most programs call it once per frame.

## From triangle to television

1. The CPU puts commands in the FIFO.
2. The **transform unit** moves each vertex into place using your matrices, and works out lighting.
3. The **rasteriser** turns each triangle into pixels.
4. The **texture unit** looks up picture data.
5. The **TEV** (texture environment) combines texture and colour into the final colour.
6. The **pixel engine** checks depth, blends, and writes the result to the **EFB** (embedded framebuffer), a picture memory inside the chip.
7. [`GX_CopyDisp`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3781) copies the finished picture to the **XFB** (external framebuffer) in main memory.
8. The video interface sends the XFB to the television. See [video](video.md).

The EFB is at most 640 pixels wide and 528 lines tall. Step 7 is easy to forget: until you copy, nothing you drew can appear.

## Drawing a triangle

First describe what a vertex contains. Then send exactly that, for every vertex.

```c
#include <gccore.h>

void setup_colour_drawing(void) {
    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_CLR0, GX_DIRECT);
    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);

    GX_SetNumChans(1);                 /* use the vertex colour */
    GX_SetNumTexGens(0);               /* no textures */
    GX_SetNumTevStages(1);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_PASSCLR);
    GX_SetCullMode(GX_CULL_NONE);
}

void draw_triangle(void) {
    GX_Begin(GX_TRIANGLES, GX_VTXFMT0, 3);
    GX_Position3f32( 0.0f,  1.0f, 0.0f); GX_Color4u8(255, 0, 0, 255);
    GX_Position3f32( 1.0f, -1.0f, 0.0f); GX_Color4u8(0, 255, 0, 255);
    GX_Position3f32(-1.0f, -1.0f, 0.0f); GX_Color4u8(0, 0, 255, 255);
    GX_End();
}
```

This is only the drawing part. It needs the video mode, [`GX_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1396) and the matrices set up first. [Your first program](../making/first-program.md) starts from nothing.

> [!WARNING]
> The GP receives plain bytes with no labels. If you send the wrong number of vertices, leave out a colour, or use a type that does not match the format, it reads your data as commands and usually hangs. If a program freezes in [`GX_DrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1774), check this first.

Attributes always go in the same order: position, normal, colour, then texture coordinates.

## Matrices

[`guPerspective`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gu.h#L165) makes a perspective projection and [`guOrtho`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gu.h#L190) makes a flat one for 2D. Load either with [`GX_LoadProjectionMtx`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1825). Load the position of an object with [`GX_LoadPosMtxImm`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L2416).

- The camera looks towards **negative Z**, as in OpenGL.
- The depth range differs from OpenGL, so do not paste in an OpenGL projection matrix.
- `guMtxConcat(view, model, result)` applies `model` first and `view` second.
- `guOrtho` takes top, bottom, left, right, near and far, in that order.

## Colour: the TEV

The TEV is the nearest thing to a pixel shader. It has up to 16 stages. Each one [takes four inputs and calculates](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/PixelShaderGen.cpp):

```text
result = d + (a × (1 − c) + b × c)
```

Inputs can be the texture, the vertex colour, a constant, or the previous stage's result. Start with the presets for [`GX_SetTevOp`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L2599):

| Preset | Result in the first stage |
|---|---|
| `GX_PASSCLR` | The vertex colour only |
| `GX_REPLACE` | The texture only |
| `GX_MODULATE` | Texture multiplied by vertex colour |
| `GX_DECAL` | Texture over vertex colour, using the texture's alpha |

## When the screen is black

Check these in order:

1. `VIDEO_SetBlack(false)` and [`VIDEO_Flush()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/video.h#L72) were called.
2. `GX_CopyDisp` runs every frame, into the picture the television is showing.
3. Culling is off while you test. In GX, clockwise triangles face the viewer. OpenGL's default is the opposite, so imported models often vanish.
4. `GX_SetNumChans(1)` is set if you use vertex colours. The default is 0.
5. The object is in front of the camera. After the view matrix, that means a negative Z.
6. Depth and colour writing are on when you copy. The copy also clears the EFB, and [the clear obeys those settings](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/BPStructs.cpp). Call `GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE)` and `GX_SetColorUpdate(GX_TRUE)` just before it.

If the picture is there but wrong or flickering, suspect the [cache rules](memory.md).

## Going faster

For shapes that do not change, record the commands once as a **display list** and replay it with a single call. Sending fewer bytes per vertex helps too: a position made of three 16-bit integers is half the size of three floats. [Performance](../making/performance.md) covers what to measure before you change anything.

## Sources

- libogc2: [gx.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h), [gx.c](https://github.com/extremscorner/libogc2/blob/master/libogc/gx.c), [gu.c](https://github.com/extremscorner/libogc2/blob/master/libogc/gu.c)
- [devkitPro GameCube examples](https://github.com/devkitPro/gamecube-examples/tree/master/graphics/gx)
- Dolphin: [TEV equation](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/PixelShaderGen.cpp) and [the clear on copy](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/BPStructs.cpp)
- [Yet Another GameCube Documentation](https://www.gc-forever.com/yagcd/)
