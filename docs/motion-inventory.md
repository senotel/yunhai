# Motion inventory

Every animation, transition and scroll effect outside the Replay film, made from the style sheets and scripts by a script (not by hand).
Cost says the most expensive thing the motion touches: **compositor** (transform, opacity, translate, scale, rotate: no layout, no paint),
**paint** (colour, shadow, filter and the like: repainted each frame, no layout) or **LAYOUT** (size or position: laid out each frame).

## css/base.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.photo img` | transition | opacity | compositor |
| `.wall svg` | transition | opacity | compositor |
| `.tok` | transition | background | paint |
| `.gap` | transition | border-color, color | paint |
| `.caret` | animation `blink` (endless) | opacity | compositor |
| `.press` | transition | transform | compositor |
| `.btn` | transition | background, color, filter, opacity, transform | paint |
| `.ib` | transition | background, transform | paint |
| `.round` | transition | transform | compositor |
| `.say,.star` | transition | color, transform | paint |
| `.star[aria-pressed=true] .ic` | animation `pop` (once) | opacity, transform | compositor |
| `.nodes button,.nodes a` | transition | background | paint |
| `.sheet` | transition | display, overlay, translate | compositor |
| `.sheet[open]` | transition | display, overlay, translate | compositor |
| `.sheet::backdrop` | transition | background, display, overlay | paint |
| `.shead::before` | transition | opacity | compositor |
| `.shead.titled` | transition | box-shadow | paint |
| `.sheet` | transition | display, opacity, overlay, translate | compositor |
| `.sheet[open]` | transition | display, opacity, overlay, translate | compositor |
| `#pop` | animation `pop` (once) | opacity, transform | compositor |
| `#toast` | transition | opacity, scale, translate | compositor |
| `.dot` | transition | box-shadow | paint |
| `.switch` | transition | background | paint |
| `.switch::after` | transition | translate | compositor |
| `.seg::before` | transition | scale, translate | compositor |
| `.seg[data-drag]::before` | transition | scale, translate | compositor |
| `.seg button` | transition | color | paint |
| `nav#tabs a` | transition | color | paint |
| `nav#tabs .ic` | transition | transform | compositor |

## css/cards.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.dbar i` | transition | transform | compositor |
| `.under` | transition | opacity, transform | compositor |
| `.fc.deal` | animation `deal` (once) | opacity, transform | compositor |
| `.fc.rise` | animation `rise` (once) | transform | compositor |
| `.fc.rise>*` | animation `show` (once) | opacity | compositor |
| `.fc.open` | animation `lift` (once) | transform | compositor |
| `.fc .fpin` | transition | opacity | compositor |
| `.open .acts3 .star` | animation `pop` (once) | opacity, transform | compositor |
| `.fq` | transition | opacity | compositor |
| `.fc.open .q~.a` | animation `turn` (once) | opacity, transform | compositor |
| `.bk>*` | animation `in` (once) | opacity, transform | compositor |
| `.show` | transition | opacity, transform, visibility | paint |
| `.deck.open .show` | transition | opacity, transform, visibility | paint |
| `.fr` | transition | opacity, transform, visibility | paint |
| `.deck.open .fr` | transition | opacity, transform | compositor |
| `.fr button::before` | transition | opacity | compositor |
| `.fr .ic` | transition | transform | compositor |
| `.dend .fig` | animation `s-fig` (once) | opacity, transform | compositor |
| `.fan i` | animation `fan` (once) | rotate | compositor |
| `.step3 button` | transition | opacity, transform | compositor |
| `.drop` | transition | transform | compositor |
| `.un` | transition | background | paint |
| `.ex .ic` | transition | rotate | compositor |
| `.ck i` | transition | background, box-shadow, transform | paint |
| `.fold` | transition | grid-template-rows | LAYOUT |
| `li:not(.open)>.fold` | transition | grid-template-rows, visibility | LAYOUT |
| `.deck.judged .next` | transition | opacity, transform | compositor |
| `.tyb .ch:last-of-type` | animation `pop` (once) | opacity, transform | compositor |
| `.tyb .caret` | animation `tyblink` (endless) | opacity | compositor |

## css/cloud.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.cin` | animation `crise` (once) | opacity, transform | compositor |
| `.cdial::before` | transition | opacity | compositor |
| `.cstrip` | transition | transform | compositor |
| `.cdial.scrub .cstrip` | transition | transform | compositor |
| `.cstrip button` | transition | color | paint |
| `.cthumb` | transition | box-shadow, scale, transform | paint |
| `.cdial.scrub .cthumb` | transition | scale, transform | compositor |
| `.ctile` | transition | transform | compositor |
| `.clang` | transition | transform | compositor |
| `.cfield textarea` | transition | box-shadow | paint |
| `.ctryrow button,.ccmprow button` | transition | transform | compositor |
| `.cpy` | transition | color, transform | paint |
| `.ctxt` | transition | transform | compositor |
| `.ctryrow a` | transition | transform | compositor |
| `.pn` | transition | transform | compositor |

## css/pages.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.search` | transition | background, box-shadow | paint |
| `.clr .ic` | transition | transform | compositor |
| `.starts button` | transition | transform | compositor |
| `.wres.f` | animation `resf` (once) | opacity, transform | compositor |
| `.wres.b` | animation `resb` (once) | opacity, transform | compositor |
| `.word.f` | animation `resf` (once) | opacity, transform | compositor |
| `.word.b` | animation `resb` (once) | opacity, transform | compositor |
| `.late` | animation `late` (once) | opacity, transform | compositor |
| `.wnav button` | transition | background | paint |
| `.stats a` | transition | background | paint |
| `.bar i` | animation `fill` (once) | transform | compositor |
| `.mwrap.all .mrow.far` | animation `late` (once) | opacity, transform | compositor |
| `.medals button` | transition | transform | compositor |
| `.mless button` | transition | transform | compositor |
| `.tsets` | animation `late` (once) | opacity, transform | compositor |
| `.chip2` | transition | background, color, transform | paint |
| `.chip2 .ic` | transition | opacity, width | LAYOUT |
| `.flick` | animation `flick` (once) | opacity, transform | compositor |
| `.lt button` | transition | background | paint |

## css/path.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.badge` | transition | transform | compositor |
| `.badge .ic` | transition | rotate | compositor |
| `.chip` | transition | transform | compositor |
| `.chip.up .ic` | animation `p-bump` (once) | transform | compositor |
| `.rd-n path` | animation `p-draw` (once) | stroke-dashoffset | paint |
| `.stop::after` | transition | transform | compositor |
| `.sw` | transition | background | paint |
| `.sc` | transition | color, translate | paint |
| `.sc::before` | transition | opacity | compositor |
| `.stop.dn .sc,.stop:active .sc` | transition | translate | compositor |
| `.stop.land` | animation `p-land` (once) | scale | compositor |
| `.stop.pop` | animation `p-pop` (once) | scale | compositor |
| `.uh .photo` | transition | filter, opacity | paint |
| `.uh .photo img` | animation `p-drift` (scroll) | translate | compositor |
| `.bub1` | animation `p-grow` (once) | opacity, transform | compositor |
| `.bub1.bye` | transition | opacity, transform | compositor |
| `.tohere` | transition | opacity, scale, transform | compositor |
| `.tohere.off` | transition | opacity, scale, visibility | paint |
| `.course` | animation `c-veil` (once) | background | paint |
| `.course.bye` | transition | background | paint |
| `.lvl` | transition | background | paint |
| `.lvl .ic` | transition | rotate | compositor |
| `.clist li>button` | transition | transform | compositor |
| `.learn .hm` | animation `h-mark` (once) | transform | compositor |
| `.learn .hm svg` | animation `h-size` (once) | scale | compositor |
| `.learn .yh b` | animation `h-name` (once) | opacity, transform | compositor |
| `.learn .badge` | animation `h-pill` (once) | translate | compositor |
| `.learn .hud::before` | animation `h-ground` (once) | opacity | compositor |

## css/pickers.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.pkb` | transition | background, transform | paint |
| `.sl i::before,.sl i::after` | transition | opacity | compositor |
| `.cp-i` | transition | transform | compositor |
| `.cp-i em` | transition | opacity, scale | compositor |
| `.dp-my` | transition | background | paint |
| `.dp-my .ic` | transition | rotate | compositor |
| `.dp-cal` | transition | opacity, scale | compositor |
| `.dp-c span` | transition | background, color, transform | paint |
| `.dp-c[aria-pressed=true] span` | animation `dp-in` (once) | transform | compositor |
| `.dp-wh` | animation `wh-in` (once) | opacity, scale | compositor |
| `.wh-i` | transition | color | paint |
| `.wh-i` | animation `wh-turn` (scroll) | opacity, transform | compositor |

## css/progress-tab.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.pg-hero>b` | animation `s-fig` (once) | opacity, transform | compositor |
| `.pg-trio a` | transition | transform | compositor |
| `.pg-week i` | animation `rise` (once) | transform | compositor |
| `.pg-ring .v` | animation `pg-draw` (once) | stroke-dasharray | paint |
| `.pg-trend .l` | animation `pg-line` (once) | stroke-dashoffset | paint |
| `.pg-replay` | transition | transform | compositor |
| `.pg-sky::before` | animation `pg-sweep` (endless) | transform | compositor |
| `#tabs a[data-replay]::before` | animation `pg-glow` (endless) | opacity, transform | compositor |
| `#tabs a[data-replay]::after` | animation `pg-pass` (endless) | opacity, transform | compositor |
| `.pk-tick` | transition | background, box-shadow, transform | paint |
| `.pk-tick .ic` | transition | opacity | compositor |

## css/progress.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.hud a.chip` | transition | transform | compositor |
| `#snack` | transition | opacity, translate | compositor |
| `.cal-g.f` | animation `resf` (once) | opacity, transform | compositor |
| `.cal-g.b` | animation `resb` (once) | opacity, transform | compositor |
| `.cd span` | transition | background, transform | paint |
| `.sk-hero` | animation `late` (once) | opacity, transform | compositor |
| `.sk-week .on i` | animation `pop` (once) | opacity, transform | compositor |
| `.xp-hero` | animation `late` (once) | opacity, transform | compositor |
| `.xw-bars.f` | animation `resf` (once) | opacity, transform | compositor |
| `.xw-bars.b` | animation `resb` (once) | opacity, transform | compositor |
| `.xw-bars b` | transition | opacity | compositor |
| `.xw-bars i` | animation `rise` (once) | transform | compositor |
| `.xw-bars i` | transition | opacity | compositor |

## css/sets.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.slist.sorting li` | transition | transform | compositor |
| `.ckm` | transition | background, box-shadow, transform | paint |

## css/settings.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.pf-top input` | transition | border-color | paint |
| `.tones button::before` | transition | box-shadow, transform | paint |

## css/shell.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.track span,.track .tip` | transition | transform | compositor |
| `.track span` | transition | background-color, transform | paint |
| `.track.won span` | transition | background-color, transform | paint |
| `.burst.go::before` | animation `s-ring` (once) | opacity, transform | compositor |
| `.ptop .noear` | transition | background, opacity, transform, visibility, width | LAYOUT |
| `.ptop .noear[hidden]` | transition | opacity, transform, visibility, width | LAYOUT |
| `.pane.out .step>*` | animation `s-leave` (once) | opacity, transform | compositor |
| `.pane.in .step>*` | animation `s-arrive` (once) | opacity, transform | compositor |
| `.pane.out .foot` | animation `s-fade` (once) | opacity | compositor |
| `.pane.out .foot.result` | animation `s-sink` (once) | transform | compositor |
| `.pane.in .foot` | animation `s-fade` (once) | opacity | compositor |
| `.foot .go:enabled` | animation `s-arm` (once) | opacity, transform | compositor |
| `.foot.result` | animation `s-rise` (once) | transform | compositor |
| `.grab i` | transition | scale | compositor |
| `.foot.result .res` | transition | height | LAYOUT |
| `.foot.result .full` | transition | opacity | compositor |
| `.foot.low .full` | transition | opacity, visibility | paint |
| `.rh strong` | animation `s-lift` (once) | opacity, transform | compositor |
| `.tick` | animation `pop` (once) | opacity, transform | compositor |
| `.full` | animation `s-lift` (once) | opacity, transform | compositor |
| `.rf` | animation `s-lift` (once) | opacity, transform | compositor |
| `.say.on .ic,.wave .on .ic` | animation `s-puls` (endless) | opacity, transform | compositor |
| `.meet h2 button` | animation `s-meet` (once) | opacity, transform | compositor |
| `.meet h2 button` | transition | opacity | compositor |
| `.ln` | animation `s-sayin` (once) | opacity, transform | compositor |
| `.spk .say,.spk .tr` | transition | background, color, transform | paint |
| `.is-story .para` | transition | background, opacity | paint |
| `.end>*` | animation `s-lift` (once) | opacity, transform | compositor |
| `.end>.fig` | animation `s-fig` (once) | opacity, transform | compositor |
| `.end>.won` | animation `s-fig` (once) | opacity, transform | compositor |
| `.won .v` | animation `s-arc` (once) | stroke-dasharray | paint |
| `#hello` | animation `hello-out` (once) | opacity, visibility | paint |
| `#hello path` | animation `hello-draw` (once) | stroke-dashoffset | paint |
| `#hello b` | animation `hello-in` (once) | opacity, transform | compositor |
| `#hello i` | animation `hello-sea` (once) | opacity, transform | compositor |
| `.wait .mark path` | animation `wait-draw` (endless) | opacity, stroke-dashoffset | paint |
| `.wait:not(:has(svg))::before` | animation `breathe` (endless) | opacity | compositor |
| `.end::before` | animation `s-lift` (once) | opacity, transform | compositor |

## css/steps.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.snd.on::before` | animation `ring` (endless) | opacity, transform | compositor |
| `.bars i,.wave>i` | transition | background, transform | paint |
| `.sound:has(.on) .bars i,.wave:has(.on)>i` | animation `wv` (endless) | transform | compositor |
| `.opts button` | transition | background, box-shadow, color, opacity, transform | paint |
| `.opts [aria-checked=true]` | animation `pick` (once) | transform | compositor |
| `.opts .mark` | animation `pop` (once) | opacity, transform | compositor |
| `.pairs button` | transition | background, box-shadow, color, opacity, transform | paint |
| `.pp` | transition | background, color | paint |
| `.pairs .good` | animation `match` (once) | transform | compositor |
| `.pairs .bad` | animation `nudge` (once) | transform | compositor |
| `.joined li` | animation `join` (once) | opacity, transform | compositor |
| `.spot` | transition | background | paint |
| `.tile` | transition | transform | compositor |
| `.typed` | transition | border-color | paint |
| `.bub` | animation `bub` (once) | opacity, transform | compositor |
| `.slot .zh` | animation `pop` (once) | opacity, transform | compositor |
| `.key` | transition | background, box-shadow, color, transform | paint |
| `.gap .ch:last-of-type` | animation `pop` (once) | opacity, transform | compositor |
| `.pickd b:not(:empty)` | animation `pop` (once) | opacity, transform | compositor |
| `.orbplay` | transition | transform | compositor |
| `.para` | transition | background | paint |
| `.veil` | animation `s-lift` (once) | opacity, transform | compositor |
| `.alla svg` | transition | transform | compositor |
| `.pairs.grow button` | animation `deal` (once) | opacity, transform | compositor |
| `.foot.result .rf::before` | transition | opacity, transform | compositor |

## css/tabs.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.tl i::before,.tl i::after` | transition | opacity | compositor |
| `nav#tabs a span` | transition | transform | compositor |

## css/themes.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `[data-season] .wall::before` | transition | opacity | compositor |
| `.wall .fx` | transition | opacity | compositor |
| `[data-season=newyear] .wall .fx::after` | animation `t-rise` (endless) | transform | compositor |
| `[data-season=springfestival] .wall .fx::after` | animation `t-fall` (endless) | transform | compositor |
| `[data-season=lantern] .wall::before` | animation `t-breathe` (endless) | opacity | compositor |
| `[data-season=dragonboat] .wall .fx::after` | animation `t-water` (endless) | transform | compositor |
| `[data-season=qixi] .wall .fx::after` | animation `t-twinkle` (endless) | opacity | compositor |
| `[data-season=midautumn] .wall::before` | animation `t-breathe` (endless) | opacity | compositor |
| `[data-season=winter] .wall .fx::after` | animation `t-fall` (endless) | transform | compositor |

## css/tools.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.ttool` | transition | transform | compositor |
| `.tcstack span` | transition | rotate, transform | compositor |
| `.tprog i` | transition | background | paint |
| `.tools .round.on .ic` | animation `s-puls` (endless) | opacity, transform | compositor |
| `.tfb` | animation `tup` (once) | opacity, translate | compositor |
| `.tend` | animation `tup` (once) | opacity, translate | compositor |
| `.ttile` | transition | opacity, transform | compositor |
| `.tans .ttile` | animation `pop` (once) | opacity, transform | compositor |
| `.tbar2 i` | transition | transform | compositor |
| `.tmic` | transition | transform | compositor |
| `.tmic i` | transition | opacity, scale | compositor |
| `.tbody .tp` | transition | background | paint |
| `.tpairs button` | transition | box-shadow, opacity, transform | paint |
| `.tpairs .bad` | animation `tshake` (once) | translate | compositor |

## css/touch-light.css

| Where | Kind | What moves | Cost |
|---|---|---|---|
| `.tw` | transition | opacity, visibility | paint |
| `.tw.on` | transition | opacity | compositor |

## Scripts

| File and line | Kind | Note |
|---|---|---|
| js/cloud-dict.js:83 | observer | new IntersectionObserver(es => { if (es[0].isIntersecting) more(); },  |
| js/core.js:175 | frame loop | sheet.scrollTop = 1; requestAnimationFrame(() => { sheet.scrollTop = 0 |
| js/core.js:178 | scroll listener | sheet.addEventListener('scroll', () => sheet.classList.toggle('scrolle |
| js/core.js:216 | scroll listener | addEventListener('scroll', hidePop, { passive: true, capture: true }); |
| js/deck.js:140 | Web Animations | opacity |
| js/deck.js:142 | Web Animations | transform |
| js/deck.js:145 | Web Animations | opacity, transform |
| js/deck.js:169 | Web Animations | transform |
| js/deck.js:252 | scripted scroll | sh.querySelector('.next')?.scrollIntoView({ block: 'center' }); |
| js/glass.js:59 | frame loop | if (performance.now() - idle < 120) raf = requestAnimationFrame(tick); |
| js/glass.js:61 | frame loop | addEventListener('scroll', () => { if (judged) return; idle = performa |
| js/glass.js:61 | scroll listener | addEventListener('scroll', () => { if (judged) return; idle = performa |
| js/motion.js:16 | Web Animations | opacity, transform |
| js/motion.js:20 | frame loop | requestAnimationFrame(() => requestAnimationFrame(() => run.forEach(a  |
| js/pages.js:104 | observer | new IntersectionObserver(es => { if (es[0].isIntersecting) more(); },  |
| js/pages.js:178 | scripted scroll | $('.stats [href="#me-medals"]').onclick = e => { e.preventDefault(); h |
| js/pages.js:194 | frame loop | const tick = t => { const p = Math.min(1, (t - t0) / 650), k = 1 - (1  |
| js/pages.js:195 | frame loop | if (els.length) requestAnimationFrame(tick); |
| js/path.js:95 | observer | if (linked && self.IntersectionObserver) { const io = new Intersection |
| js/path.js:96 | frame loop | else { let due = 0; addEventListener('scroll', () => { if (!hm.isConne |
| js/path.js:96 | scroll listener | else { let due = 0; addEventListener('scroll', () => { if (!hm.isConne |
| js/path.js:97 | scripted scroll | hm.onclick = () => scrollTo({ top: 0, behavior: reduce() ? 'auto' : 's |
| js/path.js:101 | scripted scroll | $('.ulist').onclick = e => { const b = e.target.closest('[data-u]'); i |
| js/path.js:123 | Web Animations | strokeDashoffset |
| js/path.js:124 | Web Animations | strokeDashoffset |
| js/path.js:125 | Web Animations | opacity |
| js/path.js:128 | scripted scroll | if (here && here !== fel) setTimeout(() => { if (here.isConnected) scr |
| js/path.js:133 | Web Animations | translate |
| js/path.js:137 | scripted scroll | jump.onclick = () => { if (here) scrollTo({ top: mid(), behavior: 'smo |
| js/path.js:139 | observer | if (here && self.IntersectionObserver) { const io = new IntersectionOb |
| js/path.js:162 | scripted scroll | cur?.scrollIntoView({ block: 'center' }); sl.place(cur); (cur // $('.l |
| js/path.js:167 | Web Animations | borderRadius, opacity, transform |
| js/path.js:168 | Web Animations | opacity |
| js/path.js:174 | Web Animations | opacity |
| js/path.js:175 | Web Animations | opacity, transform |
| js/pickers.js:25 | scroll listener | dlg.addEventListener('scroll', () => dlg.classList.toggle('scrolled',  |
| js/pickers.js:61 | Web Animations | transform |
| js/pickers.js:62 | Web Animations | transform |
| js/pickers.js:81 | frame loop | put(1 + Math.min(.22, Math.abs(v) / 2600)); raf = requestAnimationFram |
| js/pickers.js:88 | frame loop | if (!calm()) { last = performance.now(); raf //= requestAnimationFrame |
| js/pickers.js:129 | scripted scroll | if (cur) { cur.scrollIntoView({ block: 'center' }); cur.focus({ preven |
| js/pickers.js:143 | scripted scroll | const go = (i, smooth = !calm()) => { i = Math.max(0, Math.min(items.l |
| js/pickers.js:145 | scroll listener | s.addEventListener('scroll', () => { mark(wheelIndex(s.scrollTop, ROW, |
| js/pickers.js:190 | spring (sheet-drag) | function slideTo(to, v, then) { run?.stop(); run = spring({ from: dx,  |
| js/player.js:179 | scripted scroll | const aa = $('.alla', foot); if (aa) aa.onclick = () => { const b = $( |
| js/player.js:186 | scroll listener | res.addEventListener('scroll', more, { passive: true }); new ResizeObs |
| js/player.js:202 | spring (sheet-drag) | sp = spring({ from, to: end, v, zeta: Math.abs(v) > 300 ? .8 : 1, tick |
| js/player.js:302 | Web Animations | transform |
| js/player.js:304 | Web Animations | transform |
| js/player.js:307 | Web Animations | transform |
| js/player.js:345 | Web Animations | transform |
| js/player.js:426 | Web Animations | opacity, transform |
| js/player.js:427 | Web Animations | transform |
| js/player.js:428 | Web Animations | opacity, transform |
| js/player.js:639 | scripted scroll | if (talk) { speak(plain(x.s)); if (n > 1) div.scrollIntoView({ block:  |
| js/player.js:663 | scripted scroll | chat.append(box); box.scrollIntoView({ block: 'center', behavior: calm |
| js/player.js:680 | scripted scroll | mark(); $(`.para[data-n="${at}"]`, el)?.scrollIntoView({ block: 'cente |
| js/player.js:775 | frame loop | const to = +el.dataset.to, t0 = performance.now() + 380, tick = t => { |
| js/player.js:776 | frame loop | el.textContent = 0; requestAnimationFrame(tick); |
| js/sheet-drag.js:8 | spring (sheet-drag) | export function spring({ from, to, v = 0, k = 320, zeta = 1, tick, don |
| js/sheet-drag.js:16 | frame loop | tick(x, v); raf = requestAnimationFrame(frame); |
| js/sheet-drag.js:18 | frame loop | raf = requestAnimationFrame(frame); |
| js/sheet-drag.js:52 | frame loop | if (calm()) { if (go) { dlg.classList.add('snap'); close(); requestAni |
| js/sheet-drag.js:53 | spring (sheet-drag) | if (go) run = spring({ from: y, to: H + 40, v: Math.max(v, 380), k: 21 |
| js/sheet-drag.js:54 | frame loop | done: () => { run = null; dlg.classList.add('snap'); close(); requestA |
| js/sheet-drag.js:56 | spring (sheet-drag) | else run = spring({ from: y, to: 0, v, k: 380, zeta: Math.abs(v) > 300 |
| js/sheet-drag.js:95 | frame loop | dlg.addEventListener('close', () => { still(); g = null; requestAnimat |
| js/tabs.js:21 | Web Animations | transform |
| js/tabs.js:22 | Web Animations | transform |
| js/tabs.js:32 | frame loop | raf = requestAnimationFrame(frame); |
| js/tabs.js:44 | frame loop | if (!calm()) { last = performance.now(); raf //= requestAnimationFrame |
| js/tabs.js:61 | scripted scroll | if (same) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); |
| js/tabs.js:63 | frame loop | else requestAnimationFrame(() => { location.hash = a.getAttribute('hre |
| js/tools-kit.js:120 | frame loop | requestAnimationFrame(() => fb.scrollIntoView({ block: 'end', behavior |
| js/tools-kit.js:120 | scripted scroll | requestAnimationFrame(() => fb.scrollIntoView({ block: 'end', behavior |
| js/tools-read.js:47 | scripted scroll | el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-re |
| js/touch-light.js:55 | frame loop | if (moving) raf = requestAnimationFrame(frame); |
| js/touch-light.js:62 | frame loop | const kick = () => { if (!raf) { last = performance.now(); raf = reque |
| js/touch-light.js:90 | scroll listener | addEventListener('scroll', () => { stale = true; if (drift) { drift =  |

## Totals in the style sheets

compositor only: 178, paint: 66, layout: 6
