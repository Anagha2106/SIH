import torch
import torch.nn as nn
import torch.nn.functional as F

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
        
        # We saw embed_head.0 is [2048, 128] and embed_head.3 is [64, 2048]
        # In state_dict we had:
        # embed_head.0.weight, embed_head.0.bias
        # embed_head.3.weight, embed_head.3.bias
        # This implies:
        # embed_head[0] is Linear(128, 2048)
        # embed_head[1] is some activation
        # embed_head[2] is some layer (like Dropout, LayerNorm, etc.)
        # embed_head[3] is Linear(2048, 64)
        # Let's use Sequential to match:
        self.embed_head = nn.Sequential(
            nn.Linear(128, 2048),
            nn.ReLU(),              # index 1
            nn.Identity(),          # index 2 (just placeholder since it has no state dict)
            nn.Linear(2048, 64)     # index 3
        )
        self.class_head = nn.Linear(64, 736)

    def forward(self, x):
        # x shape: (batch_size, length)
        x = self.token_embed(x) # (batch_size, length, 32)
        x = x.transpose(1, 2)   # (batch_size, 32, length)
        x = F.relu(self.bn1(self.conv1(x)))
        x = F.relu(self.bn2(self.conv2(x)))
        x = F.relu(self.bn3(self.conv3(x)))
        x = x.mean(dim=2)       # Global Average Pooling (batch_size, 128)
        emb = self.embed_head(x) # (batch_size, 64)
        out = self.class_head(emb) # (batch_size, 736)
        return emb, out

# Try loading state dict
model = DNAEncoder()
state_dict = torch.load("model_artifacts/encoder.pt", map_location="cpu")

try:
    missing, unexpected = model.load_state_dict(state_dict, strict=False)
    print("Strict=False Load results:")
    print("Missing keys:", missing)
    print("Unexpected keys:", unexpected)
    
    # Check strict load
    model.load_state_dict(state_dict, strict=True)
    print("Successfully loaded state dict strictly!")
except Exception as e:
    print("Strict load failed:", e)
