import { useState, useEffect, useRef } from "react";
import { X, ArrowRight, Info, ChevronDown } from "lucide-react";
import { articles, scenarios } from "../data";
import {
  logPair,
  editArticle,
  classifyCurrent,
  nextRequest,
  choose,
  set,
  simulate,
  useDecision,
  useStore,
} from "./store";
import { breakEvenUplift, faults, payloads, type Decision } from "../engine";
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
  expanded,
  title,
  children,
}: {
  expanded?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <details open={expanded}>
      <summary>
        {title}
        <ChevronDown size={17} />
      </summary>
      {children}
    </details>
  );
}
export function Uplift() {
  const { market, get, slot } = useDecision();
  // Use this slot's deal, or the watch slot when the current one has none.
  const d = [slot, 1].map((i) => get(i, true)).find((x) => x.offer);
  const needed =
    d?.offer && d.open ? breakEvenUplift(d.open.expected, d.offer.base) : null;
  return (
    <label className="uplift">
      Assumed extra conversions beside matching content · {market.uplift}%
      <input
        type="range"
        min="0"
        max="40"
        step="1"
        value={market.uplift}
        onChange={(e) =>
          set({ market: { ...market, uplift: +e.target.value } })
        }
      />
      {needed !== null && d?.offer && (
        <span className="meta">
          {d.offer.brand} needs more than {needed.toFixed(2)}% to beat{" "}
          {d.open!.brand}’s open bid.
        </span>
      )}
    </label>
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
        {articles.slice(0, 3).map((v, i) => (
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
  "Section labels",
  "Brand safety",
  "Hybrid cache",
];
export function Cache() {
  const { a, d, phase, cache, logs, ready, hybrid, fault, tour } =
    useDecision();
  const entry = cache.get(a.url);
  const last = [...logs]
    .reverse()
    .find(
      (l) =>
        l.id.startsWith(a.id + "-") &&
        l.slot === d.section.key &&
        l.strategy === (hybrid ? "Hybrid" : "Page-level"),
    );
  useEffect(() => {
    if (phase < 0) return;
    const id = setTimeout(
      () =>
        phase < stages.length - 1
          ? set({ phase: phase + 1 })
          : classifyCurrent(),
      350,
    );
    return () => clearTimeout(id);
  }, [phase, a]);
  return (
    <>
      <div className="cachePanel note" aria-live="polite">
        <small>
          Integration details · {d.section.name} ·{" "}
          {hybrid ? "Hybrid" : "Page-level"}
        </small>
        <h3>
          Last request · v{last?.version ?? a.version} {last?.cache ?? d.status}{" "}
          ·{" "}
          {last?.winner ?? (last ? "No fill" : (d.winner?.brand ?? "No fill"))}
        </h3>
        {last?.fallback && (
          <p>
            {last.fallback} · {last.latency} ms
          </p>
        )}
        <h3>
          Cache now ·{" "}
          {d.status === "Hit" ? "v" + a.version + " ready" : d.status}
        </h3>
        {d.page ? (
          <p>
            Saved profile · {d.page.topic} ·{" "}
            {Object.keys(d.data!.sections).length} section profiles
            <br />
            {ready ? "Next request" : "Request"} → cache lookup → {d.source} ·{" "}
            {d.local?.topic || d.page.topic} → page safety → auction → log
          </p>
        ) : (
          <p>
            {entry && d.status === "Stale"
              ? "Rejected v" + entry.version + " mapping · "
              : ""}
            v{a.version} request · Page safety unverified · Refresh queued
          </p>
        )}
        {d.mappingFailure && (
          <p>{d.mappingFailure} · Verified page fallback · Refresh queued</p>
        )}
        {ready && <p>Fresh profile available for the next request.</p>}
        {tour < 0 && (
          <div className="row flex-wrap mt-3">
            <button
              disabled={phase >= 0}
              className="pill"
              onClick={editArticle}
            >
              Simulate article edit
            </button>
            <button
              disabled={phase >= 0}
              className="purple"
              onClick={() => set({ phase: 0 })}
            >
              {phase < 0 ? "Simulate background classification" : stages[phase]}
            </button>
            <button
              disabled={phase >= 0}
              className="pink"
              onClick={nextRequest}
            >
              Simulate next ad request
            </button>
          </div>
        )}
      </div>
      <label>
        Test fallback{" "}
        <select
          disabled={phase >= 0}
          value={
            fault || (d.status === "Miss" ? 1 : d.status === "Stale" ? 2 : 0)
          }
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
      <Fold title="Technical details · cache">
        <pre suppressHydrationWarning>
          {JSON.stringify(entry ?? null, null, 2)}
        </pre>
      </Fold>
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
      <Fold title="Technical details">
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
        carry up to 40, 30, 20 and 10 points. Scores never change CTR. Expected
        CPM = CPC × fixed assumed CTR × 1,000, or the supplied CPM. External
        buyers control their own bids.
      </p>
      {d.local && (
        <div className="note">
          <b>
            {d.viaDeal ? "Deal wins" : d.open ? "Open bid wins" : "No fill"}
          </b>
          <p>{d.reason}</p>
        </div>
      )}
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
              {d.local ? "No deal for this slot" : "Excluded from ranking"} · ₹
              {c.bid} {c.kind} open bid
            </p>
          ) : (
            <>
              {c.kind === "CPC" ? (
                <>
                  ₹{c.bid} × {(c.ctr * 100).toFixed(2)}% assumed CTR × 1,000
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
  const { logs, tour } = useStore();
  return (
    <Fold
      expanded={tour === 5}
      title={"Auction log · " + logs.length + " simulated requests"}
    >
      <p>
        Run a paired example for the selected placement. Each event records
        control and treatment separately, even on fallback. Performance uses
        separate aggregate assumptions.
      </p>
      <button className="purple my-3" onClick={logPair}>
        Run paired requests
      </button>
      <div className="eventPair">
        {logs
          .slice()
          .reverse()
          .map((l) => (
            <div key={l.id} className="note">
              <b>
                {l.strategy} ·{" "}
                {l.winner ? l.winner + " · " + l.delivery : l.delivery}
              </b>
              <p>
                Request ID {l.id} · Slot ID {l.slot} · Version v{l.version} ·
                Cache {l.cache} · {l.latency} ms simulated
              </p>
              <p>
                {l.expected !== undefined && (
                  <>
                    ₹{l.expected.toFixed(2)} expected CPM ·{" "}
                    {l.ctr !== undefined && (
                      <>{(l.ctr * 100).toFixed(2)}% assumed CTR · </>
                    )}
                  </>
                )}
                {l.safety} · Auction score {l.score ?? "—"} · Bid {l.bid} ·
                Fallback {l.fallback || "None"}
              </p>
            </div>
          ))}
      </div>
    </Fold>
  );
}
