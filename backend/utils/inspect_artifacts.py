import joblib
import numpy as np
import os

artifacts_dir = r"c:\Users\Onkar\Desktop\Anagha\DJ Sanghavi\SIH\Project\website2\SIH\model_artifacts"

print("Listing and inspecting model artifacts:")
for file in sorted(os.listdir(artifacts_dir)):
    filepath = os.path.join(artifacts_dir, file)
    if file.endswith(".joblib"):
        try:
            data = joblib.load(filepath)
            print(f"\n--- {file} ---")
            print(f"Type: {type(data)}")
            if isinstance(data, (list, dict, set)):
                print(f"Length/Size: {len(data)}")
                if isinstance(data, dict):
                    print(f"Keys (sample): {list(data.keys())[:5]}")
                elif isinstance(data, list):
                    print(f"Sample: {data[:5]}")
            else:
                print(f"Value/Object details: {data}")
        except Exception as e:
            print(f"Error loading {file}: {e}")
    elif file.endswith(".npy"):
        try:
            data = np.load(filepath)
            print(f"\n--- {file} ---")
            print(f"Shape: {data.shape}")
            print(f"Dtype: {data.dtype}")
            print(f"Sample:\n{data[:2]}")
        except Exception as e:
            print(f"Error loading {file}: {e}")
    elif file.endswith(".csv"):
        try:
            import pandas as pd
            df = pd.read_csv(filepath, nrows=5)
            print(f"\n--- {file} ---")
            print(f"Shape: {df.shape} (truncated read)")
            print(f"Columns: {list(df.columns)}")
            print(f"Head:\n{df}")
        except Exception as e:
            print(f"Error loading {file}: {e}")
