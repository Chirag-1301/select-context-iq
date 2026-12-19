import { useState, useEffect, useRef } from "react";
import { X, ArrowRight, Info, ChevronDown } from "lucide-react";
import { articles, scenarios } from "../data";
import {
  logPair,
  editArticle,
  choose,
  set,
  simulate,
  useDecision,
  useStore,
} from "./store";
import { faults, payloads, type Decision } from "../engine";
export function Modal({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={drawer ? "drawer" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="p-6">
        <div className="row between mb-5">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Hint({ text }: { text: string }) {
  return (
    <span className="hint" tabIndex={0} aria-label={text}>
      <Info size={15} />
      <span>{text}</span>
    </span>
  );
}
export function Fold({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details>
      <summary>
        {title}
        <ChevronDown size={17} />
      </summary>
      {children}
    </details>
  );
}
export function Tabs({
  names,
  index,
  action,
}: {
  names: string[];
  index: number;
  action: (i: number) => void;
}) {
  return (
    <div className="row flex-wrap my-4">
      {names.map((n, i) => (
        <button
          key={n}
          aria-pressed={index === i}
          className={index === i ? "purple" : "pill"}
          onClick={() => action(i)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
export function Picker() {
  const { a, slot } = useStore();
  return (
    <div className="row flex-wrap">
      <select
        aria-label="Scenario"
        value={a.id}
        onChange={(e) => choose(articles.find((v) => v.id === e.target.value)!)}
      >
        {articles.map((v, i) => (
          <option key={v.id} value={v.id}>
            {scenarios[i]}
          </option>
        ))}
        {a.id === "custom" && <option value="custom">Custom article</option>}
      </select>
      <select
        aria-label="Placement"
        value={slot}
        onChange={(e) => set({ slot: +e.target.value })}
      >
        {a.sections.map((s, i) => (
          <option value={i} key={s.key}>
            {s.slot} {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}
export const stages = [
  "Content discovery",
  "Content extraction",
  "Section mapping",
  "Semantic classification",
  "Brand safety",
  "Hybrid cache",
];
export function Background() {
  const { phase, ready, a, cache } = useStore();
  useEffect(() => {
    if (phase < 0) return;
    const id = setTimeout(() => {
      if (phase < stages.length - 1) set({ phase: phase + 1 });
      else {
        const next = new Map(cache);
        next.set(a.url, classify(a));
        set({ cache: next, phase: -1, ready: true, fault: 1 });
      }
    }, 450);
    return () => clearTimeout(id);
  }, [phase, cache, a]);
  return (
    <button
      className="pink my-3"
      disabled={phase >= 0}
      onClick={() =>
        ready ? (set({ ready: false, fault: 0 }), logPair()) : set({ phase: 0 })
      }
    >
      {ready
        ? "Simulate next ad request"
        : phase >= 0
          ? stages[phase]
          : "Simulate background classification"}{" "}
      <ArrowRight />
    </button>
  );
}
import { classify } from "../engine";
export function Cache({ shared = false }: { shared?: boolean }) {
  const { d, fault, ready, a } = useDecision();
  return (
    <>
      <label>
        Test fallback{" "}
        <select
          value={d.status === "Miss" ? 1 : d.status === "Stale" ? 2 : fault}
          onChange={(e) => {
            simulate(+e.target.value);
            logPair();
          }}
        >
          {faults.map((f, i) => (
            <option key={f} value={i}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <p>
        {d.status}{" "}
        {shared
          ? "· Shared context cache"
          : d.source + " · " + d.latency + " ms simulated"}
      </p>
      <p>
        Content version {a.version} · {d.fallback || "Current profile"}
        {d.status !== "Hit" && !ready ? " · Refresh queued" : ""}
      </p>
      <button className="pill my-2" onClick={editArticle}>
        Simulate article edit
      </button>
      {!shared && ["Miss", "Stale", "Timeout"].includes(d.status) && (
        <Background />
      )}
      <pre suppressHydrationWarning>
        {JSON.stringify(
          ready
            ? useStore.getState().cache.get(useStore.getState().a.url)
            : d.data || { page: null, section: null },
          null,
          2,
        )}
      </pre>
    </>
  );
}
export function Request({ decision }: { decision?: Decision }) {
  const state = useDecision();
  const d = decision ?? state.d;
  const { a } = state,
    [tab, T] = useState(0),
    [partner, P] = useState(0),
    [copied, C] = useState(false);
  const json = JSON.stringify(payloads(a, d, !!partner)[tab], null, 2);
  return (
    <Fold title="Inspect bid request">
      <Tabs
        names={[
          "Incoming request",
          "Contextual enrichment",
          "Outgoing OpenRTB request",
        ]}
        index={tab}
        action={T}
      />
      {tab === 2 && (
        <>
          <Tabs
            names={["Open exchange", "Approved partner"]}
            index={partner}
            action={P}
          />
          <p>
            OpenRTB 2.6 · Content Taxonomy 1.0. Only approved partners receive
            the custom imp.ext.context_iq field for mapped, permitted sections.
          </p>
        </>
      )}
      <pre>{json}</pre>
      <button
        className="pill"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(json);
          } catch {
            const field = document.createElement("textarea");
            field.value = json;
            document.body.append(field);
            field.select();
            document.execCommand("copy");
            field.remove();
          }
          C(true);
          setTimeout(() => C(false), 1500);
        }}
      >
        {copied ? "Copied" : "Copy JSON"}
      </button>
    </Fold>
  );
}
export function Auction({ decision }: { decision?: Decision }) {
  const state = useDecision();
  const d = decision ?? state.d;

  return (
    <>
      <p>
        Page safety → product evidence and a minimum auction score of{" "}
        {d.minScore}/100 → expected CPM. Product, topic, intent and page context
        carry up to 40, 30, 20 and 10 points. Round the sum before adjusting
        CTR. A relevance score of 50 is neutral. Each point shifts baseline CTR
        by 1% relative, capped at ±45%. This simplified auction uses CPC bid ×
        adjusted CTR × 1,000 or direct CPM. External buyers control their own
        bids.
      </p>
      {d.list.map((c) => (
        <div key={c.id} className="note">
          <b>
            {c.brand} · {c.reason}
          </b>
          <p>
            Product + topic + intent + page ={" "}
            {c.parts.map((x) => +x.toFixed(1)).join(" + ")} ≈ {c.score}
          </p>
          {c.reason !== "Eligible" ? (
            <p>
              Excluded from ranking · ₹{c.bid} {c.kind} bid
            </p>
          ) : (
            <>
              {c.kind === "CPC" ? (
                <>
                  CTR {(c.ctr * 100).toFixed(2)}% × {c.modifier.toFixed(2)} ={" "}
                  {(c.predicted * 100).toFixed(3)}%<br />₹{c.bid} ×{" "}
                  {+c.predicted.toFixed(8)} × 1,000
                </>
              ) : (
                <>CPM ₹{c.bid}</>
              )}{" "}
              = ₹{c.expected.toFixed(2)}
            </>
          )}
        </div>
      ))}
    </>
  );
}

export function AuctionLog() {
  const logs = useStore((s) => s.logs);
  return (
    <Fold title={"Auction log · " + logs.length + " simulated requests"}>
      <p>
        Run a paired example for the selected placement. Each event records
        control and treatment separately, even on fallback. Performance uses
        separate aggregate assumptions.
      </p>
      <button className="purple my-3" onClick={logPair}>
        Run paired requests
      </button>
      {logs
        .slice()
        .reverse()
        .map((l) => (
          <div key={l.id} className="note">
            <b>
              {l.strategy} · {l.winner || "No fill"} · {l.delivery}
            </b>
            <p>
              {l.id} · {l.slot} · v{l.version} · Cache {l.cache} · {l.latency}{" "}
              ms simulated
            </p>
            <p>
              {l.safety} · Auction score {l.score ?? "—"} · Bid {l.bid} ·
              Fallback {l.fallback || "None"}
            </p>
          </div>
        ))}
    </Fold>
  );
}
