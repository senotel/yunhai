# Seasonal looks

A look is chosen from the date by `js/themes.js` and drawn by `css/themes.css`. It is switched off in Settings ("Festival look", shown on the days of a festival), and its movement also stops with "Reduce motion", with the system's reduced-motion setting, and inside lessons.

## What a look may change

- one greeting line beside the app's name, Chinese first (`--gz`, `--ge`)
- a fine accent: the greeting and a hairline round the stop you are on (`--fest`)
- a faint light on the wall (`--glow`)
- one slow movement in the upper part of the wall

The glass stays colourless, content stays as it is, and no pictures are added.

## The looks and their dates

| Look | Dates | Movement |
|---|---|---|
| New Year | 24 December to 3 January, every year | points of light rising |
| Spring Festival | 20 Jan to 19 Feb 2027; 10 Jan to 8 Feb 2028 | gold flecks falling |
| Lantern Festival | 20 and 21 Feb 2027; 9 and 10 Feb 2028 | one warm light breathing |
| Qingming | 4 to 6 Apr 2027; 3 to 5 Apr 2028 | fine rain |
| Dragon Boat | 7 to 9 Jun 2027; 26 to 28 May 2028 | slow water |
| Qixi | 7 and 8 Aug 2027; 25 and 26 Aug 2028 | stars, twinkling |
| Mid-Autumn | 13 to 15 Sep 2027; 1 to 3 Oct 2028 | moonlight breathing |
| National Day | 1 to 7 October, every year | none |
| Spring, summer, autumn, winter | March to May, June to August, September to November, December to February | winter only: slow snow |

The first match in that order wins, so a festival sits on top of its season, and in 2028 Mid-Autumn takes 1 to 3 October from National Day.

Festival days used: Spring Festival 6 Feb 2027 and 26 Jan 2028; Lantern 20 Feb 2027 and 9 Feb 2028; Qingming 5 Apr 2027 and 4 Apr 2028; Dragon Boat 9 Jun 2027 and 28 May 2028; Qixi 8 Aug 2027 and 26 Aug 2028; Mid-Autumn 15 Sep 2027 and 3 Oct 2028.

How they were checked (24 December 2026): the lunar dates were compared with the Chinese calendar built into Node (ICU). All agree except Spring Festival 2027, where ICU gives 7 February: the new moon falls a few minutes before midnight Beijing time on 6 February, and the official calendar puts the festival on the 6th. This was not confirmed against an outside source, and Qingming was not machine-checked at all. Check both before the dates arrive. Lunar dates for 2029 and later must be added to the list in `js/themes.js`; until then those festivals are not shown.

## Seeing a look

Add `?season=springfestival` (or any name from `js/themes.js`) or `?date=2027-09-15` to the address.

## Adding one

Add a line to `LOOKS` in `js/themes.js` (name, label, date ranges) and a block in `css/themes.css` that sets `--fest`, `--glow`, the greeting (`--gz` Chinese, `--ge` English; phones under 380 px show the Chinese alone) and, if wanted, one animation on `.wall::after`. Keep text contrast at 4.5:1 or better in both themes.
