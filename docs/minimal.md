## Evidence rules for a calmer Yunhai

**How far this was verified.** Tags show how I checked each source.
- **[A]** I read the page itself (Apple).
- **[B]** nngroup, uxmatters and the paper PDFs are blocked here. I confirmed the number only in search results quoting the abstract or article.

App figures come from the frozen copy: 390x800, learner with progress, first screen, tab bar included.

| Tab | Visible words | Controls | Boxed surfaces |
|---|---|---|---|
| Learn | 32 | 22 | 31 |
| Discover | 36 | 19 | 16 |
| Cloud | 24 | 12 | 12 |
| Progress | 126* | 68 | 6 |
| Me | 53 | 22 | 9 |

*Counts text fragments of the Chinese message.

**The clutter is boxes and competing signals, not words.**

### Rules, most important first

1. **One prominent button per page, two at most.** Apple: "one or two per view"; more "increases cognitive load". [A] [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
   - Learn stacks three pills: `.btn.main.tohere`, `.btn.dayslip` (Review 6) and `.mnt-b` (1 minute). Keep the first. Move "1 minute" inside Review's choice sheet and make Review quieter.
   - Me has no main action. Make `.navc` (HSK Navigator) the one prominent item and "Add a date" a plain row.

2. **Badges only for critical information.** Apple: reserve them "so you don't dilute their impact". [A] [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
   - Every tab shows red 6, red 1 and a gold glowing Progress icon beside the crimson selected tab.
   - The 6 also sits in Learn's Review pill and Cloud's button. The 1 repeats on "See them".
   - Keep Cloud's 6. Remove the gold glow, gold label and Progress badge; the milestone card already says it.

3. **Low complexity plus a familiar layout looks best, judged within 50 ms.** The study used 119 website screenshots; complexity mattered more than familiarity. [B] [Tuch 2012](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/)
   - A second study (450 sites, 548 raters) explained about half the variance in appeal and found complexity mattered more than color. [B] [Reinecke 2013](https://dash.harvard.edu/entities/publication/73120378-cc85-6bd4-e053-0100007fdf3b)
   - Remove elements before adjusting colors. Keep the standard tab bar and top title.

4. **On phones the effect is real but smaller.** Automatic layout measures explained up to 32% of app appeal, versus 49% for web pages. [B] [Miniukovich 2015](https://iris.unitn.it/handle/11572/101623)
   - A 30-person thesis over 84 screens found that more elements and more colors looked worse, and larger targets were found faster. [B, thesis] [Aalto](https://aaltodoc.aalto.fi/items/efaf3349-9703-4c59-b475-e91db28bdf6b)
   - Suggested goal, not a research number: at most 12 surfaces per screen.

5. **Group with space first; add a box only if the group is unclear without it.** Borders overpower nearness, so each one costs attention. [B] [NN/g](https://www.nngroup.com/articles/common-region/)
   - Cloud's `ul.nodes.clook` is a stack of separate bordered cards. Make it one glass panel with hairlines, or bare rows.
   - Me: remove the box around medals (`section.card.mwrap`).

6. **Show the few, tuck the rest, two levels at most.** Beyond two, people get lost. [B] [NN/g](https://www.nngroup.com/articles/progressive-disclosure/) Apple also recommends disclosure for cleaner layouts. [A] [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
   - Me shows 0 of 96 medals as rows of gray circles. Show the current unit and one "All medals" row.
   - Discover offers search, topic chips, a hero and Courses. Show the chips only once search is tapped.

7. **Hiding main navigation is costly.** It cut discoverability almost in half; on desktop, hidden menus were used in 27% of cases against 48% for visible ones. [B] [NN/g](https://www.nngroup.com/articles/hamburger-menus/)
   - Keep all five labeled tabs. Tuck content, never tabs.

8. **Never make a gesture the only route.** In a 28-person iOS study, swipe-revealed controls were unevenly known because nothing signals them. [B] [Swhidgets](https://hal.archives-ouvertes.fr/hal-02293836)
   - Give every hold, slide or drag a visible tap alternative.

9. **Main action low, but off the edge.** Of 1,333 people observed, 49% held the phone in one hand. [B] [Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) Touch accuracy is about 7 mm mid-screen and 12 mm in corners. [B] [Part 3](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php)
   - Learn (y 598) and Discover (y 494) are well placed.
   - Cloud's button (y 319) is acceptable.
   - Corners suit rare actions only: bell, settings, saved.

10. **Targets: at least 44x44.** [A] [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) A thumb study recommends 9.2 mm for single taps and 9.6 mm for repeated ones. [B] [Parhi 2006](https://dx.doi.org/10.1145/1152215.1152260)
    - Progress has 62 undersized controls, mostly 33 px words in the message (`section.fmg`). Make the whole message one tap that opens a reading view; look up words there.

11. **People read about 20% of a page's words.** [B] [NN/g](https://www.nngroup.com/articles/how-little-do-users-read/) The data is old (25 people, 2005, desktop).
    - Progress opens with a full paragraph. Lead with 62 of 68 and two or three lines; the rest opens on tap.
    - Learn: remove the title line above the hook sentence (`p.pdoor`). The button already names the lesson.

12. **Type: 17 pt default, 11 pt minimum.** [A] [Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
    - Tab screens use 7 to 13 sizes each. My proposal: 34, 22, 17, 13 and 11, with Chinese display text separate.

13. **Motion: 100 ms for small feedback, 200–300 ms for sheets, never above 500 ms.** [B] [NN/g](https://www.nngroup.com/articles/animation-duration/) Apple: avoid added motion on frequent actions, and let people interrupt it. [A] [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
    - Tab switches should be nearly instant. Save springs for things a finger moved.

14. **To feel like an object: respond at once, then ease.** People notice tap delay beyond roughly 70 ms, and far less when dragging. [B, secondary] [Ink & Switch](https://inkandswitch.com/slow-software/)
    - Slow-in/slow-out was the best pacing overall for following a moving object. [B] [Dragicevic 2011](https://hal.archives-ouvertes.fr/inria-00556177v2)
    - Press on touch down. Let the tapped card grow into its page and return along the same path.

15. **Where minimalism goes too far.** Weak button cues cost 22% more looking time. [B] [NN/g](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/) In a 60-student study, beginners did worse with icons alone than with labels. [B, secondary] [Wiedenbeck 1999](https://scilit.com/publications/69a8ee4f1d6cf726a650945daf8a929a)
    - Keep the raised white button. Use bare icons only for universal ones (search, heart, play, settings); label the rest.

### Where evidence is weak
- **"Fewer choices is always better" is not proven.** Across 50 experiments the average effect was near zero. [B] [Scheibehenne 2010](https://edoc.unibas.ch/48789) Cut choices for clarity, not because of a magic number.
- **Clutter and trust:** image clutter lowered credibility on payment pages, but more text raised trust. [B] [Tseng 2014](https://rd.springer.com/chapter/10.1007/978-3-319-07227-2_10)
- **Clutter and speed:** across 900 screens, screen type and cue mattered more than complexity. [B] [Search study](https://jyx.jyu.fi/jyx/Record/jyx_123456789_101939)
- **"Premium" and "alive":** I found no study measuring either. Rules 13 and 14 are the nearest support; test on a real phone.
- Most appeal studies used websites, not learning apps.

### Do first
1. Remove the gold glow and duplicate badges.
2. Leave one bright button on Learn.
3. Turn Cloud's list into one panel.
4. Shorten Progress's message.
5. Collapse Me's medals.