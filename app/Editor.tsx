import { useState, useEffect } from "react";
import { articles, reviseGuide } from "../data";
import { classify, decide } from "../engine";
import { buyerPreview } from "../buyer";
import { useStore, set, choose } from "./store";
import { Modal } from "./controls";
const examples = [
  [
    "Paraphrase",
    "Training on the move",
    "A wrist sensor records splits and monitors your pulse on each lap.",
  ],
  [
    "Unrelated",
    "Weekend workshop",
    "Shape clay in a pottery studio and fire the glaze in a kiln.",
  ],
  [
    "Safety exclusion",
    "Race day safety",
    "A GPS watch recorded the route during an accident that left several runners injured.",
  ],
];
function LocalComparison({ text }: { text: string }) {
  const [answer, show] = useState("Loading local model…");
  useEffect(() => {
    show("Loading local model…");
    const fail = () => show("Model unavailable · Rule-based demo only");
    try {
      const worker = new Worker("/compare.js");
      worker.onmessage = (e) => show(e.data);
      worker.onerror = fail;
      const timeout = setTimeout(() => worker.postMessage(text), 180);
      return () => {
        clearTimeout(timeout);
        worker.terminate();
      };
    } catch {
      fail();
    }
  }, [text]);
  return (
    <div className="note">
      <b aria-live="polite">{answer}</b>
      <p>
        Local LSA · Tiny English model (CC0). Compares footwear, wearables and
        hydration descriptions. Abstains below 0.55 cosine, with a margin under
        0.12 or fewer than two known words. Diagnostic only. Safety and auction
        decisions stay rule-based.
      </p>
    </div>
  );
}
function Form({ close }: { close: () => void }) {
  const { a, bids, dealPrice } = useStore();
  const [title, T] = useState(a.title),
    [heading, H] = useState(a.sections[1].name),
    [text, X] = useState(a.sections[1].text),
    [embed, E] = useState(false);
  const article = reviseGuide(a, title, heading, text);
  const cache = new Map([[article.url, classify(article)]]);
  const page = decide(article, 1, false, cache, 0, bids),
    local = decide(article, 1, true, cache, 0, bids);
  const buyer = buyerPreview(article, local, page, 1, dealPrice);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        set({ guide: article });
        choose(article);
        set({ hybrid: true });
        close();
      }}
    >
      <p>
        Replace the middle section. Rule-based demo · English matching can miss
        paraphrases and safety risks. Your text stays on this device.
      </p>
      <div className="row flex-wrap my-3">
        {examples.map(([label, h, t]) => (
          <button
            className="pill"
            key={label}
            type="button"
            onClick={() => {
              H(h);
              X(t);
            }}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="link"
          onClick={() => {
            T(articles[0].title);
            H(articles[0].sections[1].name);
            X(articles[0].sections[1].text);
          }}
        >
          Original
        </button>
      </div>
      <label>
        Article title
        <input
          required
          maxLength={200}
          value={title}
          onChange={(e) => T(e.target.value)}
        />
      </label>
      <label>
        Section heading
        <input
          required
          maxLength={120}
          value={heading}
          onChange={(e) => H(e.target.value)}
        />
      </label>
      <label>
        Section text
        <textarea
          required
          rows={3}
          maxLength={1600}
          value={text}
          onChange={(e) => X(e.target.value)}
        />
      </label>
      <div className="note previewResult" aria-live="polite">
        <small>
          Rule-based demo · v{article.version} · {local.source}
        </small>
        <h3>
          {page.winner?.brand ?? "No fill"} → {local.winner?.brand ?? "No fill"}
        </h3>
        <p>
          Page · {page.page?.topic} · Safety flags ·{" "}
          {page.page?.safety.join(", ") || "None detected"}
        </p>
        <p>
          Section ·{" "}
          {local.local?.topics.length
            ? local.local.topic
            : "No distinct product match"}{" "}
          · {local.reason}
        </p>
        <p>
          SELECT deal preview · {buyer.reason} · {buyer.result}
        </p>
      </div>
      <label className="row">
        <input
          type="checkbox"
          checked={embed}
          onChange={(e) => E(e.target.checked)}
        />
        Compare local embeddings
      </label>
      {embed && <LocalComparison text={heading + " " + text} />}
      <button
        className="pink mt-3"
        disabled={![title, heading, text].every((x) => x.trim())}
      >
        Apply section
      </button>
    </form>
  );
}
export default function Editor() {
  const [open, O] = useState(false);
  return (
    <>
      <button className="pill" onClick={() => O(true)}>
        Test your own section
      </button>
      {open && (
        <Modal title="Test your own section" close={() => O(false)}>
          <Form close={() => O(false)} />
        </Modal>
      )}
    </>
  );
}
