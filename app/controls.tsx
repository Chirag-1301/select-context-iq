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
  tune,
  useDecision,
  useStore,
} from "./store";
import {
  campaigns,
  dealTerms,
  faults,
  payloads,
  type Decision,
} from "../engine";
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
export function Uplift({ plain }: { plain?: boolean }) {
  const { market, a } = useDecision();
  const live = [1, 0, 2].filter((id) => market.deals[id].on);
  return (
    <label className="uplift">
      Assumed extra conversions beside matching content · {market.uplift}%
      <input
        type="range"
        min="0"
        max="40"
        step="1"
        value={market.uplift}
        onChange={(e) => tune({ market: { uplift: +e.target.value } })}
      />
      {!plain && a.id === "marathon" && (
        <span className="meta">
          {live.length
            ? live
                .map((id) => {
                  const floor = market.deals[id].floor;
                  return (
                    campaigns[id].brand +
                    " needs at least " +
                    dealTerms(id, floor, 0).needed.toFixed(1) +
                    "% to accept the ₹" +
                    floor +
                    " floor."
                  );
                })
                .join(" ")
            : "No deal is live. Open the Deal builder to add one."}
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
        {d.status === "Hit" && d.page ? (
          <p>
            Saved labels · {Object.keys(d.data!.sections).length} sections
            <br />
            {ready ? "Next request" : "Request"} → cache lookup → {d.source} ·{" "}
            {d.local?.topic || d.page.topic} → four checks → auction → log
          </p>
        ) : (
          <p>
            {d.status === "Stale" && entry
              ? "Rejected v" + entry.version + " labels · "
              : ""}
            {d.page
              ? "Deal dropped · Page-level demand continues · Refresh queued"
              : "Page safety unavailable · No ad runs in either group"}
          </p>
        )}
        {d.status === "Hit" && d.mappingFailure && (
          <p>{d.mappingFailure} · Deal dropped · Page-level demand continues</p>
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
        The existing auction ranks open bids by expected CPM. A deal joins only
        after four checks pass. Expected CPM = CPC × assumed CTR × 1,000. A deal
        pays its floor price.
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
          {d.local && (
            <p>
              {c.checks
                .map(([name, ok]) => (ok ? "✓ " : "✗ ") + name)
                .join(" · ")}
            </p>
          )}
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
                {l.safety} · Bid {l.bid} · Fallback {l.fallback || "None"}
              </p>
            </div>
          ))}
      </div>
    </Fold>
  );
}
