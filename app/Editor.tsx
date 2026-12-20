import { useState } from "react";
import { articles, reviseGuide } from "../data";
import { examples, findLabel } from "../labels";
import { classify, cutoff, decide, profile } from "../engine";
import { buyerPreview } from "../buyer";
import { useStore, set, choose } from "./store";
import { Modal } from "./controls";
function Form({ close }: { close: () => void }) {
  const { a, bids, market } = useStore();
  const [title, T] = useState(a.title),
    [heading, H] = useState(a.sections[1].name),
    [text, X] = useState(a.sections[1].text);
  const article = reviseGuide(a, title, heading, text);
  const cache = new Map([[article.url, classify(article)]]);
  const run = (hybrid: boolean) =>
    decide(article, 1, hybrid, cache, 0, bids, false, cutoff, market);
  const label = findLabel(heading, text);
  const rules = profile(heading + " " + text);
  const page = run(false),
    local = run(true);
  const buyer = buyerPreview(article, local, market);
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
        Replace the middle section. The four examples have stored LLM labels.
        Anything you type uses English keyword rules, which can miss paraphrases
        and safety risks. Your text stays on this device.
      </p>
      <div className="row flex-wrap my-3">
        {examples.map(([name, h, t]) => (
          <button
            className="pill"
            key={name}
            type="button"
            onClick={() => {
              H(h);
              X(t);
            }}
          >
            {name}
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
          {label ? "Stored LLM label" : "Keyword rules"} · v{article.version} ·{" "}
          {local.source}
        </small>
        <h3>
          {page.winner?.brand ?? "No fill"} → {local.winner?.brand ?? "No fill"}
        </h3>
        <p>
          Page · {page.page?.topic} · Safety flags ·{" "}
          {page.page?.safety.join(", ") || "None detected"}
        </p>
        <p>
          Section · {local.local?.topic ?? "No distinct product match"} ·{" "}
          {local.reason}
        </p>
        {label && (
          <p>
            LLM label · {label.why} Keyword rules alone ·{" "}
            {rules.topics.length ? rules.topic : "No product match"}
          </p>
        )}
        <p>
          Deal · {buyer.reason} · {buyer.result}
        </p>
      </div>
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
