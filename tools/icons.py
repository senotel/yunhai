#!/usr/bin/env python3
"""Collect the Phosphor (MIT) icons the app uses into js/icons.js."""
import os, re
D = os.environ.get('POMRON_PACKS', 'packs') + '/ph/package/assets/fill/'
USE = dict(puzzle='puzzle-piece', cloud='cloud', progress='chart-line-up', tools='compass', ear='ear', plane='airplane-tilt', book='books', train='train', learn='graduation-cap', cards='cards-three', words='magnifying-glass', me='user-circle', play='play', pause='pause', prev='skip-back', next='skip-forward', sound='speaker-high',
           star='star', x='x', check='check', lesson='graduation-cap', practice='barbell', pictures='image', review='shuffle', talk='film-reel', dialogue='chats-circle',
           story='book-open-text', speaking='microphone', tip='lightbulb', noear='ear-slash', literal='translate', more='dots-three', keys='keyboard', plus='plus', minus='minus', down='caret-down', list='list-bullets', right='caret-right', eye='eye', redo='arrow-counter-clockwise', flame='flame', bolt='lightning', medal='medal', clock='clock', back='backspace', characters='puzzle-piece',
           left='caret-left', up='caret-up', arrow='arrow-right', lock='lock', gear='gear-six', heart='heart', trophy='trophy', crown='crown-simple', sparkle='sparkle', headphones='headphones', flag='flag', info='info', yes='check-circle', no='x-circle', target='target', calendar='calendar-blank', search='magnifying-glass', display='text-aa', bell='bell', trash='trash', pencil='pencil-simple', grip='dots-six-vertical', user='user')
# one weight rule: objects are filled, pure strokes (crosses, ticks, carets, arrows) are bold so both read equally heavy at 20px
LINE = ('x', 'check', 'right', 'down', 'left', 'up', 'arrow', 'plus', 'minus', 'search', 'more', 'display', 'literal', 'grip')
out = {k: re.search(r'<path.*?/>(?=</svg>)', open(f'{D}{v}-fill.svg').read() if k not in LINE else open(f"{D.replace('fill', 'bold')}{v}-bold.svg").read(), re.S).group(0) for k, v in USE.items()}
open('js/icons.js', 'w').write('// Phosphor icons, MIT licence\nconst P = ' + repr(out) + ';\nexport const icon = n => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true">${P[n]}</svg>`;\n')
