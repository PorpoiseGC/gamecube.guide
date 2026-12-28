# Textures

This page explains how to get a picture onto a GameCube triangle: which format to choose, how to convert an image, how to load it, and why a texture sometimes shows noise or the wrong picture.

## What is different here

A **texture** is a picture stretched over a triangle. One of its pixels is called a **texel**.

GameCube textures are not stored as rows of pixels. The picture is cut into [small **tiles**](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/TextureDecoder_Common.cpp), usually 32 bytes each, and stored one tile after another. This suits the hardware, because neighbouring texels end up close together in memory. It also means you cannot hand it a decoded PNG. You convert images first, normally on your own computer when you build.

## The usual way

[`gxtexconv`](https://github.com/extremscorner/gamecube-tools/tree/master/gxtool) is the converter that comes with the GameCube tools. Put the picture in your project's `textures` folder with a small text file, `textures.scf`:

```text
<filepath="art.png" id="art" colfmt=5 />
```

`colfmt` is the format number from the table below. With the [standard example makefile](https://github.com/devkitPro/gamecube-examples/tree/master/graphics/gx/gxSprites), the build then produces `textures.tpl`, holding the picture, and `textures.h`, holding the name `art`. Load it once at start-up:

```c
#include <gccore.h>
#include "textures_tpl.h"
#include "textures.h"

static TPLFile file;
static GXTexObj picture;

void load_art(void) {
    TPL_OpenTPLFromMemory(&file, (void *)textures_tpl, textures_tpl_size);
    TPL_GetTexture(&file, art, &picture);
    GX_InvalidateTexAll();
}

void use_art(void) {
    GX_LoadTexObj(&picture, GX_TEXMAP0);
}
```

`GX_TEXMAP0` is the first of eight texture slots. To see the picture, your vertices need texture coordinates, and the colour stage must use the texture. See [graphics](graphics.md).

> [!TIP]
> Make images a multiple of 4 pixels wide and tall. `gxtexconv` stretches other sizes to fit, which blurs them slightly.

## Choosing a format

| Format | Number | Bits per texel | Good for |
|---|---|---|---|
| `GX_TF_I4` | 0 | 4 | Fonts and masks in one colour |
| `GX_TF_I8` | 1 | 8 | Smooth masks |
| `GX_TF_IA4` | 2 | 8 | Grey icons with transparency |
| `GX_TF_IA8` | 3 | 16 | The same, better quality |
| `GX_TF_RGB565` | 4 | 16 | Photographs without transparency |
| `GX_TF_RGB5A3` | 5 | 16 | Most sprites |
| `GX_TF_RGBA8` | 6 | 32 | Gradients and soft edges |
| `GX_TF_CI4` | 8 | 4 | Pixel art, up to 16 colours |
| `GX_TF_CI8` | 9 | 8 | Pixel art, up to 256 colours |
| `GX_TF_CMPR` | 14 | 4 | Large pictures, compressed |

There is one more, `GX_TF_CI14`, which `gxtexconv` does not make.

If you are unsure, start with `RGB5A3`. Each texel is either solid with 5 bits per colour, or partly transparent with 4 bits per colour and 3 bits of transparency. It takes half the space of `RGBA8`.

`I4` and `I8` use the brightness as the transparency too. White letters on black become white letters on nothing, and you can tint them with the vertex colour.

## Size and limits

| Picture | 4-bit | 8-bit | 16-bit | 32-bit |
|---|---|---|---|---|
| 64×64 | 2 KB | 4 KB | 8 KB | 16 KB |
| 256×256 | 32 KB | 64 KB | 128 KB | 256 KB |
| 640×480 | 150 KB | 300 KB | 600 KB | 1,200 KB |

- The largest texture is 1024×1024.
- Textures that repeat or mirror, and textures with mipmaps, need a width and height that are powers of two. Other textures can be any size if you use `GX_CLAMP`.
- [`GX_GetTexBufferSize`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L4257) calculates the exact size for you.

## Making a texture in code

If your program creates the texels itself, they must already be in tile order. Then:

```c
#include <gccore.h>

void use_my_texels(GXTexObj *tex, void *texels, u16 width, u16 height) {
    u32 size = GX_GetTexBufferSize(width, height, GX_TF_RGB5A3, GX_FALSE, 0);
    DCFlushRange(texels, size);        /* CPU cache to main memory */
    GX_InvalidateTexAll();             /* forget old texels in the graphics chip */
    GX_InitTexObj(tex, texels, width, height, GX_TF_RGB5A3,
                  GX_CLAMP, GX_CLAMP, GX_FALSE);
    GX_LoadTexObj(tex, GX_TEXMAP0);
}
```

The data must be aligned to 32 bytes. If it is not, the hardware ignores the low part of the address and draws a shifted picture, with no error.

There are two caches in the way, so there are two calls. [`DCFlushRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L123) deals with the CPU's cache. [`GX_InvalidateTexAll`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L4277) deals with the 1 MB of texture memory inside the graphics chip. You need the second one whenever the contents at an address change, including when you reuse a freed buffer.

Do not overwrite or free a texture until [`GX_DrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1774) has returned. The graphics chip may still be reading it.

## Mipmaps

[**Mipmaps**](https://en.wikipedia.org/wiki/Mipmap) are smaller copies of a texture, used when it is far away. They reduce shimmering and usually make drawing faster.

> [!NOTE]
> Passing `GX_TRUE` to [`GX_InitTexObj`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L4361) is not enough. The highest level stays at 0, so only the full-size picture is used, until you set it with [`GX_InitTexObjLOD`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L4668).

## Drawing into a texture

You can draw something, then use the result as a texture for blur, mirrors or a screen within the scene. Draw it first, copy it out with [`GX_SetTexCopySrc`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3799), [`GX_SetTexCopyDst`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3815) and [`GX_CopyTex`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3841), then draw the real scene. Call [`GX_PixModeSync`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L3855) and `GX_InvalidateTexAll` before you use the copy.

Turn off the copy filter for this with `GX_SetCopyFilter(GX_FALSE, NULL, GX_FALSE, NULL)`, or the texture is blurred vertically. Set it back before the copy to the screen.

## What went wrong?

| You see | Likely cause |
|---|---|
| Speckled noise in small blocks | `DCFlushRange` is missing |
| The previous picture | `GX_InvalidateTexAll` is missing |
| Small shuffled squares | The texels are in rows, not tiles |
| Right shapes, wrong colours | Wrong format number, or wrong byte order |
| Shifted by a few texels | The data is not aligned to 32 bytes |
| Fine in [Dolphin](https://dolphin-emu.org), noisy on a console | A cache call is missing |

These follow from how the hardware works. They are places to look first, not certain answers.

## Sources

- libogc2: [gx.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h), [gx.c](https://github.com/extremscorner/libogc2/blob/master/libogc/gx.c), [tpl.c](https://github.com/extremscorner/libogc2/blob/master/libogc/tpl.c)
- [gxtexconv source](https://github.com/extremscorner/gamecube-tools/tree/master/gxtool)
- [gxSprites example](https://github.com/devkitPro/gamecube-examples/tree/master/graphics/gx/gxSprites)
- [Dolphin: texture decoder](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/VideoCommon/TextureDecoder_Common.cpp)
- [Yet Another GameCube Documentation](https://www.gc-forever.com/yagcd/)
