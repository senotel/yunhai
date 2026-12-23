#!/usr/bin/env python3
"""Collect the Phosphor (MIT) icons the app uses into js/icons.js."""
import os, re
D = os.environ.get('POMRON_PACKS', 'packs') + '/ph/package/assets/fill/'
USE = dict(learn='graduation-cap', cards='cards-three', words='magnifying-glass', me='user-circle', play='play', pause='pause', prev='skip-back', next='skip-forward', sound='speaker-high',
           star='star', x='x', check='check', lesson='lightbulb-filament', practice='barbell', pictures='image', review='arrows-clockwise', talk='chalkboard-teacher', dialogue='chats-circle',
           story='book-open-text', speaking='microphone', tip='lightbulb', crown='crown-simple', right='caret-right', eye='eye', redo='arrow-counter-clockwise', flame='flame', bolt='lightning', medal='medal', clock='clock', back='backspace', characters='puzzle-piece')
out = {k: re.search(r'<path.*?/>(?=</svg>)', open(f'{D}{v}-fill.svg').read() if k not in ('x', 'check', 'right') else open(f"{D.replace('fill', 'bold')}{v}-bold.svg").read(), re.S).group(0) for k, v in USE.items()}
open('js/icons.js', 'w').write('// Phosphor icons, MIT licence\nconst P = ' + repr(out) + ';\nexport const icon = n => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true">${P[n]}</svg>`;\n')
