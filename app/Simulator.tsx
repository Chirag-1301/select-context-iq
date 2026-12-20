import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Footprints,
  FileText,
  ShieldCheck,
  Info,
  ArrowRight,
  Mountain,
  Activity,
  Layers,
} from "lucide-react";
import { articles, scenarios } from "../data";
import Editor from "./Editor";
import {
  Decision,
  summarize,
  delta,
  percent,
  economics,
  matchCTR,
} from "../engine";
import { set, useDecision, choose } from "./store";
import { AuctionLog, Auction, Cache, Fold, Modal, Request } from "./controls";
import { Hero } from "./App";
type Winner = Decision["winner"];
const icons = [Footprints, FileText, ShieldCheck];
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
    d.mappingFailure ?? d.status,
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
            Rule-based demo · Simulated values. Section fit scores both ads
            against the same paragraph after the auction.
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
  const why =
    hybrid.local && a ? page.reason + " " + hybrid.reason : hybrid.reason;
  const scored = hybrid.local && !!(a || b);
  return (
    <div className="why">
      <div className="row between">
        <h3>
          {!a && !b
            ? "No fill"
            : (a?.brand || "No fill") + " → " + (b?.brand || "No fill")}
        </h3>
        <Metrics pair={pair} />
      </div>
      <p>{why}</p>
      <div className="measure">
        <div className="row between">
          <b>{scored ? "Section fit" : "Auction score"}</b>
          <span>
            {!b
              ? "No paid fill"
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
            {" (" + percent(delta(a.expected, b.expected)) + ")"}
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
        {d.house ? (
          <>
            <div className="adlabel">
              APPROVED HOUSE MESSAGE · NO PAID FILL · ₹0
            </div>
            <div className="ad fallback">
              Reading tip · Bookmark this guide for later.
            </div>
          </>
        ) : (
          <>
            <div className="adlabel">ADVERTISEMENT · SIMULATED</div>
            <Creative c={d.winner} preview={preview} />
          </>
        )}
      </div>
    </div>
  );
}
function Details({ pair }: { pair: Pair }) {
  const { page, hybrid } = pair;
  const threshold = matchCTR(page, hybrid);
  return (
    <>
      <div className="scoring">
        <small>
          Decision details · Rule-based demo · {hybrid.section.name}
        </small>
        <h3>Product 40 · Topic 30 · Intent 20 · Page 10</h3>
        <p>
          Enforce page safety first. Product match required · Minimum score{" "}
          {page.minScore}/100. Rank eligible bids by expected CPM.
        </p>
        <div className="candidates">
          {hybrid.list.map((c) => (
            <div key={c.id} className="note">
              <b>
                {c.brand} · ₹{c.bid} {c.kind} · {c.score}/100
              </b>
              <p>{c.reason}</p>
            </div>
          ))}
        </div>
        <p>
          Illustrative bid comparison · Fixed CTR for each CPC bid across both
          strategies. Scores govern eligibility only.
        </p>
      </div>
      {page.winner && hybrid.winner && (
        <div className="note pricing">
          <b>
            Slot expected CPM · ₹{page.winner.expected.toFixed(2)} → ₹
            {hybrid.winner.expected.toFixed(2)} (
            {percent(delta(page.winner.expected, hybrid.winner.expected))})
          </b>
          <p>
            {page.reason} {hybrid.reason}
          </p>
          {hybrid.section.key === "marathon-1" &&
            hybrid.local &&
            hybrid.winner.id === 1 && (
              <>
                <p>
                  {threshold === null
                    ? "A zero CPC has no finite positive break-even CTR."
                    : "At ₹" +
                      hybrid.winner.bid +
                      " CPC, Garmin needs " +
                      threshold.toFixed(3) +
                      "% CTR to match " +
                      page.winner.brand +
                      " at ₹" +
                      page.winner.bid +
                      " and " +
                      (page.winner.ctr * 100).toFixed(2) +
                      "% CTR."}
                </p>
                <p>
                  A closer match can earn less at equal CTR. In Buyer view, a
                  GPS deal limits access to the curated opportunity. Ordinary
                  bids can still compete separately.
                </p>
              </>
            )}
        </div>
      )}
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
                  <>· {(d.winner.ctr * 100).toFixed(2)}% assumed CTR</>
                )}{" "}
                · ₹{d.winner.expected.toFixed(2)} expected CPM
              </p>
            )}
            <Fold title="Auction calculation">
              <Auction decision={d} />
            </Fold>
            <Fold title="Technical details · contextual signals">
              <pre>
                {JSON.stringify(
                  { source: d.source, page: d.page, local: d.local },
                  null,
                  2,
                )}
              </pre>
            </Fold>
            <Link
              className="link"
              href="/how-it-works/"
              onClick={() => set({ hybrid: d.hybrid })}
            >
              Integration details · {d.hybrid ? "Hybrid" : "Page-level"}
            </Link>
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
  const { a, slot, get, tour, revision, ready } = useDecision();
  const [ad, A] = useState<Winner>();
  const pairs = a.sections.map((_, i) =>
    comparison(get(i, false), get(i, true)),
  );
  const { switches, lost, gained, pageFilled, hybridFilled } = summarize(pairs);
  const { page } = pairs[slot];
  const stats = economics(pairs);
  const [detail, inspect] = useState<number | null>(null);
  useEffect(() => {
    A(undefined);
    inspect(null);
  }, [revision]);
  const objections = page.list.filter((c) => c.reason.startsWith("Excluded"));
  return (
    <>
      <Hero
        title="One page."
        accent="Multiple contexts."
        desc="Rule-based demo · Compare nearby context with page-level targeting at fixed CTR."
      ></Hero>
      <div className="choices row">
        {scenarios.slice(0, 3).map((n, i) => {
          const Icon = icons[i];
          return (
            <button
              key={n}
              className={articles[i].id === a.id ? "purple" : "pill"}
              onClick={() => choose(articles[i])}
            >
              <Icon />
              {n}
            </button>
          );
        })}
        {a.id === "marathon" && <Editor />}
        <span className="disclosure">
          Independent prototype · Simulated data
        </span>
      </div>

      <div className="row between flex-wrap mb-3">
        <div className="link font-bold">
          {!lost && !gained && pageFilled === pairs.length
            ? switches + " of " + pairs.length + " winners changed"
            : switches +
              " advertiser switch" +
              (switches === 1 ? "" : "es") +
              " · " +
              lost +
              " lost fill" +
              (lost === 1 ? "" : "s") +
              (gained
                ? " · " + gained + " gained fill" + (gained === 1 ? "" : "s")
                : "")}
          <p>
            Page-level · {pageFilled} of {pairs.length} slots filled &nbsp; /
            &nbsp; Hybrid · {hybridFilled} of {pairs.length} slots filled
          </p>
        </div>
        <span className="meta">
          Rule-based demo · Publisher revenue depends on fill and publisher
          eCPM.
        </span>
      </div>
      {ready && (
        <p className="note">
          Preview · Reclassified v{a.version}. Run the next ad request to log
          this result.
        </p>
      )}
      {a.id === "marathon" && (
        <div className="note average">
          <small>
            Synthetic · Illustrative bid comparison · Three equally weighted
            slots
          </small>
          <h3>
            {stats.headline} {stats.change !== null && percent(stats.change)}
          </h3>
          <p>
            Assumed CTR 0.50% · Expected CPM = CPC × CTR × 1,000. Each slot has
            its own baseline. Publisher outcomes are modelled separately.
          </p>
        </div>
      )}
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
      {objections.length > 0 && (
        <p className="note safetyBlock">
          <b>{a.title}</b>
          <br />
          {page.page?.safety.includes("Flight disruption")
            ? "Aero North excludes flight disruptions across the page, even beside “" +
              a.sections[0].name +
              "”. Other campaigns must pass their own checks. "
            : "Page safety overrides local relevance. "}
          {!page.page?.safety.includes("Flight disruption") &&
            objections.map((c) => c.brand + " · " + c.reason).join(", ")}
        </p>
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
              tour === 0 && i === 1 ? "placement tourPair" : "placement"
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
      {tour === 1 && (
        <div className="card">
          <Details pair={pairs[slot]} />
        </div>
      )}
      {detail !== null && pairs[detail] && tour < 0 && (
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
          <Cache />
        </Fold>
        <Link href="/how-it-works" className="link row">
          Integration details <ArrowRight />
        </Link>
      </div>
      {ad && (
        <Modal title="Creative preview" close={() => A(undefined)}>
          <Creative c={ad} />
          <p className="mt-3">
            Advertisement · Simulated for illustration only. No clicks are sent.
          </p>
        </Modal>
      )}
    </>
  );
}
