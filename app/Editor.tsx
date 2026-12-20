import { useState } from "react";
import { articles, reviseGuide } from "../data";
import { examples, findLabel } from "../labels";
import { campaigns, classify, decide, profile } from "../engine";
import { buyerPreview } from "../buyer";
import { useStore, set, choose } from "./store";
import { Modal } from "./controls";
function Form({ close }: { close: () => void }) {
  const { a, bids, market } = useStore();
  const [title, T] = useState(a.title),
    [heading, H] = useState(a.sections[1].name),
    [text, X] = useState(a.sections[1].text);
  const stored = findLabel(heading, text);
  const draft = profile(heading + " " + text);
  const [topic, setTopic] = useState<number | null | "draft">("draft");
  const [tone, setTone] = useState(false),
    [approved, approve] = useState(false);
  // Any edit needs a fresh review.
  const change = (f: (v: string) => void) => (v: string) => {
    f(v);
    setTopic("draft");
    setTone(false);
    approve(false);
  };
  const suggested = draft.topics.find((id) => [1, 0, 2].includes(id)) ?? null;
  const product = topic === "draft" ? suggested : topic;
  const label =
    stored ??
    (approved
      ? {
          product,
          intent: "Product research" as const,
          negative: tone,
          why: "Approved by a reviewer.",
          by: "Reviewed label",
        }
      : undefined);
  const article = reviseGuide(a, title, heading, text, label);
  const cache = new Map([[article.url, classify(article)]]);
  const run = (hybrid: boolean) =>
    decide(article, 1, hybrid, cache, 0, bids, false, market);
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
        Replace the middle section. The four examples were written for this demo
        and have stored LLM labels. Anything you type gets a keyword draft, and
        no deal can run until you approve a label. Your text stays on this
        device.
      </p>
      <div className="row flex-wrap my-3">
        {examples.map(([name, h, t]) => (
          <button
            className="pill"
            key={name}
            type="button"
            onClick={() => {
              change(H)(h);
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
          onChange={(e) => change(T)(e.target.value)}
        />
      </label>
      <label>
        Section heading
        <input
          required
          maxLength={120}
          value={heading}
          onChange={(e) => change(H)(e.target.value)}
        />
      </label>
      <label>
        Section text
        <textarea
          required
          rows={3}
          maxLength={1600}
          value={text}
          onChange={(e) => change(X)(e.target.value)}
        />
      </label>
      {!stored && (
        <div className="note review">
          <b className="block">Review the draft label</b>
          <label>
            Topic
            <select
              value={String(product)}
              onChange={(e) =>
                setTopic(e.target.value === "null" ? null : +e.target.value)
              }
            >
              <option value="null">No product topic</option>
              {[1, 0, 2].map((id) => (
                <option key={id} value={id}>
                  {campaigns[id].product}
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={tone || draft.negative}
              disabled={draft.negative}
              onChange={(e) => setTone(e.target.checked)}
            />
            The text advises against the product or covers harm
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => approve(e.target.checked)}
            />
            I have read the text and approve this label
          </label>
        </div>
      )}
      <div className="note previewResult" aria-live="polite">
        <small>
          {local.local?.by ?? "Page context"} · v{article.version}
        </small>
        <h3>
          {page.winner?.brand ?? "No fill"} → {local.winner?.brand ?? "No fill"}
        </h3>
        <p>
          Page safety · {page.page?.safety.join(", ") || "No risk detected"}
        </p>
        <p>
          Section · {local.local?.topic ?? "No section label"} · {local.reason}
        </p>
        {stored && (
          <p>
            LLM label · {stored.why} Keyword draft ·{" "}
            {draft.topics.length ? draft.topic : "No product topic"}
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
