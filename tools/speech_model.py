"""Builds speech/model: the listening model the app runs on the phone.

Takes the published streaming encoder of k2-fsa's keyword model (zh-en, 3M parameters, 2025-12-20, Apache 2.0, int8 ONNX)
and joins to it the CTC layer of the same checkpoint (read as plain numbers from model.safetensors), so that the network
gives, every 40 ms, how likely each pinyin sound (initials, and finals with their tone) is.

  python3 tools/speech_model.py encoder.int8.onnx model.safetensors out.onnx
"""
import json, struct, sys
import numpy as np, onnx
from onnx import helper as oh, numpy_helper as nh

def tensors(path, names):
    with open(path, 'rb') as f:
        n = struct.unpack('<Q', f.read(8))[0]; head = json.loads(f.read(n)); out = {}
        for k in names:
            h = head[k]; assert h['dtype'] == 'F32'; f.seek(8 + n + h['data_offsets'][0])
            out[k] = np.frombuffer(f.read(h['data_offsets'][1] - h['data_offsets'][0]), '<f4').reshape(h['shape'])
    return out

def build(enc, st, out):
    m = onnx.load(enc); g = m.graph
    w = tensors(st, ['ctc_output.1.weight', 'ctc_output.1.bias'])
    cut = next(i for i, n in enumerate(g.node) if n.name == '/Transpose_86_output_0_QuantizeLinear'); del_ = [n for n in g.node if '/encoder_proj/' in n.name or n.name == '/Transpose_86_output_0_QuantizeLinear']
    for n in del_: g.node.remove(n)
    used = {i for n in g.node for i in n.input}
    for i in [i for i in g.initializer if i.name not in used]: g.initializer.remove(i)
    g.initializer.extend([nh.from_array(w['ctc_output.1.weight'].T.copy(), 'ctc_w'), nh.from_array(w['ctc_output.1.bias'].copy(), 'ctc_b')])
    x = '/Transpose_86_output_0'
    g.node.extend([oh.make_node('MatMul', [x, 'ctc_w'], ['ctc_m']), oh.make_node('Add', ['ctc_m', 'ctc_b'], ['ctc_a']), oh.make_node('LogSoftmax', ['ctc_a'], ['logp'], axis=-1)])
    old = next(o for o in g.output if o.name == 'encoder_out'); i = list(g.output).index(old); g.output.remove(old)
    g.output.insert(i, oh.make_tensor_value_info('logp', 1, ['N', 'T', 263])); g.output.append(oh.make_tensor_value_info(x, 1, ['N', 'T', 128]))
    onnx.checker.check_model(m); onnx.save(m, out)

if __name__ == '__main__': build(*sys.argv[1:4])
