import json
import torch
import timm
from PIL import Image
from pathlib import Path
from safetensors.torch import load_file
from timm.data import create_transform

BASE = Path("sistani-backend/models_pretrained/multicrop/tomato")
FOTO = Path.home() / "Downloads" / "test1.jpg"

# Baca konfigurasi dan kelas
config = json.loads((BASE / "config.json").read_text(encoding="utf-8"))
labels = config["label_names"]

# Bangun model dan muat bobot
model = timm.create_model(
    "convnext_small",
    pretrained=False,
    num_classes=config["num_classes"]
)
weights = load_file(str(BASE / "model.safetensors"), device="cpu")
model.load_state_dict(weights, strict=True)
model.eval()

# Preprocessing sesuai konfigurasi model
transform = create_transform(
    input_size=(3, 224, 224),
    is_training=False,
    interpolation="bilinear",
    mean=(0.485, 0.456, 0.406),
    std=(0.229, 0.224, 0.225),
    crop_pct=1.0
)

# Baca foto dan prediksi
if not FOTO.exists():
    raise FileNotFoundError(f"Foto tidak ditemukan: {FOTO}")

image = Image.open(FOTO).convert("RGB")
tensor = transform(image).unsqueeze(0)

with torch.inference_mode():
    probabilities = model(tensor).softmax(dim=1)[0]

top = torch.argsort(probabilities, descending=True)[:3]

print("\n===== HASIL TES CONVNEXT TOMATO =====")
print("Foto:", FOTO)
print("Ukuran foto:", image.size)
print("\n3 prediksi teratas:")

for index in top:
    i = index.item()
    print(f"{labels[i]}: {probabilities[i].item() * 100:.2f}%")

print("\nCatatan: confidence bukan jaminan diagnosis benar.")

