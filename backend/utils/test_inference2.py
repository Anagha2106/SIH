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
        x = self.token_embed(x)
        x = x.transpose(1, 2)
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

model = DNAEncoder()
model.load_state_dict(torch.load("model_artifacts/encoder.pt", map_location="cpu"))
model.eval()

vocab = joblib.load("model_artifacts/vocab.joblib")
train_species_list = joblib.load("model_artifacts/train_species_list.joblib")
species_list = joblib.load("model_artifacts/species_list.joblib")
species_embeddings = np.load("model_artifacts/species_embeddings.npy")

df = pd.read_csv("model_artifacts/all_sequences.csv")

def encode_sequence(seq, vocab, max_len=200):
    seq = seq.upper()
    indices = []
    for char in seq:
        if char in vocab:
            indices.append(vocab[char])
        else:
            indices.append(vocab.get('N', 4))
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    else:
        indices = indices[:max_len]
    return indices

correct_mean_class = 0
correct_max_class = 0
correct_mean_sim = 0
correct_max_sim = 0
total_checked = 0

# Check first 200 rows of all_sequences.csv
for idx, row in df.iterrows():
    seq = row['sequence']
    true_sp = row['species']
    
    # Check if the true species is in train_species_list
    if true_sp not in train_species_list:
        continue
        
    seq_idx = torch.tensor([encode_sequence(seq, vocab)], dtype=torch.long)
    total_checked += 1
    
    with torch.no_grad():
        # Test Mean
        emb, out = model(seq_idx, pooling="mean")
        pred_class = train_species_list[out.argmax(1).item()]
        if pred_class == true_sp:
            correct_mean_class += 1
            
        emb_np = emb.numpy()[0]
        emb_norm = emb_np / (np.linalg.norm(emb_np) + 1e-9)
        ref_norms = np.linalg.norm(species_embeddings, axis=1, keepdims=True) + 1e-9
        normalized_refs = species_embeddings / ref_norms
        similarities = np.dot(normalized_refs, emb_norm)
        pred_sim = species_list[np.argmax(similarities)]
        if pred_sim == true_sp:
            correct_mean_sim += 1
            
        # Test Max
        emb, out = model(seq_idx, pooling="max")
        pred_class = train_species_list[out.argmax(1).item()]
        if pred_class == true_sp:
            correct_max_class += 1
            
        emb_np = emb.numpy()[0]
        emb_norm = emb_np / (np.linalg.norm(emb_np) + 1e-9)
        similarities = np.dot(normalized_refs, emb_norm)
        pred_sim = species_list[np.argmax(similarities)]
        if pred_sim == true_sp:
            correct_max_sim += 1

    if total_checked >= 200:
        break

print(f"Total checked: {total_checked}")
print(f"Mean Pooling:")
print(f"  ClassHead Accuracy: {correct_mean_class / total_checked * 100:.2f}%")
print(f"  CosSim Accuracy: {correct_mean_sim / total_checked * 100:.2f}%")
print(f"Max Pooling:")
print(f"  ClassHead Accuracy: {correct_max_class / total_checked * 100:.2f}%")
print(f"  CosSim Accuracy: {correct_max_sim / total_checked * 100:.2f}%")
