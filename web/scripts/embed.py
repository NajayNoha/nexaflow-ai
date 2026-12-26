"""Embed a bounded batch with local MiniLM. No network or remote code."""
import sys, json, hashlib
from pathlib import Path

root = Path(__file__).resolve().parents[1] / ".knowledge"
sys.path.insert(0, str(root / "lib"))
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

def checked(name, digest):
    path = root / "model" / name
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Unexpected model revision")
    return str(path)

model = checked("model_quantized.onnx", "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1")
tokenizer = Tokenizer.from_file(checked("tokenizer.json", "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0"))
tokenizer.enable_padding()
options = ort.SessionOptions()
options.intra_op_num_threads = 2
session = ort.InferenceSession(model, options, providers=["CPUExecutionProvider"])
items = json.loads(sys.stdin.buffer.read())
if not 1 <= len(items) <= 60:
    sys.exit(2)
for start in range(0, len(items), 8):
    batch = tokenizer.encode_batch(items[start:start+8])
    if any(len(t.ids)>256 for t in batch):
        sys.exit(3)
    ids = np.array([t.ids for t in batch], dtype=np.int64)
    mask = np.array([t.attention_mask for t in batch], dtype=np.int64)
    hidden = session.run(None, {"input_ids":ids,"attention_mask":mask,"token_type_ids":np.zeros_like(ids)})[0]
    pooled = (hidden * mask[:,:,None]).sum(axis=1) / mask.sum(axis=1,keepdims=True)
    vectors = pooled / np.linalg.norm(pooled,axis=1,keepdims=True)
    for vec in vectors:
        print(json.dumps(vec.round(7).tolist()))
