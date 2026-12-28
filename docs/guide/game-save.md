# Start from a game save

Use a Wii to put a special save on a GameCube memory card. After that, the GameCube can start homebrew from the game, with no changes to the console.

> [!NOTE]
> **Tried:** a North American Melee disc marked DOL-GALE-0-02, a Wii, and a GameCube, with a small test program. **Not tried by us yet:** starting [Swiss](https://github.com/emukidid/swiss-gc) this way on a real console, and other games.

## What you need

- A Wii with GameCube ports
- A GameCube memory card. 59 blocks is enough if the GameCube will have its own SD card. Otherwise you need 251 blocks or more
- An SD card for the Wii, formatted as FAT32
- The game disc. For Melee, read the code on the shiny side, near the middle. The save has to match it exactly

## 1. Prepare the Wii's card

Open the [card tool for a Wii](/card/?card=wii) and answer its questions. It asks you to [download the Melee save](https://github.com/GameCubeHomebrew/GameSave-Exploits) from its author, and puts everything in the right place.

## 2. Get the Wii ready

If the Wii already has the [Homebrew Channel](https://wiibrew.org/wiki/Homebrew_Channel), go to step 3.

If not, the card tool adds what installs it. Follow [wii.hacks.guide](https://wii.hacks.guide/) for each screen.

> [!WARNING]
> Make a backup of the Wii with [BootMii](https://wiibrew.org/wiki/BootMii) as soon as you can. If something goes wrong later, that backup can save the console. It contains keys that belong to your Wii, so never share it.

## 3. Write the memory card

1. Put the memory card in the Wii's Slot A, and start [**GCMM**](https://github.com/suloku/gcmm) from the Homebrew Channel.
2. **Back up the whole memory card first.** Press B and Minus on a Wii Remote, or L and Y on a GameCube controller.
3. Press Plus, or X on a GameCube controller, to restore.
4. Restore the save for your game. It replaces any save you have for that game.
5. Restore **one** boot file: `gekkoboot_memcard.gci` if the GameCube has its own SD card, or `swiss_boot.gci` if not.

Do not use Restore All. All boot files are called `boot.dol` once they are on the memory card, so only one fits.

## 4. Start it on the GameCube

1. Put the memory card in Slot A. If you have an SD adapter for a memory card slot, it goes in Slot B.
2. Start Melee, and go to **VS. Mode**, then **Name Entry**.
3. Swiss appears. The first time, it opens its settings: choose **Save & Exit** by pressing B, then left, then A.

You do this each time you turn the console on.

## With another game

Each game has its own save and its own moment when it works. [This list](https://github.com/GameCubeHomebrew/GameSave-Exploits) links to them. In the card tool, choose "Another game with a save exploit".
