"""Rebuild the tiny local LSA comparison model with Python and NumPy.
Original training examples and resulting weights dedicated to the public
domain under CC0-1.0 https://creativecommons.org/publicdomain/zero/1.0/
"""
import json
from pathlib import Path

import numpy as np

documents = """
running shoes soft sole cushion pavement feet
trail footwear sole traction grip rocky ground
shoes comfort toes fit toe box laces
soft foam soles protect feet cushioning comfort
footwear trainers sneakers absorb shock pavement
running shoes laces soles stride support feet
gps running watch pace heart rate distance
wearable wrist sensor tracks pulse splits distance
fitness tracker monitors heartbeat wrist sensor
gps watch satellite routes tracks speed
wearable records splits wrist pulse route distance
wrist strap measures heartbeat speed laps satellite
track laps pulse monitor pace watch tracker
hydration drink electrolyte replenish fluids sweat
water electrolytes sodium hydration bottles
sports drink salts fluids replace sweat
refill bottle prevent thirst water hydration
water fluids drink stations hydrated
race day hydration replace electrolytes salts
airline flights airport tickets boarding connection
hotel booking travel flights cancellation delay
airport passengers airline disruptions rebook travel
garden compost plants spring soil seeds
pottery ceramics clay kiln glaze studio
children library books school homework learning
cooking kitchen food recipe bread oven
""".strip().splitlines()
vocab = sorted(set(" ".join(documents).split()))
matrix = np.array([[int(w in doc.split()) for w in vocab] for doc in documents])
idf = np.log((1 + len(documents)) / (1 + matrix.sum(axis=0))) + 1
weighted = matrix * idf
_, _, vt = np.linalg.svd(weighted / np.linalg.norm(weighted, axis=1, keepdims=True), full_matrices=False)
vectors = (vt[:10].T * idf[:, None]).round(6)
Path(__file__).with_name("public").joinpath("lsa.json").write_text(json.dumps(dict(zip(vocab, vectors.tolist()))))
