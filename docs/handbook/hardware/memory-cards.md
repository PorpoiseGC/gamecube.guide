# Memory cards

This page explains how to save data to a GameCube memory card, how to do it without damaging anything, and how the card and its save files are laid out. Read it before you write a game that saves or a tool that copies saves.

## What a memory card is

A memory card is flash memory with a very small file system. It is divided into **blocks** of 8,192 bytes. Five blocks are used for bookkeeping, and the rest hold up to 127 files.

Cards are named after the blocks you can use:

| Name | Size |
|---|---|
| 59 | 512 KB |
| 123 | 1 MB |
| 251 | 2 MB |
| 507 | 4 MB |
| 1019 | 8 MB |
| 2043 | 16 MB |

Nintendo sold the 59, 251 and 1019 sizes.

Flash memory can only be erased in whole **sectors**, so changing one byte means erasing and writing a sector again. A sector is usually 8,192 bytes, but the library allows for larger ones. Always ask.

## Saving a file

The CARD library in [libogc](https://github.com/devkitPro/libogc) does the hard parts, including [unlocking official cards](https://github.com/extremscorner/libogc2/blob/master/libogc/card.c). This function writes one sector to a file, and creates the file if it is not there.

```c
#include <gccore.h>
#include <string.h>

#define SAVE_SIZE 8192

static u8 work[CARD_WORKAREA] ATTRIBUTE_ALIGN(32);
static u8 sector_data[SAVE_SIZE] ATTRIBUTE_ALIGN(32);

s32 save_game(const void *data, u32 length) {
    s32 result, card_size, sector_size;
    card_file file;

    if (length > SAVE_SIZE) return CARD_ERROR_FATAL_ERROR;
    memset(sector_data, 0, sizeof sector_data);
    memcpy(sector_data, data, length);

    do {
        result = CARD_ProbeEx(CARD_SLOTA, &card_size, &sector_size);
        if (result == CARD_ERROR_BUSY) VIDEO_WaitVSync();
    } while (result == CARD_ERROR_BUSY);
    if (result < 0) return result;
    if (sector_size != SAVE_SIZE) return CARD_ERROR_FATAL_ERROR;

    result = CARD_Mount(CARD_SLOTA, work, NULL);
    if (result < 0) return result;

    result = CARD_Open(CARD_SLOTA, "mysave", &file);
    if (result == CARD_ERROR_NOFILE)
        result = CARD_Create(CARD_SLOTA, "mysave", SAVE_SIZE, &file);
    if (result >= 0) {
        result = CARD_Write(&file, sector_data, SAVE_SIZE, 0);
        CARD_Close(&file);
    }

    CARD_Unmount(CARD_SLOTA);
    return result;
}
```

Call `CARD_Init("GAME", "00")` once first, with a four-character game code and a two-character maker code of your own. A file is identified by those two codes and its name together.

This example leaves two things to you: supporting other sector sizes, and giving the save a picture and a title.

The rules behind it:

- Write whole sectors, starting at a multiple of the sector size.
- Read in multiples of 512 bytes.
- Align the buffers and the work area to 32 bytes. The library handles the [cache](memory.md) for reads and writes.
- Keep the work area untouched while the card is mounted.
- A file cannot grow. Choose its size when you create it.

## Handling errors

| Error | Meaning | What to do |
|---|---|---|
| `CARD_ERROR_BUSY` | The card is still settling | Try again next frame |
| `CARD_ERROR_NOCARD` | The slot is empty | Ask for a card |
| `CARD_ERROR_WRONGDEVICE` | Something else is there, such as an SD adapter | Offer the other slot |
| `CARD_ERROR_INSSPACE` | Not enough free blocks | Say how many are needed |
| `CARD_ERROR_BROKEN` | The file system is damaged | Offer to format, after a clear warning |
| `CARD_ERROR_ENCODING` | The card was formatted for another region's text | Explain, and do not format without asking |

> [!CAUTION]
> Never format a card without asking. Someone's saves may be twenty years old and impossible to replace.

## Being careful with saves

Writing is slow. [Dolphin models it](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/EXI/EXI_DeviceMemoryCard.cpp) at about 96 KB a second, and erasing takes time too. Show a message asking people not to remove the card or turn off the console.

The card protects its own bookkeeping by keeping two copies and writing them in turn. If power is lost, one copy is still good. It does **not** protect the contents of your file. If the card is pulled out while you overwrite a save, that save can be ruined.

To be safe, do what the card does. Keep two copies of your data in the file, in separate sectors, each with a counter and a checksum. Write to the older one. When you load, use the newest one whose checksum is right.

## How the card is laid out

| Block | Contents |
|---|---|
| 0 | Header: serial number, format time, size and text encoding |
| 1 and 2 | Directory, two copies |
| 3 and 4 | Block table, two copies |
| 5 onwards | File data |

[The directory has 127 entries](https://www.gc-forever.com/yagcd/chap12.html) of 64 bytes. Each holds the game and maker codes, the file name, the time it was changed, its first block and its length.

[The block table says](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/GCMemcard/GCMemcard.h) which block follows each one, so a file can be scattered over the card. Follow the chain, and do not assume the blocks are in order. The table's first entry is for block **5**, not block 0. Forgetting that is an easy mistake in a new tool.

Some games lock a save to the card it was made on, using the serial number in the header. Copying that file to another card does not work, but an image of the whole card keeps it valid.

## Pictures and titles

The system menu shows each save with two lines of text of up to 32 characters each, an optional 96×32 banner, and an icon of 32×32 with up to eight frames. All of these are stored inside your file. You tell the card where they are with [`CARD_GetStatus`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/card.h#L508) and [`CARD_SetStatus`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/card.h#L519). The pictures are stored in tiles, like [textures](textures.md).

> [!NOTE]
> In both libogc and [libogc2](https://github.com/extremscorner/libogc2), the macro [`CARD_SetIconSpeed`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/card.h#L201) builds its value from the wrong field. Set `icon_speed` in the `card_stat` structure yourself. A frame with a speed of 0 counts as missing.

## Save files on a computer

| File | What it is |
|---|---|
| `.gci` | One save: its 64-byte directory entry, then its blocks |
| `.gcs`, `.sav` | One save with an extra header, from GameShark and Datel products |
| `.raw`, `.gcp` | An image of the whole card |

A `.gci` [is always 64 bytes plus a multiple of 8,192](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/GCMemcard/GCMemcardUtils.cpp), which makes a quick check. [GCMM](https://github.com/suloku/gcmm) is a common homebrew program for copying saves between a card and an SD card.

## Cards that hold an SD card

Some modern cards, such as MemCard PRO GC and [FlipperMCE](https://github.com/FlipperMCE/firmware), act as a memory card but store everything on an SD card inside. A program can tell them which game is running, and they switch to a separate virtual card for it. For ordinary saving, treat them like any other card.

## Test on real cards

Dolphin's card starts unlocked, so the unlock step that official cards need is never tested there. Before you share a program that saves, try it on a console with a small official card and a large third-party one. See [sharing your work](../scene/sharing.md).

## Sources

- libogc2: [card.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/card.h) and [card.c](https://github.com/extremscorner/libogc2/blob/master/libogc/card.c)
- Dolphin: [card format](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/GCMemcard/GCMemcard.h), [save files](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/GCMemcard/GCMemcardUtils.cpp), [card emulation](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/EXI/EXI_DeviceMemoryCard.cpp)
- Yet Another GameCube Documentation: [chapter 10, external devices](https://www.gc-forever.com/yagcd/chap10.html) and [chapter 12, memory card format](https://www.gc-forever.com/yagcd/chap12.html)
- [GCMM](https://github.com/suloku/gcmm)
- [FlipperMCE firmware](https://github.com/FlipperMCE/firmware)
