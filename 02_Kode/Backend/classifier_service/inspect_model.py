# inspect_model.py
import os
from tensorflow import keras
from dotenv import load_dotenv
load_dotenv();


model = keras.models.load_model(os.getenv("MODEL_PATH"), compile=False)

print("Input shape :", model.input_shape)
print("Output shape:", model.output_shape)
print("\n5 Layer pertama:")
for layer in model.layers[:5]:
    print(f" - {layer.name} ({layer.__class__.__name__})")
    # Mengecek isi sub-model jika memakai transfer learning (mis. EfficientNet)
    if hasattr(layer, "layers"):
        for sub in layer.layers[:5]:
            print(f"     -> {sub.name} ({sub.__class__.__name__})")

last_layer = model.layers[-1]
activation = getattr(last_layer, "activation", None)
print("\nAktivasi layer terakhir:", activation.__name__ if activation else "Tidak ada")