# Sound

This page explains how a GameCube program makes sound: filling small buffers in time, choosing a library so you do not have to, and why the console's 48 kHz is not quite 48,000.

## How sound gets out

Sound is a long list of numbers called **samples**. For CD-like quality you need about 48,000 a second for each of the left and right channels.

You put a few milliseconds of samples in main memory and give the address to the audio hardware. It plays them by DMA, which means it reads memory by itself while your program carries on. Before it runs out, you give it the next buffer. That repeats for as long as there is sound.

A small extra processor, the **DSP** (digital signal processor), can do the mixing, so the CPU does not have to. Sound libraries use it for you.

## Start with a library

| Library | Voices | Choose it for |
|---|---|---|
| [AESND](https://github.com/extremscorner/libogc2/blob/master/include/aesndlib.h) | 32 | Sound effects plus music. Mixes on the DSP. Part of [libogc](https://github.com/devkitPro/libogc) |
| [ASND](https://github.com/extremscorner/libogc2/blob/master/include/asndlib.h) | 16 | Simple use, with a little more delay. Part of libogc |
| MODPlay | n/a | Tracker music (`.mod`), which makes very small files |
| MP3Player | n/a | Playing an MP3 file, decoded by the CPU |
| [libansnd](https://github.com/Oaisus/libansnd) | 48 | More voices, better pitch changes, and compressed samples that the hardware decodes. Plays plain samples too, so it can take the place of AESND. Its samples go in the sound memory. Installed separately |

A **voice** is one sound playing at a time. The number is what the library allows, not what it can always manage. [libansnd's author measured](https://github.com/Oaisus/libansnd#performance-characteristics) about 18 voices when changing their pitch upwards, and about 39 without.

Only one library can control the sound output. Do not link AESND and ASND in the same program, and use the version of MODPlay made for the one you chose.

## Doing it yourself

If you already have mixed sound, for example in an emulator or a media player, send it directly.

```c
#include <gccore.h>
#include <string.h>

#define FRAMES 512

void mix(s16 *out, int frames);             /* you write this */

static s16 buffer[2][FRAMES * 2] ATTRIBUTE_ALIGN(32);
static volatile int next;

static void need_more(void) {
    next ^= 1;
    mix(buffer[next], FRAMES);
    DCStoreRange(buffer[next], sizeof buffer[next]);
    AUDIO_InitDMA((u32)buffer[next], sizeof buffer[next]);
}

void start_sound(void) {
    memset(buffer, 0, sizeof buffer);
    DCStoreRange(buffer, sizeof buffer);

    AUDIO_Init(NULL);
    AUDIO_SetDSPSampleRate(AI_SAMPLERATE_48KHZ);
    AUDIO_RegisterDMACallback(need_more);
    AUDIO_InitDMA((u32)buffer[0], sizeof buffer[0]);
    AUDIO_StartDMA();
}
```

Points to know:

- Samples are signed 16-bit, [big-endian](https://en.wikipedia.org/wiki/Endianness), in pairs. The **right** channel comes first. [This is how Dolphin treats them](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/AudioCommon/Mixer.cpp).
- Buffers are aligned to 32 bytes and a multiple of 32 bytes long. The library does not flush the cache for you, so call [`DCStoreRange`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/cache.h#L138). See [memory](memory.md).
- `need_more` is called when a buffer **starts**, not when it ends. You are always preparing the one after.
- 512 pairs last about 10.7 ms. If you are late, the old buffer plays again and you hear a buzz.
- [`AUDIO_Init`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/audio.h#L104) selects 32 kHz, so set the rate afterwards.

This example mixes inside the callback to stay short. The callback runs in an interrupt, so in a real program wake a high-priority thread and mix there.

> [!WARNING]
> Sound keeps playing from memory after your program has gone. Call [`AUDIO_StopDMA()`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/audio.h#L222) before you exit or start another program.

## 48 kHz is not 48,000

The GameCube makes its sample rate by [dividing a 54 MHz clock](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/AudioInterface.cpp), and the divider is one too small.

| Name | Real rate |
|---|---|
| 48 kHz | About 48,043 Hz |
| 32 kHz | About 32,029 Hz |

Nobody will hear the difference in pitch. But if you play sound against a video or a clock, they drift apart by about 3 seconds an hour. Follow the number of samples actually played instead of assuming a rate.

This also matters for digital video adapters. [GCVideo](https://github.com/ikorb/gcvideo) [passes the true rate on](https://github.com/ikorb/gcvideo/blob/main/Firmware/README.md), and [some displays do not cope well with it](https://www.gc-forever.com/wiki/index.php?title=Audio_quality_tests). If someone reports crackling or growing delay, ask which adapter and display they use before you look for a bug.

Choose 48 kHz unless your material is 32 kHz.

## Music from a card or disc

Do not load a whole song as samples. A minute of 48 kHz stereo takes about 11 MB, nearly half of main memory. Read it in pieces:

1. One thread reads the compressed file ahead of time.
2. A decoder turns it into samples in a ring buffer.
3. The audio callback only copies from that buffer. If it is empty, play silence.

An SD card can pause for tens of milliseconds or more. Keep at least half a second ready.

## Disc streaming

The disc drive can play a compressed track by itself, and [some games use this for music](https://www.gc-forever.com/wiki/index.php?title=Audio_Streaming). Do not use it for new programs. It needs a real drive and a specially prepared disc, so it does not work from an SD card. When a game that uses it runs from a card, the loader has to play that music in software.

## What went wrong?

| You hear | Likely cause |
|---|---|
| Crackling in tiny pieces | `DCStoreRange` is missing |
| Loud static | Samples are unsigned or little-endian |
| A short buzzing loop | The callback stopped, or was too slow |
| Left and right swapped | The right sample goes first |
| Music 1.5 times too fast or slow | 32 kHz and 48 kHz are mixed up |

> [!NOTE]
> Official memory cards need a small DSP program to unlock them, and the CARD library runs it through libogc's DSP system. If sound stops when a card is opened, suspect code that controls the DSP directly.

## Sources

- libogc2: [audio.c](https://github.com/extremscorner/libogc2/blob/master/libogc/audio.c), [AESND](https://github.com/extremscorner/libogc2/blob/master/include/aesndlib.h), [ASND](https://github.com/extremscorner/libogc2/blob/master/include/asndlib.h)
- [libansnd](https://github.com/Oaisus/libansnd)
- Dolphin: [audio interface](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/AudioInterface.cpp), [audio DMA](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/Core/HW/DSP.cpp), [mixer](https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/AudioCommon/Mixer.cpp)
- [GCVideo firmware manual](https://github.com/ikorb/gcvideo/blob/main/Firmware/README.md)
- GC-Forever wiki: [Audio quality tests](https://www.gc-forever.com/wiki/index.php?title=Audio_quality_tests) and [Audio Streaming](https://www.gc-forever.com/wiki/index.php?title=Audio_Streaming)
