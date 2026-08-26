import torch
import joblib
import os

filepath = r"c:\Users\Onkar\Desktop\Anagha\DJ Sanghavi\SIH\Project\website2\SIH\model_artifacts\encoder.pt"
vocabpath = r"c:\Users\Onkar\Desktop\Anagha\DJ Sanghavi\SIH\Project\website2\SIH\model_artifacts\vocab.joblib"

print("Vocab:")
try:
    vocab = joblib.load(vocabpath)
    print(vocab)
except Exception as e:
    print("Error loading vocab:", e)

print("\nLoading encoder.pt:")
try:
    # Try JIT
    model = torch.jit.load(filepath)
    print("Successfully loaded as TorchScript / JIT model!")
    print(model)
except Exception as e:
    print("TorchScript load failed, trying torch.load:")
    try:
        model = torch.load(filepath, map_location=torch.device('cpu'))
        print("Successfully loaded via torch.load!")
        print("Type:", type(model))
        if hasattr(model, "state_dict"):
            print("State dict keys:", list(model.state_dict().keys())[:10])
        else:
            print("Model dictionary keys:", list(model.keys())[:10])
    except Exception as e2:
        print("Standard torch.load failed:", e2)
