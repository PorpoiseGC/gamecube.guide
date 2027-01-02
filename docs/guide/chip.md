# Start from a chip

A chip inside the console starts Swiss as soon as you press the power button. This page helps you prepare and check your work. For the fitting itself, follow the maker's own instructions.

> [!NOTE]
> We have not fitted one of these ourselves yet. The steps here come from the makers' documentation.

## The makers' instructions

- **[PicoLoader](https://github.com/makeo/PicoLoader):** [installation guide](https://makeo.github.io/PicoLoader/) and [wiki](https://github.com/makeo/PicoLoader/wiki)
- **[PicoBoot](https://github.com/webhdx/PicoBoot):** its project page has the instructions

To see the work before you pick up a screwdriver, follow the [Laser Bear PicoLoader install](/explore/install/picoloader/) in 3D, one step at a time. It is our own model and does not replace the maker's guide.

> [!IMPORTANT]
> The two are not interchangeable. A file made for one will not start on the other, even though both end in `.uf2`.

## Where to buy one

Laser Bear sells a [PicoLoader kit that needs no soldering](https://www.laserbear.net/discount/LUKETOWERS?dt_id=3888474&redirect=/products/picoloader-rev-1-4), with Swiss already on it. That link takes 5% off your whole order, or use the code `LUKETOWERS` at checkout. Luke, who makes this site, earns a commission when you buy through it. You can [see the kit and the add-ons that go with it in 3D](/explore/#mods).

## Tools

- A 4.5 mm [Gamebit screwdriver](https://en.wikipedia.org/wiki/List_of_screw_drives) for the four screws under the case. Some consoles use a Phillips screw instead.
- A Phillips screwdriver for the screws inside.
- A tray or a sheet of paper, to lay out the screws in the order they came out.
- For the soldered versions, an iron with a fine tip and thin solder.

## Before you close the case

1. Check that every ribbon cable is straight and fully in.
2. Turn the console on with the lid off and **do not touch anything inside while it is plugged in**.
3. You should see [Swiss](https://github.com/emukidid/swiss-gc), or a message from the chip.
4. Turn it off, unplug it, and put it back together.

## Put Swiss on it

There are two ways to set up either chip:

| On the chip | On the SD card | What it is like |
|---|---|---|
| Swiss itself | Your programs | It starts even without a card |
| gekkoboot, a tiny starter | Swiss, as `ipl.dol` | To update Swiss you only change a file on the card |

[Our card](sd-card.md) works with both.

If you use **[SD2SP1](https://github.com/silverstee1/SD2SP1)**, choose the first way. [gekkoboot r9.4 does not look](https://github.com/redolution/gekkoboot/releases) for a card in Serial Port 1.

Next: [run your first program](first-program.md).
