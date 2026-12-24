"""Make data/topics.bin and data/topics.json: what lets Discover answer "weddings" or "technology" on the phone, with no server.

  python3 tools/topics.py MODEL_DIR      MODEL_DIR holds sentence-transformers/all-MiniLM-L6-v2 (Apache 2.0)

Every common English word, every course word (by its meaning) and every chapter (by its title and goal) gets a short vector.
A search adds up the vectors of the words typed and looks for what lies nearest. Needs torch and transformers.
"""
import json, os, re, sys, numpy as np, torch
from transformers import AutoModel, AutoTokenizer
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/data/'; DIM = 64; TOP = 9000
tk = AutoTokenizer.from_pretrained(sys.argv[1]); md = AutoModel.from_pretrained(sys.argv[1]).eval(); torch.set_num_threads(3)
def emb(ts):
    out = []
    for i in range(0, len(ts), 256):
        b = tk(ts[i:i + 256], padding=True, truncation=True, max_length=40, return_tensors='pt')
        with torch.no_grad(): h = md(**b).last_hidden_state
        m = b['attention_mask'][..., None]; v = (h * m).sum(1) / m.sum(1); out.append(torch.nn.functional.normalize(v, dim=1).numpy())
    return np.concatenate(out)
words = json.load(open(R + 'words.json')); units = [u for t in json.load(open(R + 'outline.json')) for u in t['units']]
gloss = [re.sub(r'\([^)]*\)', '', w['g']).split(';')[0].strip(' ,') or w['g'] for w in words]
chap = [f"{u['en']}. {u.get('goal', '')}" for u in units]
raw = [l.strip() for l in open(sys.argv[1] + '/vocab.txt')]
vocab = [w for w in raw if re.fullmatch(r'[a-z]{3,}', w)][:TOP]
seen = set(vocab)
for t in gloss + chap:
    for w in re.findall(r'[a-z]{3,}', t.lower()):
        if w not in seen: seen.add(w); vocab.append(w)
V, W, C = emb(vocab), emb(gloss), emb(chap)
mu = V.mean(0); _, s, vt = np.linalg.svd(np.concatenate([V - mu, np.repeat(W - mu, 3, 0)]), full_matrices=False); P = vt[:DIM].T
def pack(X):
    Y = (X - mu) @ P; Y /= np.linalg.norm(Y, axis=1, keepdims=True); return np.clip(np.round(Y * 200), -127, 127).astype(np.int8)
q = [pack(X) for X in (V, W, C)]
open(R + 'topics.bin', 'wb').write(b''.join(x.tobytes() for x in q))
json.dump({'dim': DIM, 'n': [len(x) for x in q], 'v': ' '.join(vocab), 'k': [w['k'] for w in words]}, open(R + 'topics.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print([len(x) for x in q], sum(x.size for x in q) // 1024, 'KB')
if __name__ == '__main__':
    f = [x.astype(float) / np.linalg.norm(x, axis=1, keepdims=True) for x in q]; at = {w: i for i, w in enumerate(vocab)}
    for t in 'wedding technology food airport health sport money business love weather school anger computer music travel politics animals law cooking environment'.split():
        v = f[0][at[t]]; print(t, '|', ' '.join(words[i]['w'] + ':' + gloss[i][:14] for i in np.argsort(-(f[1] @ v))[:12]), '|', [units[i]['en'] for i in np.argsort(-(f[2] @ v))[:3]])
