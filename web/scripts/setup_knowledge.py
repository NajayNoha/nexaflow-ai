"""One-time installation. Run with the interpreter selected for KNOWLEDGE_PYTHON."""
from pathlib import Path
from urllib.request import urlopen
import hashlib
import subprocess
import sys

root = Path(__file__).resolve().parents[1] / ".knowledge"
model = root / "model"
model.mkdir(parents=True, exist_ok=True)
revision = "751bff37182d3f1213fa05d7196b954e230abad9"
base = f"https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/{revision}/"
files = {
    "tokenizer.json":"da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0",
    "onnx/model_quantized.onnx":"afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1",
}
for name, expected in files.items():
    path = model / Path(name).name
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == expected:
        continue
    with urlopen(base + name, timeout=120) as response:
        data = response.read(25_000_000)
    if hashlib.sha256(data).hexdigest() != expected:
        raise RuntimeError(f"Model verification failed for {name}")
    path.write_bytes(data)
subprocess.run([sys.executable, "-m", "pip", "install", "--target", str(root / "lib"),
                "--upgrade", "numpy==2.5.5", "onnxruntime==1.32.0", "tokenizers==0.22.2"], check=True)
subprocess.run([sys.executable, "-I", str(Path(__file__).with_name("embed.py"))],
               input=b'["Local installation check"]', stdout=subprocess.DEVNULL, check=True)
print("Local Knowledge model ready.")
