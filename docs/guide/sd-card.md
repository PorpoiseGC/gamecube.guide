# The SD card

The SD card holds Swiss and every program you add later. Swiss is a file browser for the GameCube: it shows what is on the card and starts what you pick.

## The easy way

Use our [card tool](/card/). It asks what you have, shows the files it will write, and puts them on the card. It works in Chrome and Edge on a computer. In other browsers it gives you a ZIP to unpack.

It does not delete anything on the card. If it has to replace a file, it keeps the old one.

<!-- video: card -->

## By hand

1. Format the card as [FAT32](https://en.wikipedia.org/wiki/File_Allocation_Table#FAT32) or exFAT, if it is not already. **This erases it.** [How to do that](/card/#format).
2. Download [ipl.dol](/files/swiss/ipl.dol). That is [Swiss](https://github.com/emukidid/swiss-gc), under the name the starters look for. Put it at the top of the card, not in a folder.
3. Make a folder called `swiss`, and inside it one called `patches`. Put [apploader.img](/files/swiss/apploader.img) there. It lets a game return to Swiss.
4. Eject the card before you pull it out.

## Where it plugs in

| Adapter | Where | Notes |
|---|---|---|
| GC2SD, [SD Gecko](https://www.gc-forever.com/wiki/index.php?title=SDGecko) and similar | A memory card slot | Use Slot B. Many save routes need Slot A for the memory card |
| [SD2SP2](https://github.com/Extrems/SD2SP2) | Serial Port 2, under the console | Leaves both memory card slots free. DOL-001 only |
| [SD2SP1](https://github.com/silverstee1/SD2SP1) | Serial Port 1, under the console | For any console. Needs a recent Swiss |

Laser Bear sells a [ready-made SD2SP2](https://www.laserbear.net/discount/LUKETOWERS?dt_id=3888474&redirect=/products/gamecube-sd2sp2-v2-0-sd-card-adapter-for-serial-port-2). That link takes 5% off your order and pays Luke, who makes this site, a commission. [See how to fit it in 3D](/explore/install/sd2sp2/).

Turn the console off before you add or remove an adapter. The same card works in any of them.

## Keep Swiss up to date

New versions fix problems with particular games and adapters. To update, run the card tool again: it replaces `ipl.dol` and keeps your settings, which Swiss stores in other files. Swiss's own news is on [its releases page](https://github.com/emukidid/swiss-gc/releases).
