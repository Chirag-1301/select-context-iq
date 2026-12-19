import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Footprints,
  FileText,
  ShieldCheck,
  Newspaper,
  TextSearch,
  Info,
  ArrowRight,
  Mountain,
  Activity,
  Layers,
  ScanText,
  X,
} from "lucide-react";
import { article, articles, examples, scenarios } from "../data";
import { Decision } from "../engine";
import { set, useDecision, choose, startTour, endTour } from "./store";
import {
  AuctionLog,
  Auction,
  Background,
  Cache,
  Fold,
  Modal,
  Request,
} from "./controls";
import { Hero } from "./App";
type Winner = Decision["winner"];
const icons = [Footprints, FileText, ShieldCheck, Newspaper, TextSearch];
function Creative({
  c,
  preview,
}: {
  c: Winner;
  preview?: (v: Winner) => void;
}) {
  if (!c) return <div className="ad fallback">No fill · No eligible ad</div>;
  return (
    <motion.div
      className={"ad brand" + c.id}
      key={c.id}
      initial={{ opacity: 0.35 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div>
        <b>{c.brand}</b>
        <h3>{c.line}</h3>
        <span>{c.copy}</span>
        {preview && (
          <button onClick={() => preview(c)}>
            {c.action} <ArrowRight size={14} />
          </button>
        )}
      </div>
      {c.id === 1 ? (
        <div className="watch">
          <div>
            RUN
            <br />
            <strong>5:24</strong>
            <br />
            PACE / KM
            <br />
            ▰▰▰
          </div>
        </div>
      ) : c.id === 2 ? (
        <div className="drink">
          <i>G</i>
        </div>
      ) : (
        <img
          alt=""
          src={"/" + [5, 0, 0, 8, 10, 8, 9, 9, 9, 11, 11, 4, 1][c.id] + ".jpg"}
        />
      )}
    </motion.div>
  );
}
function Custom({ close }: { close: () => void }) {
  const [fields, F] = useState(["", "", "", ""]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (fields.some((s) => !s.trim())) return;
        choose(
          article(
            "custom",
            fields[0],
            "",
            11,
            fields
              .slice(1)
              .map((s, i) => ["Part " + (i + 1), "Section " + (i + 1), s]),
          ),
        );
        set({ hybrid: true });
        close();
      }}
    >
      <p>Offline demonstration classifier · Your text stays in this tab.</p>
      <select
        className="my-4 w-full"
        aria-label="Example"
        defaultValue=""
        onChange={(e) => {
          const a = examples[+e.target.value];
          F([a.title, ...a.sections.map((s) => s.text)]);
        }}
      >
        <option value="" disabled>
          Load an example
        </option>
        {examples.map((a, i) => (
          <option key={i} value={i}>
            {a.title}
          </option>
        ))}
      </select>
      {fields.map((v, i) => (
        <label key={i}>
          {i ? "Section " + i : "Article headline"}
          <textarea
            rows={i ? 3 : 2}
            required
            maxLength={i ? 3000 : 200}
            value={v}
            onChange={(e) =>
              F(fields.map((s, j) => (i === j ? e.target.value : s)))
            }
          />
        </label>
      ))}
      <button className="pink" disabled={fields.some((v) => !v.trim())}>
        Analyse article <ArrowRight />
      </button>
    </form>
  );
}
function comparison(page: Decision, hybrid: Decision) {
  const fit = (d: Decision) =>
    hybrid.local
      ? hybrid.list.find((c) => c.id === d.winner?.id)?.score
      : undefined;
  const left = fit(page),
    right = fit(hybrid);
  return {
    page,
    hybrid,
    left,
    right,
    better: left !== undefined && right !== undefined && right > left,
  };
}
type Pair = ReturnType<typeof comparison>;
function Metrics({ pair }: { pair: Pair }) {
  const [open, show] = useState(false);
  const [above, placeAbove] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pinned = useRef(false);
  const id = "metrics-" + pair.page.section.key;
  const display = () => {
    const b = ref.current!.getBoundingClientRect();
    placeAbove(innerHeight - b.bottom < 325 && b.top > 330);
    show(true);
  };
  const close = () => {
    pinned.current = false;
    show(false);
  };
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!ref.current?.contains(e.target as Node)) close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const values = (d: Decision) => [
    d.local?.topic || d.page?.category || "Unavailable",
    d.ctx?.intent || "—",
    d.winner ? "Passed" : d.page ? "No winner" : "Unverified",
    d.winner ? d.winner.score + "/100" : "—",
    d.winner ? "₹" + d.winner.expected.toFixed(2) : "—",
    d.status,
    d.latency + " ms",
  ];
  const a = values(pair.page),
    b = values(pair.hybrid);
  return (
    <div
      ref={ref}
      className="infoWrap"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") display();
      }}
      onPointerLeave={() => {
        if (!pinned.current) show(false);
      }}
      onBlur={close}
    >
      <button
        aria-label={"More metrics for " + pair.page.section.name}
        aria-expanded={open}
        aria-controls={id}
        onFocus={(e) => {
          if (e.target.matches(":focus-visible")) display();
        }}
        onClick={() => {
          if (pinned.current) close();
          else {
            pinned.current = true;
            display();
          }
        }}
      >
        <Info />
      </button>
      {open && (
        <div
          id={id}
          className={"metricBox " + (above ? "above" : "")}
          role="region"
          aria-label="Placement metrics"
        >
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Page-level</th>
                <th>Hybrid</th>
              </tr>
            </thead>
            <tbody>
              {[
                "Context",
                "Intent",
                "Suitability",
                "Auction score",
                "Expected CPM",
                "Cache",
                "Latency",
              ].map((m, i) => (
                <tr key={m}>
                  <th>{m}</th>
                  <td>{a[i]}</td>
                  <td>{b[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Simulated values. Section fit scores both ads against the same
            paragraph after the auction.
          </p>
        </div>
      )}
    </div>
  );
}
function Explanation({ pair, inspect }: { pair: Pair; inspect: () => void }) {
  const { page, hybrid, left, right, better } = pair;
  const a = page.winner,
    b = hybrid.winner;
  const same = a?.id === b?.id;
  const term = b && hybrid.local?.terms[b.id]?.[0];
  const why = !page.page
    ? page.reason
    : !b
      ? hybrid.list.some((c) => c.reason.includes("attack"))
        ? "Nike is restricted by “attack”. No other eligible campaign matches this paragraph."
        : hybrid.reason
      : !hybrid.local
        ? hybrid.reason
        : page.page.safety.length
          ? hybrid.reason
          : same
            ? "The page favours " +
              b.brand +
              ". This section also matches its " +
              b.product.toLowerCase() +
              " campaign."
            : (a ? a.brand + " wins on the full page. " : "") +
              "Here, “" +
              (term === "gps" ? "GPS" : term || hybrid.local.topic) +
              "” matches " +
              b.brand +
              "’s " +
              b.product.toLowerCase() +
              " campaign.";
  const scored = hybrid.local && !!(a || b);
  return (
    <div className="why">
      <div className="row between">
        <h3>
          {a?.brand || "No fill"} → {b?.brand || "No fill"}
        </h3>
        <Metrics pair={pair} />
      </div>
      <p>{why}</p>
      <div className="measure">
        <div className="row between">
          <b>{scored ? "Section fit" : "Auction score"}</b>
          <span>
            {!b
              ? "Fallback"
              : better
                ? "Better match"
                : same
                  ? "Same match"
                  : "Different match"}
          </span>
        </div>
        {(scored ? [left, right] : [a?.score, b?.score]).map((n, i) => (
          <div key={i} className="meter">
            <span>{i ? "Hybrid" : "Page-level"}</span>
            <div>
              <i style={{ width: (n ?? 0) + "%" }} />
            </div>
            <b>{n === undefined ? "—" : n + "/100"}</b>
          </div>
        ))}
      </div>
      {a && b && (
        <div className="valueLine row between">
          <span>Expected CPM</span>
          <b>
            ₹{a.expected.toFixed(2)} → ₹{b.expected.toFixed(2)}
            {a.expected > 0 && a.id !== b.id && (
              <>
                {" "}
                ({b.expected > a.expected ? "+" : ""}
                {((b.expected / a.expected - 1) * 100).toFixed(1)}%)
              </>
            )}
          </b>
        </div>
      )}
      <button className="link" onClick={inspect}>
        Decision details <ArrowRight />
      </button>
    </div>
  );
}
function Passage({
  d,
  preview,
}: {
  d: Decision;
  preview: (c: Winner) => void;
}) {
  const terms = d.local
    ? [...new Set(d.local.terms.flat())].sort((a, b) => b.length - a.length)
    : [];
  const parts = terms.length
    ? d.section.text
        .trimEnd()
        .split(new RegExp("\\b(" + terms.join("|") + ")\\b", "gi"))
    : [d.section.text.trimEnd()];
  return (
    <div className={d.hybrid ? "copy enhanced" : "copy baseline"}>
      <div className="paragraph">
        <small>{d.hybrid ? "Hybrid targeting" : "Page-level targeting"}</small>
        <h3>{d.section.name}</h3>
        <p>
          <span className="paragraphText">
            {parts.map((v, i) => (i % 2 ? <mark key={i}>{v}</mark> : v))}
            <i className="inlineLine" aria-hidden="true" />
          </span>
        </p>
        <div className="articleLines" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
      <div className="banner">
        <div className="adlabel">ADVERTISEMENT · SIMULATED</div>
        <Creative c={d.winner} preview={preview} />
      </div>
    </div>
  );
}
function Details({ pair }: { pair: Pair }) {
  const { page, hybrid } = pair;
  return (
    <>
      <p>
        1. Enforce page safety. 2. Require product evidence and an auction score
        of at least {page.minScore}/100. 3. Rank eligible bids by expected CPM.
        Section fit compares both ads on the same paragraph after selection.
      </p>
      <div className="duo">
        {[page, hybrid].map((d) => (
          <div key={d.source + String(d.hybrid)} className="note">
            <h3>
              {d.hybrid ? "Hybrid" : "Page-level"} ·{" "}
              {d.winner?.brand || "No fill"}
            </h3>
            <p>{d.reason}</p>
            {d.winner && (
              <p>
                Auction score {d.winner.score}/100 · ₹{d.winner.bid}{" "}
                {d.winner.kind}{" "}
                {d.winner.kind === "CPC" && (
                  <>· {(d.winner.predicted * 100).toFixed(3)}% adjusted CTR</>
                )}{" "}
                · ₹{d.winner.expected.toFixed(2)} expected CPM
              </p>
            )}
            <Fold title="Auction calculation">
              <Auction decision={d} />
            </Fold>
            <Fold title="Inspect contextual signals">
              <pre>
                {JSON.stringify(
                  { source: d.source, page: d.page, local: d.local },
                  null,
                  2,
                )}
              </pre>
            </Fold>
            <Request decision={d} />
          </div>
        ))}
      </div>
      <AuctionLog />
      <Fold title="Campaign relevance comparison">
        <p>
          Targeting scores use the information available to each approach.
          Section fit above compares both winners on the same text. Neither
          score predicts observed performance.
        </p>
        {page.list.map((c) => (
          <div className="note" key={c.id}>
            <b>
              {c.brand} · {c.product}
            </b>
            {[page, hybrid].map((d) => {
              const candidate = d.list.find((v) => v.id === c.id)!;
              return (
                <div
                  key={d.source + String(d.hybrid)}
                  className={"score " + (d.hybrid ? "win" : "")}
                >
                  <div className="row between">
                    <span style={{ color: "inherit" }}>
                      {d.hybrid ? "Hybrid" : "Page-level"} · {candidate.reason}
                    </span>
                    <b>{candidate.score}/100</b>
                  </div>
                  <div>
                    <div style={{ width: candidate.score + "%" }} />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </Fold>
    </>
  );
}
export default function Simulator() {
  const { a, slot, get, tour, approved, revision, ready } = useDecision();
  const [custom, C] = useState(false),
    [ad, A] = useState<Winner>(),
    [review, R] = useState(false);
  const pairs = a.sections.map((_, i) =>
    comparison(get(i, false), get(i, true)),
  );
  const { page } = pairs[slot];
  const [detail, inspect] = useState<number | null>(null);
  useEffect(() => {
    startTour();
  }, []);
  useEffect(() => {
    R(false);
    C(false);
    A(undefined);
    inspect(null);
  }, [revision]);
  const objections = page.list.filter((c) => c.reason.startsWith("Excluded"));
  return (
    <>
      <Hero
        title="One page."
        accent="Multiple contexts."
        desc="Discover how understanding the content around each ad placement can improve advertising relevance."
      >
        <button className="white" onClick={() => C(true)}>
          <ScanText />
          Test your own article <ArrowRight />
        </button>
      </Hero>
      <div className="choices row">
        {scenarios.map((n, i) => {
          const Icon = icons[i];
          return (
            <button
              key={n}
              className={articles[i] === a ? "purple" : "pill"}
              onClick={() => choose(articles[i])}
            >
              <Icon />
              {n}
            </button>
          );
        })}
        <span className="disclosure">
          Independent prototype · Simulated data
        </span>
      </div>

      <div className="row between flex-wrap mb-3">
        <b className="link">
          {
            pairs.filter(
              (p) =>
                p.page.winner &&
                p.hybrid.winner &&
                p.page.winner.id !== p.hybrid.winner.id,
            ).length
          }{" "}
          of {pairs.length} winners changed
        </b>
        <span className="meta">
          Simulated auction values · Publisher revenue depends on fill and
          publisher eCPM.
        </span>
      </div>
      <div className="journal">
        <div>
          <div className="mast row">
            <Mountain />
            {a.publisher}
          </div>
          <h2>{a.title}</h2>
          <small>
            {a.img < 5 ? "Training" : "Features"} &nbsp; · &nbsp; 12 Apr 2026
            &nbsp; · &nbsp; 4 min read
          </small>
        </div>
        <img src={"/" + a.img + ".jpg"} alt="" />
      </div>
      {page.page?.technique && (
        <div className="note">
          <div className="row between flex-wrap">
            <div>
              <b>Flagged keyword “Attack” · Running technique</b>
              <p>
                {approved
                  ? "Exception approved. Nike can compete on relevant placements."
                  : "Nike is restricted until an advertiser approves this sports context."}
              </p>
            </div>
            {approved ? (
              <button
                className="pill"
                onClick={() => {
                  R(false);
                  set({ approved: false });
                }}
              >
                Reset exception
              </button>
            ) : (
              <button className="purple" onClick={() => R(true)}>
                Review recommendation
              </button>
            )}
          </div>
          {review && !approved && (
            <div className="mt-3">
              <p>
                “Attack uphill” describes a running technique. Approve this
                article only. “Armed attack leaves several injured” remains
                blocked under the violence policy.
              </p>
              <button
                className="pink mt-2"
                onClick={() => set({ approved: true })}
              >
                Approve simulated exception
              </button>
            </div>
          )}
        </div>
      )}
      {objections.length > 0 && (
        <p className="note">
          Blocked as intended. Page safety overrides local relevance.{" "}
          {objections.map((c) => c.brand + " · " + c.reason).join(", ")}
        </p>
      )}
      {(!page.page || a.id === "news") && (
        <div className="row between note flex-wrap">
          <p>
            {ready
              ? "Profiles cached. Run the next request to use them."
              : page.page
                ? "Classification complete. Both approaches can retrieve context."
                : page.reason}
          </p>
          {["Miss", "Stale", "Timeout"].includes(page.status) && <Background />}
          {a.id === "news" && (
            <button className="link" onClick={() => choose(a)}>
              Reset scenario
            </button>
          )}
        </div>
      )}

      <div className="spread">
        <div className="columnNames">
          <h3 className="row">
            <FileText />
            Page-level targeting
          </h3>
          <h3 className="row">
            <Layers />
            Hybrid targeting
          </h3>
          <h3 className="row">
            <Activity />
            Why these ads?
          </h3>
        </div>
        {pairs.map((pair, i) => (
          <article
            key={pair.page.section.key}
            className={
              tour === 3 && i === 1 ? "placement tourPair" : "placement"
            }
            data-index={i}
            aria-label={pair.page.section.name}
          >
            <Passage d={pair.page} preview={A} />
            <Passage d={pair.hybrid} preview={A} />
            <Explanation
              pair={pair}
              inspect={() => {
                set({ slot: i });
                inspect(i);
              }}
            />
          </article>
        ))}
      </div>
      {detail !== null && (
        <Modal
          title={pairs[detail].page.section.name}
          close={() => inspect(null)}
        >
          <Details pair={pairs[detail]} />
        </Modal>
      )}
      <div className="row between flex-wrap summary">
        <b>
          {pairs.filter((p) => p.better).length} of {pairs.length} placements
          found a more relevant campaign.
        </b>
        {page.data && (
          <span>
            Page profiles 1 · Additional section profiles{" "}
            {Object.keys(page.data.sections).length}
          </span>
        )}
      </div>
      <div className="card">
        <Fold title="Shared cache inspector">
          <Cache shared />
        </Fold>
        <Link href="/how-it-works" className="link row">
          View integration flow <ArrowRight />
        </Link>
      </div>
      {custom && (
        <Modal drawer title="Test your own article" close={() => C(false)}>
          <Custom close={() => C(false)} />
        </Modal>
      )}
      {ad && (
        <Modal title="Creative preview" close={() => A(undefined)}>
          <Creative c={ad} />
          <p className="mt-3">
            Advertisement · Simulated for illustration only. No clicks are sent.
          </p>
        </Modal>
      )}
      {tour >= 0 && <Tour step={tour} />}
    </>
  );
}
function Tour({ step }: { step: number }) {
  const [r, R] = useState({ left: 0, top: 0, width: 0, height: 0 }),
    tip = useRef<HTMLDivElement>(null);
  const end = () => {
      endTour();
      window.scrollTo(0, 0);
    },
    next = () => (step === 4 ? end() : set({ tour: step + 1 }));
  useLayoutEffect(() => {
    const update = () => {
      const el = document.querySelector(
        [
          ".journal",
          ".placement[data-index='1'] .baseline",
          ".placement[data-index='1'] .enhanced .paragraph",
          ".placement[data-index='1']",
          ".choices",
        ][step],
      )!;
      const rect = el.getBoundingClientRect(),
        height = Math.min(
          rect.height,
          innerHeight - (innerWidth - rect.right > 390 ? 64 : 325),
        );
      window.scrollBy(0, rect.top - 32);
      const b = el.getBoundingClientRect();
      R({ left: b.left, top: b.top, width: b.width, height });
    };
    const main = document.querySelector("main")!;
    main.inert = true;
    const id = setTimeout(update, 65);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") set({ tour: Math.max(0, step - 1) });
    };
    window.addEventListener("resize", update);
    window.addEventListener("keydown", key);
    tip.current?.focus();
    return () => {
      main.inert = false;
      clearTimeout(id);
      window.removeEventListener("resize", update);
      window.removeEventListener("keydown", key);
    };
  }, [step]);
  const side = innerWidth - r.left - r.width > 390;
  return createPortal(
    <div
      className="overlay"
      style={
        {
          "--x": r.left + "px",
          "--y": r.top + "px",
          "--bottom": r.top + r.height + "px",
          "--right": r.left + r.width + "px",
        } as React.CSSProperties
      }
      role="dialog"
      aria-label="Guided tour"
      aria-modal="true"
    >
      <div className="spot" style={r} />
      <div
        ref={tip}
        tabIndex={-1}
        className="tip"
        style={{
          left: side
            ? r.left + r.width + 16
            : Math.max(12, (innerWidth - 360) / 2),
          top: side
            ? Math.max(14, r.top + 40)
            : Math.min(innerHeight - 285, r.top + r.height + 10),
        }}
      >
        <div className="row between">
          <div className="row">
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} style={{ opacity: i === step ? 1 : 0.2 }} />
            ))}
          </div>
          <button aria-label="Dismiss tour" onClick={end}>
            <X />
          </button>
        </div>
        <h3>
          {
            [
              "One article, three different needs.",
              "What page-level targeting misses",
              "Understand the surrounding content",
              "See the difference",
              "Discover how it works",
            ][step]
          }
        </h3>
        <p>
          {
            [
              "Running shoes, fitness watches and hydration each create a different advertising opportunity.",
              "A broad sports profile can miss the topic surrounding a placement. Notice the shoe ad beside watch content.",
              "GPS, running watch, pace and heart rate identify the topic around this placement.",
              "Garmin matches this watch section. Context IQ recommends eligible campaigns while the ad server retains auction and safety controls.",
              "Explore the integration pipeline, test brand safety or simulate a new webpage.",
            ][step]
          }
        </p>
        <div className="row between mt-4">
          {step === 4 ? (
            <Link
              href="/how-it-works"
              onClick={() => {
                end();
                set({ tab: 1 });
              }}
            >
              View integration flow
            </Link>
          ) : (
            <button onClick={() => (step ? set({ tour: step - 1 }) : end())}>
              {step ? "Back" : "Skip tour"}
            </button>
          )}
          <button className="pink" onClick={next}>
            {step === 4 ? "Explore simulator" : "Next"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
