# Interaction research: how Apple makes an interface feel alive, and what Yunhai does with it

Written 24 December 2026. Each point says where it comes from. Quotes are word for word from the session transcripts on
developer.apple.com. Things that could not be confirmed are listed at the end and were not built on.

## Sources

1. WWDC25, session 219, "Meet Liquid Glass" (developer.apple.com/videos/play/wwdc2025/219).
2. WWDC18, session 803, "Designing Fluid Interfaces" (developer.apple.com/videos/play/wwdc2018/803).
3. WWDC26, session 250, "Principles of great design", and session 220, "Refine accessibility for custom controls"
   (developer.apple.com/videos/wwdc2026). The 2026 list has no session with Liquid Glass in its title.

## What was confirmed

### Glass answers a touch with light (source 1)

- "Liquid Glass responds to interaction by instantly flexing and energizing with light."
- "the material illuminates from within as a form of feedback."
- "Starting right under your fingertips, the glow spreads throughout the element and onto any Liquid Glass elements nearby".
- Glass bends the light behind it (lensing), and appears by materialising, not by fading.
- "Tinting should only be used to bring emphasis to primary elements". There are two kinds, Regular and Clear; Clear needs a dimming
  layer behind it when what is under it is bright.
- Reduced Motion "decreases the intensity of some effects and disables any elastic properties".

In Yunhai: `js/touch-light.js` and `css/touch-light.css`. A finger on or within 120 px of a piece of glass lights it from inside, with
a soft highlight under the finger and a brighter glint on the rim. The pieces beside it light too, more faintly with distance. The light is
white only, blended as light so text and icons under it keep their contrast. Glass within reach leans up to 2.6 px toward the finger and
springs back with the speed it has. With reduced motion (system or the app's own setting) or reduced transparency none of it runs.
The course menu is Clear glass over a dimmed page, as the session says Clear should be.

### Motion that follows the hand (source 2)

- Delay is felt before it is seen: the session asks for response on touch down, not on release, and shows a highlight on touch down
  that can be cancelled by dragging off.
- "One-to-one tracking is extremely important".
- Motion must be redirectable and interruptible: a gesture can be caught and reversed at any moment.
- An element that leaves should leave along the path it came by, so people know where it went.
- Where something lands is decided by projecting its momentum, not by where the finger was lifted.
- At an edge the content keeps following the finger less and less (rubber banding) instead of stopping dead.
- Springs are described by damping and response. "start with 100% damping"; add a little overshoot only when the gesture had
  momentum to reward.
- Haptics mark the moments that matter and go with what is seen.

In Yunhai: `js/sheet-drag.js`, used by every sheet, the pickers and the answer sheet in lessons. The sheet follows the finger 1:1,
the release speed goes straight into one critically damped spring (slightly underdamped after a fast flick), the landing place is
chosen from projected momentum, the backdrop fades in step with the position, a pull upward rubber bands, and a sheet in flight can
be caught. The month in the date picker and the lens in lists work the same way. The course menu grows out of the pill it belongs
to and returns into it. A light tick is given when the finger crosses from one piece of glass to another, where the browser allows
vibration (Chrome on Android does; Safari on iPhone does not).

### Custom controls must still be real controls (source 3)

- Session 250 lists "Responsive animations that feel fluid and provide immediate, natural feedback."
- Session 220: a custom control needs a label, a value, and for anything adjustable the increment and decrement actions.

In Yunhai: `js/pickers.js`. The date picker is a grid with a spoken label per day ("Thursday, 24 December 2026, today"), arrow
keys, Page Up and Page Down for months, Home and End for the week, Enter to choose. The month and year wheels are listboxes with
the current option announced. The choice list is a listbox with press, hold and slide for fingers and arrows for keys. None of them
opens the keyboard.

## Cost

One handler for the pointer. Glass is measured when a touch begins and, while the page is being scrolled under a finger, at most
five times a second; a move does arithmetic only. Only transform, translate, opacity and two classes are written, on at most six
small windows and the pieces within reach.

Measured in headless Chrome with the processor slowed 4 times, Learn page, 393 by 852:

- The light's own script: about 1.1 ms a frame and 2.4 to 2.9 ms a measurement at 4 times slower (so roughly 0.3 ms and 0.7 ms on
  the machine as it is).
- Frame times with the light on and off, same session, alternating: finger moving over the glass, median 83 ms on and 67 ms off in
  one run, 67 ms on and 83 ms off in the next; scrolling with a finger, median 100 ms both ways in one run. This machine draws
  without a graphics chip and was busy, so the page alone took 67 to 130 ms a frame and the difference is inside the noise. The
  numbers do not show a cost and cannot prove there is none. It has to be felt on the phone.
- A blend over the whole screen was tried first and dropped: it made every frame slower, so each lit piece now has its own small
  window.

## Not confirmed

- The Human Interface Guidelines page on materials did not load as text, so nothing here is taken from it.
- What changed in Liquid Glass in 2026 is known only from news coverage (more legible glass), not from an Apple session.
- Whether Apple's glass leans toward a touch by a set amount: the session says it flexes, no number is given. 2.6 px is our choice.
- The feel on a real phone. Everything was checked by emulated touches in desktop Chrome.
