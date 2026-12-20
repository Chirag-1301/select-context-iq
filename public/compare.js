// Optional offline latent semantic analysis. No request contains user input.
const model = fetch("/lsa.json").then((r) => r.json());
const descriptions = {
  "Running footwear": "shoes footwear sole grip cushioning comfort feet",
  "Fitness wearables": "gps watch wrist tracker monitors pulse pace distance",
  "Sports hydration": "hydration drink water electrolytes sweat fluids",
};
self.onmessage = async ({ data }) => {
  try {
    const vectors = await model;
    function embed(text) {
      const words = Array.from(
        new Set(text.toLowerCase().match(/[a-z]+/g) || []),
      ).filter((w) => Object.hasOwn(vectors, w));
      const sum = Array(10).fill(0);
      for (const word of words) vectors[word].forEach((n, i) => (sum[i] += n));
      const length = Math.hypot(...sum);
      return {
        unit: sum.map((n) => (length ? n / length : 0)),
        count: words.length,
      };
    }
    const v = embed(data);
    const ranked = Object.entries(descriptions)
      .map(([name, text]) => ({
        name,
        similarity: embed(text).unit.reduce((s, n, i) => s + n * v.unit[i], 0),
      }))
      .sort((a, b) => b.similarity - a.similarity);
    const best = ranked[0];
    const label =
      v.count >= 2 &&
      best.similarity >= 0.55 &&
      best.similarity - ranked[1].similarity >= 0.12
        ? best.name
        : "Abstain · weak or ambiguous match";
    self.postMessage(label + " · top cosine " + best.similarity.toFixed(2));
  } catch {
    self.postMessage("Model unavailable · Rule-based demo only");
  }
};
