# Builds every Yunhai sound from the recorded sources. Run: python3 -I tools/build.py   (cwd = S/sfx)
# Output: masters/<family>/<name>.wav (24 bit), mp3/<family>/<name>.mp3, report.json
import sys, os, json, subprocess, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from au import *
np.seterr(all='ignore')
V = 'src/vcsl/'; F = 'src/fs/'
rnd = np.random.default_rng(7)
BITRATE = '64k'
_cache = {}
def src(p):
    if p not in _cache: _cache[p] = load(p)
    return _cache[p].copy()

# ---- đàn tranh (16-string zither, tuned B C# D# F# G#). File names are an octave below what sounds.
HZ = {n: 440*2**((i-9)/12 + o-4) for o in range(2, 8) for i, n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']) for n in [f'{n}{o}']}
DT = {'F#4': 'Fs3', 'G#4': 'Gs3', 'B4': 'B3', 'C#5': 'Cs4', 'D#5': 'Ds4', 'F#5': 'Fs4', 'G#5': 'Gs4', 'B5': 'B4'}
def cents_off(a, want):
    s = a[int(0.03*SR):int(0.25*SR)]; s = s*np.hanning(len(s)); N = 1 << 19; A = np.abs(np.fft.rfft(s, N)); f = np.fft.rfftfreq(N, 1/SR)
    m = (f > want*0.92) & (f < want*1.08); return 1200*np.log2(f[m][np.argmax(A[m])]/want)
def tuned(a, want, lo=None):
    "move the note so that its fundamental, measured on the sounding part after the attack, is within a cent or two"
    for _ in range(2): a = shift(a, -cents_off(a, want)/100)
    return a
def pluck(n, vel='mf', tau=0.2, hold=0.06, length=None, vib=False):
    p = V + (f'Dan_Tranh__Vibrato__{DT[n]}_vib_mf_1.wav' if vib else f'Dan_Tranh__Normal__{DT[n]}_{vel}_1.wav')
    a = tuned(trim_start(src(p), -34), HZ[n]); a = hp(a, 220, 2)
    a = decay(a, hold, tau); a = a[:int((length or (hold + tau*6.5))*SR)]
    return fade(norm_peak(a, 0), 0.0005, 0.04)
# ---- kalimba (Kenya, same B pentatonic)
KA = {'F#4': 'Fs3_k10', 'G#4': 'Gs3_k11', 'B4': 'B3_k12', 'C#5': 'Cs4_k2', 'D#5': 'Ds4_k13', 'F#5': 'Fs4_k14', 'G#5': 'Fs4_k14'}   # no G#5 tine: the F#5 one moved up a tone
def kal(n, tau=0.2, hold=0.05):
    a = trim_start(src(V + f'Kalimba_Kenya__Mbira6_Normal_MainSpirit_{KA[n]}_vl3_rr2.wav'), -34); a = tuned(shift(a, 2) if n == 'G#5' else a, HZ[n]); a = lp(hp(a, 250, 2), 7000, 2)
    a = decay(a, hold, tau)[:int((hold + tau*6.5)*SR)]
    return fade(norm_peak(a, 0), 0.0005, 0.04)
# ---- marimba (C, F, G, B bars; moved a semitone or three to the scale)
MA = {'F#4': ('F3', 1), 'G#4': ('F3', 3), 'B4': ('C4', -1), 'C#5': ('C4', 1), 'D#5': ('G4', -4), 'F#5': ('G4', -1), 'G#5': ('G4', 1), 'B5': ('B4', 0)}
def mar(n, tau=0.16, hold=0.05):
    f, s = MA[n]; a = shift(trim_start(src(V + f'Marimba__Marimba_hit_Outrigger_{f}_med_01.wav'), -34), s); a = tuned(a, HZ[n]); a = hp(a, 250, 2)
    a = decay(a, hold, tau)[:int((hold + tau*6.5)*SR)]
    return fade(norm_peak(a, 0), 0.0005, 0.04)
# ---- wood, bell, bowl, water
def wood(name, semis=0, tau=0.03, length=0.11, hpf=500, lpf=None):
    a = shift(trim_start(src(V + f'Woodblock__{name}.wav'), -30, 0.001), semis); a = hp(a, hpf, 2)
    if lpf: a = lp(a, lpf, 2)
    return fade(norm_peak(decay(a, 0.008, tau)[:int(length*SR)], 0), 0.0003, 0.02)
def clave(name, semis=0, tau=0.03, length=0.1):
    a = shift(trim_start(src(V + f'Claves__{name}.wav'), -30, 0.001), semis); a = hp(a, 700, 2)
    return fade(norm_peak(decay(a, 0.006, tau)[:int(length*SR)], 0), 0.0003, 0.02)
def bell(tau=0.3, length=1.1):      # Nepalese hand bell 1: partials C#6 and F#7, already in the scale
    a = trim_start(src(V + 'Hand_Bells_Nepalese__HB_1.wav'), -34); a = shift(a, 0.17); a = hp(a, 800, 2)
    return fade(norm_peak(decay(a, 0.02, tau)[:int(length*SR)], 0), 0.0005, 0.08)
def ting(tau=0.12, length=0.5):     # finger cymbals, only the shimmer above 2.5 kHz
    a = trim_start(src(V + 'Finger_Cymbals__Fing_Cymb.wav'), -30); a = hp(a, 2500, 3)
    return fade(norm_peak(decay(a, 0.005, tau)[:int(length*SR)], 0), 0.0005, 0.05)
def bowl(tau=0.9, length=2.6):      # small singing bowl, partials F5 and A#6: up 0.95 of a semitone to F#5 and B6
    a = src(F + '271370_5159066.mp3'); i = int(np.argmax(np.abs(a))); a = a[max(0, i-200):]; a = shift(a, 0.95); a = hp(a, 400, 2)
    return fade(norm_peak(decay(a, 0.05, tau)[:int(length*SR)], 0), 0.001, 0.25)
def drop():                         # one drop of water
    a = trim_start(src(F + '174718_1850811.mp3'), -30); a = hp(a, 350, 2)
    return fade(norm_peak(decay(a, 0.03, 0.05)[:int(0.22*SR)], 0), 0.0005, 0.03)
def bamboo(semis=0):
    a = shift(trim_start(src(F + '386888_3094998.mp3'), -30, 0.001), semis); a = hp(a, 450, 2)
    return fade(norm_peak(decay(a, 0.008, 0.03)[:int(0.11*SR)], 0), 0.0003, 0.02)
def gliss(length=1.9, tau=0.35, t_end=0.80):   # the instrument's own upward sweep over all its strings (0.8 s), then it rings
    a = src(V + 'Dan_Tranh__Gliss__Gliss_Up_Med_ff_1.wav')[int(0.22*SR):]; a = hp(a, 220, 2)
    a = decay(a, t_end + 0.05, tau)[:int(length*SR)]
    return fade(norm_peak(a, 0), 0.03, 0.1)

def seq(notes, gap, fn=pluck, gains=None, **kw):
    return mix([(i*gap if not isinstance(gap, (list, tuple)) else gap[i], fn(n, **kw), (gains[i] if gains else 1.0)) for i, n in enumerate(notes)])
def at(a, g_db): return a*10**(g_db/20)

LADDER = [('F#4', 'B4'), ('G#4', 'C#5'), ('B4', 'D#5'), ('C#5', 'F#5'), ('D#5', 'G#5')]
S = {}            # name -> (family, array, target loudness LUFS-ish, class)
def put(fam, name, a, lu, cls): S[(fam, name)] = (a, lu, cls)

# ================= family A: zither and wood (the set) =================
A = 'a'
for i, s in enumerate(['wood_click_pp_rr1', 'wood_click_pp_rr2', 'wood_click_pp_rr3']): put(A, f'tap{i+1}', wood(s, 0, 0.022, 0.09), -36, 'touch')
put(A, 'drop1', wood('wood_click_mp', -7, 0.03, 0.12, 400, 3500), -36, 'touch')
put(A, 'drop2', wood('wood_click3_vl1', -8, 0.03, 0.12, 400, 3500), -36, 'touch')
def right(lo, hi, vel='mf', gap=0.085, vib=False, top=None, tau=0.17):
    parts = [(0, pluck(lo, vel, tau*0.8), 0.62), (gap, pluck(hi, vel, tau, vib=vib), 1.0)]
    if top: parts.append((gap*2, pluck(top, 'mf', tau), 0.5))
    return mix(parts)
put(A, 'right1a', right('F#4', 'B4'), -25, 'answer')
put(A, 'right1b', right('F#4', 'B4', 'f', 0.078), -25, 'answer')
put(A, 'right1c', right('F#4', 'B4', 'mf', 0.092, vib=True), -25, 'answer')
put(A, 'right2', right('G#4', 'C#5'), -25, 'answer')
put(A, 'right3', right('B4', 'D#5'), -25, 'answer')
put(A, 'right4', right('C#5', 'F#5'), -24.5, 'answer')
put(A, 'right5a', right('D#5', 'G#5', top='B5'), -24, 'answer')
put(A, 'right5b', right('D#5', 'G#5', 'f', 0.08, top='B5'), -24, 'answer')
def wrong(vel, gap):
    a = mix([(0, pluck('G#4', vel, 0.06, 0.03), 0.9), (gap, pluck('F#4', vel, 0.075, 0.03), 1.0)]); return lp(a, 2400, 2)
put(A, 'wrong1', wrong('mf', 0.12), -28, 'answer')
put(A, 'wrong2', wrong('f', 0.13), -28, 'answer')
for i, n in enumerate(['B4', 'C#5', 'D#5', 'F#5', 'G#5']):
    put(A, f'match{i+1}', mix([(0, pluck(n, 'mf', 0.13), 1.0), (0, wood('wood_click_pp_rr%d' % (i % 3 + 1), 0, 0.02, 0.08), 0.22)]), -27, 'answer')
put(A, 'allmatched', mix([(0, seq(['B4', 'C#5', 'D#5', 'F#5', 'G#5'], 0.05, tau=0.14, gains=[.5, .55, .6, .7, .8]), 1.0), (0.26, pluck('B5', 'f', 0.22), 1.0), (0.26, pluck('F#5', 'mf', 0.22), 0.5)]), -24, 'reward')
put(A, 'reveal', mix([(0, drop(), 0.8), (0.03, pluck('B5', 'mf', 0.12), 0.5)]), -31, 'soft')
for i, n in enumerate(['D#5', 'F#5', 'B5']):
    put(A, f'star{i+1}', mix([(0, pluck(n, 'f', 0.16), 1.0), (0.004, ting(0.09, 0.4), 0.28)]), -25, 'reward')
# the ring: seven strings climbing while it sweeps, the eighth as it closes
def bez(p1x, p1y, p2x, p2y):
    t = np.linspace(0, 1, 2001); x = 3*(1-t)**2*t*p1x + 3*(1-t)*t*t*p2x + t**3; y = 3*(1-t)**2*t*p1y + 3*(1-t)*t*t*p2y + t**3; return x, y
bx, by = bez(.2, .7, .2, 1)
ring_t = [0.78*((i+1)/8)**1.6 - 0.028 for i in range(7)]   # quick at first like the ring, slowing as it slows; the top note lands with the coin's press at 780 ms
ring_notes = ['F#4', 'G#4', 'B4', 'C#5', 'D#5', 'F#5', 'G#5']
put(A, 'ring', mix([(t, pluck(n, 'mf', 0.16), 0.42 + 0.05*i) for i, (t, n) in enumerate(zip(ring_t, ring_notes))] + [(0.78, pluck('B5', 'f', 0.3), 1.0), (0.78, pluck('B4', 'f', 0.3), 0.5), (0.784, bell(0.25, 0.9), 0.2)]), -23, 'reward')
put(A, 'done', mix([(0, seq(['G#4', 'B4', 'D#5', 'F#5'], 0.115, tau=0.17, gains=[.7, .8, .9, 1]), 1.0), (0.345, pluck('B4', 'mf', 0.3), 0.35), (0, wood('wood_click_mp', -5, 0.03, 0.1, 400), 0.2)])[:int(1.5*SR)], -22.5, 'reward')
put(A, 'perfect', mix([(0, seq(['G#4', 'B4', 'D#5', 'F#5', 'B5'], 0.105, tau=0.2, gains=[.65, .75, .85, .95, 1]), 1.0), (0.42, pluck('D#5', 'f', 0.32), 0.45), (0.42, pluck('B4', 'f', 0.32), 0.4), (0.424, bell(0.32, 1.2), 0.3), (0.60, pluck('F#5', 'mf', 0.25, vib=True), 0.3)])[:int(2.0*SR)], -21.5, 'reward')
put(A, 'medal', mix([(0, bowl(0.8, 2.6), 0.55), (0.10, seq(['B4', 'D#5', 'F#5', 'B5'], 0.04, vel='f', tau=0.4, gains=[.8, .8, .9, 1]), 1.0), (0.62, seq(['F#5', 'B5'], 0.16, tau=0.3, gains=[.5, .6]), 0.8)])[:int(2.6*SR)], -21, 'reward')
put(A, 'unit', mix([(0, gliss(2.2, 0.4), 0.8), (0.80, seq(['B4', 'F#5', 'B5', 'D#5'], 0.03, vel='f', tau=0.5, gains=[.8, .8, 1, .7]), 1.0), (0.80, bowl(1.0, 2.8), 0.5), (1.25, seq(['F#5', 'G#5', 'B5'], 0.14, tau=0.35, gains=[.45, .5, .6]), 0.9)])[:int(3.4*SR)], -20.5, 'reward')
put(A, 'streak', mix([(0, bowl(0.7, 2.0), 0.6), (0.14, pluck('F#5', 'mf', 0.3), 0.7), (0.38, pluck('B5', 'mf', 0.35, vib=True), 0.85)])[:int(2.0*SR)], -23, 'reward')
put(A, 'turn', mix([(0, wood('wood_click_mp', 0, 0.03, 0.1), 0.8), (0.16, wood('wood_click_mp', 3, 0.03, 0.1), 1.0)]), -30, 'soft')
put(A, 'tick', clave('Claves1_Hit_v1_rr1_Mid', -5, 0.02, 0.07), -36, 'touch')

# ================= families B (kalimba and claves) and C (marimba and bamboo): the main five events, to choose from by ear =================
def family(fam, fn, taps, top5):
    for i, t in enumerate(taps): put(fam, f'tap{i+1}', t, -36, 'touch')
    for i, (lo, hi) in enumerate(LADDER):
        parts = [(0, fn(lo, 0.13), 0.62), (0.085, fn(hi, 0.17), 1.0)]
        if i == 4 and top5: parts.append((0.17, fn(top5, 0.17), 0.5))
        put(fam, f'right{i+1}', mix(parts), -25 + i*0.25, 'answer')
    put(fam, 'wrong1', lp(mix([(0, fn('G#4', 0.06, 0.03), 0.9), (0.12, fn('F#4', 0.075, 0.03), 1.0)]), 2400, 2), -28, 'answer')
    for i, n in enumerate(['B4', 'C#5', 'D#5', 'F#5', 'G#5']): put(fam, f'match{i+1}', fn(n, 0.13), -27, 'answer')
    put(fam, 'done', mix([(0, seq(['G#4', 'B4', 'D#5', 'F#5'], 0.115, fn=fn, tau=0.17, gains=[.7, .8, .9, 1]), 1.0), (0.345, fn('B4', 0.3), 0.35)])[:int(1.5*SR)], -22.5, 'reward')
family('b', kal, [clave('Claves1_Hit_v1_rr1_Mid', -7, 0.02, 0.08), clave('Claves2_Hit_v1_rr1_Mid', -9, 0.02, 0.08)], None)
family('c', mar, [bamboo(0), bamboo(-2)], 'B5')

# ================= level, tidy, measure, write =================
def loud(a):          # loudness that also works for clicks: the louder of the 400 ms and (100 ms - 4 dB) K-weighted windows
    return max(lufs_short(a, 0.4), lufs_short(a, 0.1) - 4)
voice = [load(f'voice/v{i:02d}.mp3') for i in range(8)]
def band_db(a, lo, hi, win=0.05):
    b = lp(hp(a, lo, 3), hi, 3); n = int(win*SR)
    if len(b) < n: b = np.pad(b, (0, n-len(b)))
    c = np.cumsum(np.insert(b*b, 0, 0)); return 10*np.log10(max(float(((c[n:]-c[:-n])/n).max()), 1e-12))
vband = float(np.median([band_db(v, 200, 4000, 0.4) for v in voice])); vloud = float(np.median([lufs_short(v) for v in voice]))
clean = {}
rep = {'voice': {'loudness': round(vloud, 1), 'speech_band_db': round(vband, 1)}, 'sounds': {}}
for (fam, name), (a, lu, cls) in sorted(S.items()):
    a = a - np.mean(a); a = hp(a, 120, 2)
    # trim the tail once it is 62 dB under the peak, then close with a 25 ms fade
    n = int(0.005*SR); e = np.array([peak(a[i:i+n]) for i in range(0, len(a), n)]); keep = np.where(e > peak(a)*10**(-56/20))[0]
    a = fade(a[:min(len(a), (keep[-1]+2)*n)], 0.0003, 0.025)
    a = a*10**((lu - loud(a))/20)
    if peak(a) > 10**(-1.5/20): a = a*10**(-1.5/20)/peak(a)       # never over -1.5 dBFS
    a = np.concatenate([a, np.zeros(int(0.004*SR))])
    clean[(fam, name)] = a
    wav = f'masters/{fam}/{name}.wav'; mp3 = f'mp3/{fam}/{name}.mp3'; save(wav, a); os.makedirs(os.path.dirname(mp3), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k' if cls == 'touch' else '72k', '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', mp3], check=True)
    d = load(mp3); ph = phone(a); i0 = int(np.argmax(np.abs(d) > 0.002))
    rep['sounds'][f'{fam}/{name}'] = dict(cls=cls, ms=round(1000*len(a)/SR), bytes=os.path.getsize(mp3), peak=round(db(peak(a)), 1), loud=round(loud(a), 1), loud_phone=round(loud(ph), 1),
        phone_loss=round(loud(ph)-loud(a), 1), under_voice=round(vloud - lufs_short(a), 1), speech_band_under_voice=round(vband - band_db(a, 200, 4000, 0.4), 1),
        first=round(db(abs(a[0])), 0), last=round(db(peak(a[-int(0.005*SR)-int(0.004*SR):])), 0), max_step=round(db(float(np.max(np.abs(np.diff(a))))), 1),
        mp3_lead_ms=round(1000*i0/SR, 1), mp3_peak=round(db(peak(d)), 1), dc=round(db(abs(np.mean(a))), 0), centroid=round(centroid(a)))
# ---- one file for the app: every sound end to end with 90 ms of silence between, and the list of where each one starts
order = sorted(clean, key=lambda k: (k[0] != 'a', {'touch': 0, 'answer': 1, 'soft': 2, 'reward': 3}[S[k][1+1]], k))
gap = np.zeros(int(0.09*SR)); parts = [np.zeros(int(0.1*SR))]; where = {}; at_ = len(parts[0])
for k in order:
    x = clean[k]; where[k] = (at_, len(x)); parts += [x, gap]; at_ += len(x) + len(gap)
sp = np.concatenate(parts); save('masters/yunhai.wav', sp)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'masters/yunhai.wav', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', BITRATE, '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', 'mp3/yunhai.mp3'], check=True)
d = load('mp3/yunhai.mp3'); first = int(np.argmax(np.abs(d) > 0.004)); firstm = int(np.argmax(np.abs(sp) > 0.004))
man = {'rate': SR, 'first': round(firstm/SR, 5), 'at': {f'{f}/{n}' if f != 'a' else n: [round(o/SR, 4), round(l/SR, 4)] for (f, n), (o, l) in where.items()}}
json.dump(man, open('mp3/yunhai.json', 'w'), separators=(',', ':'))
rep['sprite'] = {'bytes': os.path.getsize('mp3/yunhai.mp3'), 'seconds': round(len(sp)/SR, 2), 'first_onset_master_ms': round(1000*firstm/SR, 2), 'first_onset_mp3_ms': round(1000*first/SR, 2)}
print('sprite', rep['sprite'])
json.dump(rep, open('report.json', 'w'), indent=1)
tot = sum(v['bytes'] for k, v in rep['sounds'].items() if k.startswith('a/'))
print('voice loudness %.1f, speech band %.1f' % (vloud, vband)); print('family a: %d files, %d bytes; all: %d bytes' % (sum(k.startswith('a/') for k in rep['sounds']), tot, sum(v['bytes'] for v in rep['sounds'].values())))
print('%-14s %-7s %5s %6s %6s %6s %6s %7s %7s %5s %5s %6s %5s' % ('sound', 'class', 'ms', 'bytes', 'peak', 'loud', 'phone', 'underV', 'bandUV', 'first', 'last', 'step', 'lead'))
for k, v in rep['sounds'].items(): print('%-14s %-7s %5d %6d %6.1f %6.1f %6.1f %7.1f %7.1f %5.0f %5.0f %6.1f %5.1f' % (k, v['cls'], v['ms'], v['bytes'], v['peak'], v['loud'], v['phone_loss'], v['under_voice'], v['speech_band_under_voice'], v['first'], v['last'], v['max_step'], v['mp3_lead_ms']))
