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

vocab = joblib.load("model_artifacts/vocab.joblib")
train_species_list = joblib.load("model_artifacts/train_species_list.joblib")
df = pd.read_csv("model_artifacts/all_sequences.csv")

def encode_sequence(seq, vocab, max_len=200):
    indices = [vocab.get(c, 4) for c in seq.upper()[:max_len]]
    if len(indices) < max_len:
        indices += [vocab.get('PAD', 5)] * (max_len - len(indices))
    return indices

# Check first 50 rows in both train and eval modes
correct_eval = 0
correct_train = 0
total = 0

for idx, row in df.iterrows():
    seq = row['sequence']
    true_sp = row['species']
    
    if true_sp not in train_species_list:
        continue
        
    seq_idx = torch.tensor([encode_sequence(seq, vocab)], dtype=torch.long)
    total += 1
    
    # Eval mode
    model.eval()
    with torch.no_grad():
        _, out = model(seq_idx)
        pred_eval = train_species_list[out.argmax(1).item()]
        if pred_eval == true_sp:
            correct_eval += 1
            
    # Train mode (need a batch of size > 1 because BatchNorm requires variance computation)
    # Let's replicate the input sequence 4 times to form a batch
    batch_idx = seq_idx.repeat(4, 1)
    model.train()
    with torch.no_grad():
        _, out = model(batch_idx)
        pred_train = train_species_list[out[0].argmax().item()]
        if pred_train == true_sp:
            correct_train += 1

    if total >= 100:
        break

print(f"Total evaluated: {total}")
print(f"Eval Mode Accuracy: {correct_eval / total * 100:.2f}%")
print(f"Train Mode Accuracy: {correct_train / total * 100:.2f}%")
