# Structuring a game

This page gives a simple way to organise a GameCube game or tool: one clear frame, scenes that change at one point, memory that is given back all at once, and rules kept apart from the hardware.

None of this is required, and a small program can live in one file. These patterns help when it grows. Several of them can be seen in released games whose code has been studied in [public decompilation projects](https://github.com/doldecomp), which rebuild readable source from a finished game.

## One frame, in a fixed order

Do the same things in the same order for every picture:

```c
while (SYS_MainLoop()) {
	scene_apply();        // change scene, if one was asked for
	PAD_ScanPads();       // read the controllers
	scene_update();       // decide what happens
	scene_draw();         // draw the result
	VIDEO_WaitVSync();    // wait for the next picture
}
```

You can then read the whole frame from top to bottom, and measure each step. The `scene_` functions are yours, and the next section shows them.

Keep deciding and drawing apart. If `draw` never changes the game, you can pause by skipping `update`, or draw twice for a split screen.

## Scenes

A scene is one part of the program, such as the title, the menu or a level. Describe each with four functions:

```c
typedef struct {
	void (*enter)(void);
	void (*update)(void);
	void (*draw)(void);
	void (*leave)(void);
} Scene;
```

Code can ask for another scene at any time, but the change happens only at the start of a frame:

```c
static const Scene *current, *requested;

void scene_request(const Scene *next) { requested = next; }

void scene_apply(void)
{
	if (requested == NULL)
		return;
	if (current != NULL)
		current->leave();
	current = requested;
	requested = NULL;
	current->enter();
}

void scene_update(void) { current->update(); }
void scene_draw(void)   { current->draw(); }
```

Nothing is then removed while other code still uses it. The old scene also leaves before the new one arrives, so the two never need memory at the same time. Request the first scene before the loop starts.

[Super Monkey Ball works in a similar way](https://github.com/camthesaxman/smb-decomp/blob/HEAD/src/mode.c): code sets a requested mode, and one function applies it.

## Give memory back all at once

The console has 24 MB of main memory, and no other program will tidy up after you. Instead of freeing each picture and sound, note how much was used when a scene began, and [go back to that point when it ends](https://en.wikipedia.org/wiki/Region-based_memory_management):

```c
static uint8_t memory[4 * 1024 * 1024] __attribute__((aligned(32)));
static size_t used;

void *arena_alloc(size_t size)
{
	size = (size + 31) & ~(size_t)31;      // keep every block on a 32-byte boundary
	if (size > sizeof memory - used)
		return NULL;
	void *block = memory + used;
	used += size;
	return block;
}

size_t arena_mark(void)          { return used; }
void arena_return(size_t mark)   { used = mark; }
```

Mark in `enter`, and return to the mark in `leave`. This also works for a pause menu on top of a game. The 32-byte boundary matters because the graphics and audio hardware need it. See [Memory](../hardware/memory.md).

> [!WARNING]
> Before you give memory back, call [`GX_DrawDone`](https://github.com/extremscorner/libogc2/blob/dfcb7e49de75c9dd3dd25a3d59a50e86ef437f9c/include/ogc/gx.h#L1774) and stop any sound that uses it. The hardware may still be reading.

## Lists of things

For enemies, bullets or particles, a fixed array is often enough:

- Decide the largest number you allow.
- Creating one takes a free place in the array.
- Removing one marks its place as free.

Memory use then never grows during play. Write down the order in which the groups are updated. Super Monkey Ball has [one table that names 21 systems](https://github.com/camthesaxman/smb-decomp/blob/HEAD/src/event.c), such as the ball, the stage, the camera and the sound, each with functions to start, run and stop it.

## Draw in layers

Keep the drawing order in one place:

1. Solid things.
2. See-through things, from far to near.
3. Text and menus.

See-through things come later because they mix with what is already there.

## Loading

Reading from an SD card or disc takes many frames. Start with a loading screen, which is simple and honest. Later you can move the reading to a second thread, so that the picture keeps moving. Let only that thread read files, and let the rest of the program ask whether a file is ready.

Convert pictures and sounds on your computer when you build, not on the console when it runs.

## Keep the rules away from the hardware

Put scores, movement, collisions and file formats in files that do not include `gccore.h`. Give them plain numbers and structures, not controller calls.

You can then compile those files with your computer's own compiler and test them in a second. The scene and arena code on this page has no console code in it, and it was checked that way as well as built for the console.

If your rules take their input as a small structure, you can also record it and play it back, for replays or for tests. Use a fixed starting number for your random numbers when you do.

## Learn from released games

Public decompilations show how finished games solved these problems. Read them for ideas, then write your own version. Do not copy code from them: the game still belongs to its publisher, whatever licence the project puts on its own work.

## Sources

- [Super Monkey Ball decompilation](https://github.com/camthesaxman/smb-decomp): [modes](https://github.com/camthesaxman/smb-decomp/blob/HEAD/src/mode.c), [table of systems](https://github.com/camthesaxman/smb-decomp/blob/HEAD/src/event.c)
- [Mario Party 4 decompilation](https://github.com/mariopartyrd/marioparty4): [main loop](https://github.com/mariopartyrd/marioparty4/blob/HEAD/src/game/main.c), [memory](https://github.com/mariopartyrd/marioparty4/blob/HEAD/src/game/memory.c)
- [Super Smash Bros. Melee decompilation](https://github.com/doldecomp/melee): [scene loop](https://github.com/doldecomp/melee/blob/HEAD/src/melee/gm/gmscene.c), [drawing order](https://github.com/doldecomp/melee/blob/HEAD/src/sysdolphin/baselib/displayfunc.c)
- [libogc2 gx.h](https://github.com/extremscorner/libogc2/blob/master/include/ogc/gx.h)
