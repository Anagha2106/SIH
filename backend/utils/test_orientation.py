import torch
import torch.nn as nn
import torch.nn.functional as F
import joblib
import numpy as np
import pandas as pd

class DNAEncoder(nn.Module):
    def __init__(self):
        super().__init__()
        self.token_embed = nn.Embedding(6, 32)
        self.conv1 = nn.Conv1d(32, 128, 5)
        self.bn1 = nn.BatchNorm1d(128)
        self.conv2 = nn.Conv1d(128, 128, 5)
        self.bn2 = nn.BatchNorm1d(128)
        self.conv3 = nn.Conv1d(128, 128, 5)
        self.bn3 = nn.BatchNorm1d(128)
        
        self.embed_head = nn.Sequential(
            nn.Linear(128, 2048),
            nn.ReLU(),
            nn.Identity(),
            nn.Linear(2048, 64)
        )
        self.class_head = nn.Linear(64, 736)

    def forward(self, x):
        x = self.token_embed(x).transpose(1, 2)
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = F.relu(self.bn3(self.conv3(x)))
        x = x.mean(dim=2)
        emb = self.embed_head(x)
        out = self.class_head(emb)
        return emb, out

model = DNAEncoder()
model.load_state_dict(torch.load("model_artifacts/encoder.pt", map_location="cpu"))
model.eval()

vocab = joblib.load("model_artifacts/vocab.joblib")
train_species_list = joblib.load("model_artifacts/train_species_list.joblib")
df = pd.read_csv("model_artifacts/all_sequences.csv")

def get_reverse_complement(seq):
    pairs = {"A": "T", "T": "A", "C": "G", "G": "C", "N": "N"}
    rc = "".join(pairs.get(base, "N") for base in reversed(seq.upper()))
    return rc

def get_complement(seq):
    pairs = {"A": "T", "T": "A", "C": "G", "G": "C", "N": "N"}
    c = "".join(pairs.get(base, "N") for base in seq.upper())
    return c

def encode_sequence(seq, vocab, max_len=200):
    indices = [vocab.get(c, 4) for c in seq.upper()[:max_len]]
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    return indices

results = {"original": 0, "reverse": 0, "complement": 0, "rev_comp": 0}
total_checked = 0

for idx, row in df.iterrows():
    seq = row['sequence']
    true_sp = row['species']
    
    if true_sp not in train_species_list:
        continue
        
    total_checked += 1
    
    variants = {
        "original": seq,
        "reverse": seq[::-1],
        "complement": get_complement(seq),
        "rev_comp": get_reverse_complement(seq)
    }
    
    for name, v_seq in variants.items():
        seq_idx = torch.tensor([encode_sequence(v_seq, vocab)], dtype=torch.long)
        with torch.no_grad():
            _, out = model(seq_idx)
            pred_class = train_species_list[out.argmax(1).item()]
            if pred_class == true_sp:
                results[name] += 1
                
    if total_checked >= 200:
        break

print(f"Total checked: {total_checked}")
for name, correct in results.items():
    print(f"{name} accuracy: {correct / total_checked * 100:.2f}%")
