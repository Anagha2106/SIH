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

    def forward(self, x, pooling_type="mean"):
        x = self.token_embed(x).transpose(1, 2)
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = F.relu(self.bn3(self.conv3(x)))
        
        if pooling_type == "mean":
            x = x.mean(dim=2)
        elif pooling_type == "max":
            x = x.max(dim=2)[0]
        elif pooling_type == "first":
            x = x[:, :, 0]
        elif pooling_type == "last":
            x = x[:, :, -1]
        elif pooling_type == "middle":
            x = x[:, :, x.shape[2] // 2]
        
        emb = self.embed_head(x)
        out = self.class_head(emb)
        return emb, out

model = DNAEncoder()
model.load_state_dict(torch.load("model_artifacts/encoder.pt", map_location="cpu"))
model.eval()

vocab = joblib.load("model_artifacts/vocab.joblib")
species_list = joblib.load("model_artifacts/species_list.joblib")
species_embeddings = np.load("model_artifacts/species_embeddings.npy")
species_to_idx = joblib.load("model_artifacts/species_to_idx.joblib")

df = pd.read_csv("model_artifacts/all_sequences.csv", nrows=10)

def encode_sequence(seq, vocab, max_len=200):
    indices = [vocab.get(c, 4) for c in seq.upper()[:max_len]]
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    return indices

for idx, row in df.iterrows():
    seq = row['sequence']
    true_sp = row['species']
    
    if true_sp not in species_to_idx:
        continue
        
    true_sp_idx = species_to_idx[true_sp]
    true_ref_emb = species_embeddings[true_sp_idx]
    true_ref_emb_norm = true_ref_emb / (np.linalg.norm(true_ref_emb) + 1e-9)
    
    seq_idx = torch.tensor([encode_sequence(seq, vocab)], dtype=torch.long)
    
    print(f"\nRow {idx} - True Species: {true_sp} (Idx: {true_sp_idx})")
    
    for pool in ["mean", "max", "first", "last", "middle"]:
        with torch.no_grad():
            emb, _ = model(seq_idx, pooling_type=pool)
            emb_np = emb.numpy()[0]
            emb_norm = emb_np / (np.linalg.norm(emb_np) + 1e-9)
            
            # Compute cosine similarity with the TRUE species reference embedding
            sim_with_true = np.dot(true_ref_emb_norm, emb_norm)
            print(f"  [{pool}] CosSim with True Ref: {sim_with_true:.4f}")
