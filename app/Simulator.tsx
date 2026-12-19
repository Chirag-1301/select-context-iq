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
  Pause,
  RotateCcw,
  ArrowRight,
  ArrowLeftRight,
  ChevronRight,
  ChevronLeft,
  Mountain,
  Activity,
  Layers,
  Check,
  ScanText,
  Globe,
  Target,
  X,
  Radio,
} from "lucide-react";
import { article, articles, examples, scenarios } from "../data";
import { Decision } from "../engine";
import { set, useDecision, useStore, choose, startTour } from "./store";
import {
  Auction,
  Background,
  Cache,
  Fold,
  Hint,
  Modal,
  Request,
  Tabs,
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
  if (!c)
    return (
      <div className="ad fallback">
        Existing targeting · Publisher inventory
      </div>
    );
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
function Result({
  d,
  fit,
  preview,
}: {
  d: Decision;
  fit?: number;
  preview: (c: Winner) => void;
}) {
  const { winner: w, local, page } = d;
  const scope = local?.topic || page?.category || "Unavailable";
  return (
    <article className={d.hybrid ? "result enhanced" : "result baseline"}>
      <div className="row between">
        <h3 className="row">
          {d.hybrid ? <Layers /> : <FileText />}
          {d.hybrid ? "Hybrid targeting" : "Page-level targeting"}
        </h3>
        <small>
          {d.source === "Baseline"
            ? "Fallback"
            : local
              ? "Page + section"
              : "Page only"}
        </small>
      </div>
      <div className="adlabel">ADVERTISEMENT · SIMULATED</div>
      <Creative c={w} preview={preview} />
      <div className="row between outcome">
        <h3>{w ? "Why " + w.brand + "?" : "Existing targeting"}</h3>
        {fit !== undefined && (
          <b className="row">
            Section fit {fit}/100{" "}
            <Hint text="Both ads are evaluated against this same section after selection. This illustrative score does not measure clicks or revenue." />
          </b>
        )}
      </div>
      <p>
        {!w
          ? d.reason
          : page?.safety.length
            ? d.reason
            : local
              ? w.brand +
                " matches “" +
                local.terms[w.id][0] +
                "” and leads the eligible campaigns on expected value."
              : !Object.keys(d.data!.sections).length
                ? "Page context is sufficient. Additional slot profiles are unnecessary."
                : w.brand +
                  " has the highest eligible auction value for the page. The same profile applies to every placement."}
      </p>
      <dl>
        {[
          "Context used",
          "Commercial intent",
          "Brand suitability",
          "Targeting relevance",
          "Context cache",
        ].map((label, i) => (
          <div className="row between" key={label}>
            <dt>{label}</dt>
            <dd>
              {
                [
                  scope,
                  d.ctx?.intent || "Unavailable",
                  w ? "Passed" : "Baseline controls",
                  w ? w.score + "/100" : "—",
                  d.status + " · " + d.latency + " ms simulated",
                ][i]
              }
            </dd>
          </div>
        ))}
      </dl>
      <Fold title="Why this campaign?">
        <p>
          {w
            ? w.product +
              " · " +
              w.objective +
              ". " +
              w.brand +
              " leads at ₹" +
              w.expected.toFixed(2) +
              " expected CPM."
            : "No eligible contextual recommendation."}{" "}
          The existing ad server controls auction execution, pricing and
          delivery.
        </p>
      </Fold>
      <Fold title="Auction calculation">
        <Auction decision={d} />
      </Fold>
      <Fold title="Inspect contextual signals">
        <pre>{JSON.stringify({ source: d.source, page, local }, null, 2)}</pre>
      </Fold>
      <Request decision={d} />
    </article>
  );
}
export default function Simulator() {
  const { a, slot, get, auto, tour, approved, revision, ready } = useDecision();
  const [custom, C] = useState(false),
    [ad, A] = useState<Winner>(),
    [review, R] = useState(false);
  const pairs = a.sections.map((_, i) =>
    comparison(get(i, false), get(i, true)),
  );
  const { page, hybrid, left, right } = pairs[slot],
    s = page.section;
  const go = (i: number) => set({ slot: i, auto: false });
  useEffect(() => {
    if (!useStore.getState().seen) {
      set({ seen: true });
      let first = true;
      try {
        first = !localStorage.getItem("iq-tour-v3");
      } catch {}
      if (first && a === articles[0] && slot === 1) startTour();
    }
    const pause = (e: Event) => {
      if (
        useStore.getState().auto &&
        !(e.target as HTMLElement)?.closest?.(".replay")
      )
        set({ auto: false });
    };
    const events = ["pointerdown", "keydown", "wheel"];
    events.forEach((n) => document.addEventListener(n, pause));
    return () => events.forEach((n) => document.removeEventListener(n, pause));
  }, []);
  useEffect(() => {
    R(false);
    C(false);
    A(undefined);
  }, [revision]);
  useEffect(() => {
    if (!auto || tour >= 0) return;
    const id = setTimeout(
      () => (slot === 2 ? set({ auto: false }) : set({ slot: slot + 1 })),
      3500,
    );
    return () => clearTimeout(id);
  }, [auto, tour, slot]);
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
      <div className="story card">
        <div className="row between storyNav">
          <div className="row mast">
            <Mountain />
            {a.publisher}
          </div>
          <div className="slots row">
            <button
              aria-label="Previous placement"
              onClick={() => go((slot + 2) % 3)}
            >
              <ChevronLeft />
            </button>
            {a.sections.map((item, i) => (
              <button
                key={item.key}
                aria-pressed={slot === i}
                onClick={() => go(i)}
              >
                <b>{item.slot}</b>
                {item.label}
              </button>
            ))}
            <button
              aria-label="Next placement"
              onClick={() => go((slot + 1) % 3)}
            >
              <ChevronRight />
            </button>
          </div>
          <button
            className="replay"
            onClick={() =>
              auto ? set({ auto: false }) : set({ auto: true, slot: 0 })
            }
          >
            {auto ? <Pause /> : <RotateCcw />}
            {auto ? "Pause" : "Replay"}
          </button>
        </div>
        <div className="storyBody">
          <img src={"/" + a.img + ".jpg"} alt="" />
          <div>
            <small>
              {a.img < 5 ? "Training" : "Features"} · 12 Apr 2026 · 4 min read
            </small>
            <h2>{a.title}</h2>
            <div className="passage" aria-live="polite">
              <h3>{s.name}</h3>
              <p>
                {s.text
                  .split(
                    /(running coach|hill repeats|training program\b|GPS|running watch|pace\b|heart rate|running shoes|footwear|hydration|electrolyte drinks|flights|hotels?|laptops?|attack|headphones|smartphone)/gi,
                  )
                  .map((t, j) =>
                    j % 2 && hybrid.local ? <mark key={j}>{t}</mark> : t,
                  )}
              </p>
            </div>
          </div>
        </div>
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
          Page safety overrides local relevance.{" "}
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
          {["Miss", "Stale"].includes(page.status) && <Background />}
          {a.id === "news" && (
            <button className="link" onClick={() => choose(a)}>
              Reset scenario
            </button>
          )}
        </div>
      )}
      <div className={tour === 3 ? "duo touring" : "duo"}>
        <Result d={page} fit={left} preview={A} />
        <Result d={hybrid} fit={right} preview={A} />
      </div>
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
                        {d.hybrid ? "Hybrid" : "Page-level"} ·{" "}
                        {candidate.reason}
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
      set({ tour: -1 });
      window.scrollTo(0, 0);
    },
    next = () => (step === 4 ? end() : set({ tour: step + 1 }));
  useLayoutEffect(() => {
    const update = () => {
      const el = document.querySelector(
        [".story", ".baseline", ".passage", ".duo", ".choices"][step],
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
    try {
      localStorage.setItem("iq-tour-v3", "1");
    } catch {}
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
