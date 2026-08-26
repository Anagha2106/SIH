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

    def forward(self, x, pooling="mean"):
        x = self.token_embed(x) # (batch_size, length, 32)
        x = x.transpose(1, 2)   # (batch_size, 32, length)
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = F.relu(self.bn3(self.conv3(x)))
        if pooling == "mean":
            x = x.mean(dim=2)
        elif pooling == "max":
            x = x.max(dim=2)[0]
        emb = self.embed_head(x)
        out = self.class_head(emb)
        return emb, out

# Load model
model = DNAEncoder()
model.load_state_dict(torch.load("model_artifacts/encoder.pt", map_location="cpu"))
model.eval()

# Load metadata
vocab = joblib.load("model_artifacts/vocab.joblib")
species_list = joblib.load("model_artifacts/species_list.joblib")
train_species_list = joblib.load("model_artifacts/train_species_list.joblib")
species_embeddings = np.load("model_artifacts/species_embeddings.npy")
species_to_idx = joblib.load("model_artifacts/species_to_idx.joblib")

# Load sample sequences
df = pd.read_csv("model_artifacts/all_sequences.csv", nrows=10)

def encode_sequence(seq, vocab, max_len=200):
    seq = seq.upper()
    indices = []
    for char in seq:
        if char in vocab:
            indices.append(vocab[char])
        else:
            indices.append(vocab.get('N', 4))
    
    # Pad or truncate
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    else:
        indices = indices[:max_len]
    return indices

for idx, row in df.iterrows():
    seq = row['sequence']
    true_species = row['species']
    
    seq_idx = torch.tensor([encode_sequence(seq, vocab)], dtype=torch.long)
    
    print(f"\nRow {idx} - True Species: {true_species}")
    
    for pool in ["mean", "max"]:
        with torch.no_grad():
            emb, out = model(seq_idx, pooling=pool)
            
            # Predict via CosSim against reference species embeddings
            emb_np = emb.numpy()[0]
            emb_norm = emb_np / (np.linalg.norm(emb_np) + 1e-9)
            ref_norms = np.linalg.norm(species_embeddings, axis=1, keepdims=True) + 1e-9
            normalized_refs = species_embeddings / ref_norms
            similarities = np.dot(normalized_refs, emb_norm)
            
            best_sim_idx = np.argmax(similarities)
            best_similarity = similarities[best_sim_idx]
            pred_species_sim = species_list[best_sim_idx]
            
            # Predict via Class Head direct logits
            probs = F.softmax(out, dim=1).numpy()[0]
            best_class_idx = np.argmax(probs)
            class_prob = probs[best_class_idx]
            pred_species_class = train_species_list[best_class_idx]
            
            print(f"  [{pool} pooling]")
            print(f"    Pred by CosSim: {pred_species_sim} (sim: {best_similarity:.4f})")
            print(f"    Pred by ClassHead: {pred_species_class} (prob: {class_prob:.4f})")
