# Small audio helpers on numpy + ffmpeg. All audio is float64 mono or stereo at 44100.
import numpy as np, subprocess, os
SR = 44100
def load(path, mono=True):
    raw = subprocess.run(['ffmpeg','-v','error','-i',path,'-f','f32le','-ac','1' if mono else '2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    return a if mono else a.reshape(-1,2)
def save(path, a, sr=SR):
    a = np.clip(a, -1, 1)
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    ch = 1 if a.ndim == 1 else a.shape[1]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(ch),'-ar',str(sr),'-i','-','-c:a','pcm_s24le',path],input=a.astype(np.float32).tobytes(),check=True)
def db(x): return 20*np.log10(max(float(x),1e-12))
def peak(a): return float(np.max(np.abs(a))) if len(a) else 0.0
def rms(a): return float(np.sqrt(np.mean(a*a))) if len(a) else 0.0
def trim_start(a, thresh_db=-40, pre=0.002):
    th = peak(a)*10**(thresh_db/20); i = int(np.argmax(np.abs(a) > th)); return a[max(0, i-int(pre*SR)):]
def fade(a, fin=0.001, fout=0.03):
    a = a.copy(); n = int(fin*SR); m = int(fout*SR)
    if n: a[:n] *= 0.5-0.5*np.cos(np.pi*np.arange(n)/n)
    if m: a[-m:] *= 0.5+0.5*np.cos(np.pi*np.arange(m)/m)
    return a
def decay(a, t0, tau):
    "leave the first t0 seconds alone, then multiply by exp(-(t-t0)/tau): shortens a tail without a gate"
    t = np.arange(len(a))/SR; g = np.where(t < t0, 1.0, np.exp(-(t-t0)/tau)); return a*g
def cut(a, start, length): return a[int(start*SR):int((start+length)*SR)].copy()
def shift(a, semis):
    "resample to change pitch (and length) like a tape"
    if semis == 0: return a.copy()
    r = 2**(semis/12); n = int(len(a)/r); x = np.arange(n)*r
    return np.interp(x, np.arange(len(a)), a)
def biquad(a, b0,b1,b2,a1,a2):
    y = np.zeros_like(a); x1=x2=y1=y2=0.0
    for i, x in enumerate(a):
        v = b0*x+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1; x1=x; y2=y1; y1=v; y[i]=v
    return y
def _fft_filter(a, gain_of_f):
    n = len(a); N = 1 << int(np.ceil(np.log2(n + SR//4)))
    A = np.fft.rfft(a, N); f = np.fft.rfftfreq(N, 1/SR); return np.fft.irfft(A*gain_of_f(f), N)[:n]
def hp(a, fc, order=2): return _fft_filter(a, lambda f: 1/np.sqrt(1+(fc/np.maximum(f,1e-6))**(2*order)))
def lp(a, fc, order=2): return _fft_filter(a, lambda f: 1/np.sqrt(1+(f/fc)**(2*order)))
def bell(a, fc, gain_db, q=1.0):
    g = 10**(gain_db/20)
    return _fft_filter(a, lambda f: 1+(g-1)/(1+(q*(f/fc-fc/np.maximum(f,1e-6)))**2))
def shelf_hi(a, fc, gain_db):
    g = 10**(gain_db/20); return _fft_filter(a, lambda f: 1+(g-1)*(f/fc)**2/(1+(f/fc)**2))
def phone(a):
    "small phone loudspeaker: 4th order high-pass near 450 Hz, gentle roll above 9 kHz, bump near 3 kHz"
    return bell(lp(hp(a, 450, 2), 9500, 2), 3000, 3, 1.2)
def mix(parts, length=None):
    "parts: list of (start_seconds, array, gain)"
    n = max(int(s*SR)+len(x) for s, x, g in parts); n = max(n, int((length or 0)*SR)); out = np.zeros(n)
    for s, x, g in parts: i = int(s*SR); out[i:i+len(x)] += x*g
    return out
def norm_peak(a, dbfs): return a*(10**(dbfs/20)/max(peak(a),1e-9))
def kweight(a):
    "K-weighting approximated in the frequency domain (BS.1770 shape: high shelf +4 dB above ~1.5 kHz, high-pass ~38 Hz)"
    return _fft_filter(a, lambda f: (1+(10**(4/20)-1)*(f/1681)**2/(1+(f/1681)**2)) * (f/38)**2/np.sqrt(1+(f/38)**4))
def lufs_short(a, win=0.4):
    "loudest 400 ms block, K-weighted, in LUFS-like units (momentary max). Good for comparing short sounds."
    k = kweight(a); n = int(win*SR)
    if len(k) < n: k = np.pad(k, (0, n-len(k)))
    c = np.cumsum(np.insert(k*k, 0, 0)); ms = (c[n:]-c[:-n])/n
    return -0.691 + 10*np.log10(max(float(ms.max()), 1e-12))
def f0(a, lo=80, hi=2500):
    "fundamental by autocorrelation of the first 150 ms after the attack"
    s = a[int(0.02*SR):int(0.17*SR)]; s = s-np.mean(s)
    if len(s) < 2000: s = a - np.mean(a)
    N = 1 << int(np.ceil(np.log2(2*len(s)))); A = np.fft.rfft(s*np.hanning(len(s)), N); ac = np.fft.irfft(np.abs(A)**2)
    a0, b0 = int(SR/hi), int(SR/lo); i = a0 + int(np.argmax(ac[a0:b0])); 
    y0, y1, y2 = ac[i-1], ac[i], ac[i+1]; d = 0.5*(y0-y2)/(y0-2*y1+y2) if (y0-2*y1+y2) else 0
    return SR/(i+d)
def note(f):
    n = 12*np.log2(f/440)+69; r = int(round(n)); return '%s%d%+d' % (['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][r%12], r//12-1, round((n-r)*100))
def centroid(a):
    A = np.abs(np.fft.rfft(a*np.hanning(len(a)))); f = np.fft.rfftfreq(len(a), 1/SR); return float((A*f).sum()/max(A.sum(),1e-12))
def t60ish(a, drop_db=-40):
    "time for the envelope to fall drop_db below its peak"
    n = int(0.01*SR); e = np.array([np.max(np.abs(a[i:i+n])) for i in range(0, len(a)-n, n)]) if len(a) > n else np.array([peak(a)])
    p = int(np.argmax(e)); th = e[p]*10**(drop_db/20); below = np.where(e[p:] < th)[0]
    return (p+below[0])*0.01 if len(below) else len(a)/SR
