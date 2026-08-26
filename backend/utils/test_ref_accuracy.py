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
        
        emb = self.embed_head(x)
        out = self.class_head(emb)
        return emb, out

model = DNAEncoder()
model.load_state_dict(torch.load("model_artifacts/encoder.pt", map_location="cpu"))
model.eval()

vocab = joblib.load("model_artifacts/vocab.joblib")
species_list = joblib.load("model_artifacts/species_list.joblib")
train_species_list = joblib.load("model_artifacts/train_species_list.joblib")
species_embeddings = np.load("model_artifacts/species_embeddings.npy")
species_to_idx = joblib.load("model_artifacts/species_to_idx.joblib")

df_ref = pd.read_csv("model_artifacts/species_taxonomy.csv")

def encode_sequence(seq, vocab, max_len=200):
    indices = [vocab.get(c, 4) for c in seq.upper()[:max_len]]
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    return indices

correct_sim_mean = 0
correct_sim_max = 0
correct_class_mean = 0
correct_class_max = 0
total = 0

for idx, row in df_ref.iterrows():
    seq = row['sequence']
    true_sp = row['species']
    
    if true_sp not in species_to_idx:
        continue
        
    seq_idx = torch.tensor([encode_sequence(seq, vocab)], dtype=torch.long)
    total += 1
    
    with torch.no_grad():
        # Mean
        emb_mean, out_mean = model(seq_idx, "mean")
        emb_np_mean = emb_mean.numpy()[0]
        emb_norm_mean = emb_np_mean / (np.linalg.norm(emb_np_mean) + 1e-9)
        
        ref_norms = np.linalg.norm(species_embeddings, axis=1, keepdims=True) + 1e-9
        normalized_refs = species_embeddings / ref_norms
        sims_mean = np.dot(normalized_refs, emb_norm_mean)
        pred_sim_mean = species_list[np.argmax(sims_mean)]
        if pred_sim_mean == true_sp:
            correct_sim_mean += 1
            
        if true_sp in train_species_list:
            pred_class_mean = train_species_list[out_mean.argmax(1).item()]
            if pred_class_mean == true_sp:
                correct_class_mean += 1
                
        # Max
        emb_max, out_max = model(seq_idx, "max")
        emb_np_max = emb_max.numpy()[0]
        emb_norm_max = emb_np_max / (np.linalg.norm(emb_np_max) + 1e-9)
        sims_max = np.dot(normalized_refs, emb_norm_max)
        pred_sim_max = species_list[np.argmax(sims_max)]
        if pred_sim_max == true_sp:
            correct_sim_max += 1
            
        if true_sp in train_species_list:
            pred_class_max = train_species_list[out_max.argmax(1).item()]
            if pred_class_max == true_sp:
                correct_class_max += 1

print(f"Total checked: {total}")
print(f"Mean Pooling:")
print(f"  CosSim Accuracy: {correct_sim_mean / total * 100:.2f}%")
print(f"  ClassHead Accuracy: {correct_class_mean / total * 100:.2f}%")
print(f"Max Pooling:")
print(f"  CosSim Accuracy: {correct_sim_max / total * 100:.2f}%")
print(f"  ClassHead Accuracy: {correct_class_max / total * 100:.2f}%")
