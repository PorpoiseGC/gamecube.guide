# A short history

People have been writing their own GameCube software since 2003. This page tells how they first got in, what changed over the years, and how the tools you use today came about.

Software made by hobbyists for a console is called homebrew. The GameCube was never meant to run any, so the story starts with finding a way in.

## 2003 to 2006: getting in

The GameCube went on sale in Japan on 14 September 2001.

An early way in was a game. Phantasy Star Online could download code over the network adapter, and in June 2003 a program appeared that used this to send your own code instead. Other loaders followed that October.

The next step was the console's built-in start-up program, known as the IPL. In October 2003 tmbinc published the first notes on replacing it, and at the end of 2004 a version for flash memory. An early preview of Linux for the GameCube came out in between.

In January 2005 SDLoad by Costis made it possible to start programs from an SD card. In February came GCOS, short for GameCube Operating System: a menu program that grew out of tmbinc's code and gained about 15 contributors over its life. Add-on chips for the console, called modchips, went on sale in the same period.

Libraries grew alongside. libogc carries the names of Michael Wiedenbauer and Dave Murphy, with dates from 2004. It gave people a way to write programs without Nintendo's own development kit.

## 2007 to 2014: Swiss arrives

The Wii came out at the end of 2006 and could run GameCube games, and much of the attention moved there.

GameCube work went on. The GC-Forever site was created in March 2010 and still hosts a large wiki. On 1 February 2011 the first version of Swiss was released. It was the successor to GCOS, written again from scratch with a few small parts carried over. Swiss browses storage devices and starts programs, and it is still updated today.

## 2015 to 2021: SD cards become normal

Swiss moved to GitHub in 2015, and more projects were shared there in the open.

New hardware made storage easier. SD2SP2 is a small board that puts a microSD card in a port under the console. GC Loader replaces the disc drive with an SD card. In 2017 came iplboot, a small program that starts others from an SD card. It is now called gekkoboot.

In December 2019 libogc2 began as a separate line of libogc, with support for more of this new hardware.

## 2022 to 2025: small, cheap chips

PicoBoot appeared in June 2022. It uses a Raspberry Pi Pico, a very cheap microcontroller board, to start homebrew as soon as the console is switched on. Its design is open, so anyone can build one. KunaiGC followed in 2023, and in 2025 PicoLoader, which uses the same kind of chip but connects between the disc drive and the main board.

Network adapters had become rare and expensive. ETH2GC, released in March 2024, showed how to use common Ethernet boards instead.

In May 2025 Mario Party 4 was reported as the first GameCube game to be fully decompiled, which means that people had written source code that builds into the same program as the original. Other games have been finished since.

## 2026: more new software

libogc 3.0 came out in January 2026 with a new foundation for threads and interrupts. It also added the standard network functions that programmers know from other systems.

Dolphin Depot, an app store that runs on the console itself, opened to everyone in November 2026. Its public list held 86 programs near the end of December, from games and emulators to music players and network tools.

## Timeline

| Date | Event |
| --- | --- |
| September 2001 | The GameCube goes on sale in Japan |
| June 2003 | First code loader through Phantasy Star Online |
| October 2003 | First public notes on replacing the start-up program |
| January 2004 | Preview of Linux for GameCube |
| January 2005 | SDLoad starts programs from an SD card |
| February 2005 | GCOS 1.0 |
| March 2010 | GC-Forever is created |
| February 2011 | First release of Swiss |
| April 2017 | First release of iplboot, now gekkoboot |
| December 2019 | libogc2 begins |
| June 2022 | First release of PicoBoot |
| May 2023 | First release of KunaiGC |
| March 2024 | First release of ETH2GC |
| May 2025 | Mario Party 4 reported as fully decompiled |
| August 2025 | First release of PicoLoader |
| January 2026 | libogc 3.0 |
| November 2026 | Dolphin Depot opens to everyone |

> [!NOTE]
> The dates up to 2011 come from a community timeline which says that most of its original sources are gone. Treat them as good but not certain. Later dates come mostly from the projects' own repositories.

[Projects](projects.md) lists what is active now.

## Sources

- [GC-Forever wiki: Timeline](https://www.gc-forever.com/wiki/index.php?title=Timeline) and [GCOS](https://www.gc-forever.com/wiki/index.php?title=GCOS)
- [libogc2 licence](https://github.com/extremscorner/libogc2/blob/master/libogc2_license.txt) and [history](https://github.com/extremscorner/libogc2/commits/master)
- Releases of [gekkoboot](https://github.com/redolution/gekkoboot/releases), [PicoBoot](https://github.com/webhdx/PicoBoot/releases), [KunaiGC](https://github.com/KunaiGC/KunaiGC/releases), [ETH2GC](https://github.com/webhdx/ETH2GC/releases), [PicoLoader](https://github.com/makeo/PicoLoader/releases) and [libogc](https://github.com/devkitPro/libogc/releases)
- [Swiss](https://github.com/emukidid/swiss-gc), [SD2SP2](https://github.com/Extrems/SD2SP2) and [GC Loader](https://github.com/danielkraak/GC-Loader)
- [TechSpot on Mario Party 4](https://www.techspot.com/news/107905-modders-use-reverse-engineering-bring-mario-party-4.html)
- [TechEBlog on Dolphin Depot](https://www.techeblog.com/dolphin-depot-homebrew-app-store-nintendo-gamecube/) and [the Dolphin Depot registry](https://github.com/DolphinDepot/registry)
