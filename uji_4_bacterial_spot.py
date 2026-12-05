import json
import torch
import timm
from PIL import Image
from pathlib import Path
from safetensors.torch import load_file
from timm.data import create_transform

BASE = Path("sistani-backend/models_pretrained/multicrop/tomato")
FOLDER = Path.home() / "Downloads"
FILES = [FOLDER / f"test{i}.jpg" for i in range(1, 5)]

config = json.loads((BASE / "config.json").read_text(encoding="utf-8"))
labels = config["label_names"]

model = timm.create_model(
    "convnext_small",
    pretrained=False,
    num_classes=config["num_classes"]
)
weights = load_file(str(BASE / "model.safetensors"), device="cpu")
model.load_state_dict(weights, strict=True)
model.eval()

transform = create_transform(
    input_size=(3, 224, 224),
    is_training=False,
    interpolation="bilinear",
    mean=(0.485, 0.456, 0.406),
    std=(0.229, 0.224, 0.225),
    crop_pct=1.0
)

print("\n===== UJI 4 FOTO BACTERIAL SPOT =====")

for foto in FILES:
    print(f"\n--- {foto.name} ---")

    if not foto.exists():
        print("FOTO TIDAK DITEMUKAN!")
        continue

    image = Image.open(foto).convert("RGB")
    tensor = transform(image).unsqueeze(0)

    with torch.inference_mode():
        probabilities = model(tensor).softmax(dim=1)[0]

    top = torch.argsort(probabilities, descending=True)[:3]

    for index in top:
        i = index.item()
        print(f"{labels[i]}: {probabilities[i].item() * 100:.2f}%")

    bacterial_index = labels.index("Bacterial Spot")
    print(
        f"Peringkat Bacterial Spot: "
        f"{(probabilities > probabilities[bacterial_index]).sum().item() + 1}"
    )
    print(
        f"Confidence Bacterial Spot: "
        f"{probabilities[bacterial_index].item() * 100:.2f}%"
    )

print("\n===== SELESAI =====")
