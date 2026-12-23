#!/usr/bin/env python3
"""Collect the Phosphor (MIT) icons the app uses into js/icons.js."""
import os, re
D = os.environ.get('POMRON_PACKS', 'packs') + '/ph/package/assets/fill/'
USE = dict(learn='graduation-cap', cards='cards-three', words='magnifying-glass', me='user-circle', play='play', pause='pause', prev='skip-back', next='skip-forward', sound='speaker-high',
           star='star', x='x', check='check', lesson='graduation-cap', practice='barbell', pictures='image', review='shuffle', talk='film-reel', dialogue='chats-circle',
           story='book-open-text', speaking='microphone', tip='lightbulb', noear='ear-slash', literal='translate', more='dots-three', keys='keyboard', plus='plus', minus='minus', down='caret-down', list='list-bullets', right='caret-right', eye='eye', redo='arrow-counter-clockwise', flame='flame', bolt='lightning', medal='medal', clock='clock', back='backspace', characters='puzzle-piece',
           left='caret-left', up='caret-up', arrow='arrow-right', lock='lock', gear='gear-six', heart='heart', trophy='trophy', crown='crown-simple', sparkle='sparkle', headphones='headphones', flag='flag', info='info', yes='check-circle', no='x-circle', target='target', calendar='calendar-blank', search='magnifying-glass')
# one weight rule: objects are filled, pure strokes (crosses, ticks, carets, arrows) are bold so both read equally heavy at 20px
LINE = ('x', 'check', 'right', 'down', 'left', 'up', 'arrow', 'plus', 'minus', 'search')
out = {k: re.search(r'<path.*?/>(?=</svg>)', open(f'{D}{v}-fill.svg').read() if k not in LINE else open(f"{D.replace('fill', 'bold')}{v}-bold.svg").read(), re.S).group(0) for k, v in USE.items()}
# the slow button is a snail, drawn here because Phosphor has none
out['slow'] = '<path fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" d="M28 200h142c30 0 42-22 42-52V92m0 0-16-34m16 34 22-30M132 184a50 50 0 1 0-50-50 32 32 0 1 0 32-32M82 134c0 34-14 52-54 66"/>'
open('js/icons.js', 'w').write('// Phosphor icons, MIT licence\nconst P = ' + repr(out) + ';\nexport const icon = n => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true">${P[n]}</svg>`;\n')
