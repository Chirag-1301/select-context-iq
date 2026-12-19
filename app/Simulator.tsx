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
function DecisionPanel() {
  const { d, a, approved } = useDecision(),
    [review, R] = useState(false);
  return (
    <aside className="card">
      <div className="row between border-b pb-4">
        <h3 className="row">
          <Activity color="#4225a6" />
          Live decision
        </h3>
        <small className="live">
          ● &nbsp; {d.status === "Hit" ? "Active" : d.status}
        </small>
      </div>
      <div aria-live="polite" className="my-5">
        <small>
          SLOT {d.section.slot} &nbsp; / &nbsp;{" "}
          {d.local?.topic || d.section.label}
        </small>
        <h2>
          {d.winner ? "Why " + d.winner.brand + "?" : "Existing targeting"}
        </h2>
        <p>
          {d.status === "Miss"
            ? "Content has not been classified yet. Existing targeting continues while Context IQ processes the article."
            : d.reason}
        </p>
      </div>
      {["Miss", "Stale"].includes(d.status) && <Background />}
      {a.id === "news" && (
        <button className="link" onClick={() => choose(a)}>
          Reset scenario
        </button>
      )}
      {d.page?.safety.length &&
      d.list.some((c) => c.reason.startsWith("Excluded")) ? (
        <div className="note">
          {d.local ? "Local relevance → " : ""}Page restriction →{" "}
          {d.list
            .filter((c) => c.reason.startsWith("Excluded"))
            .map((c) => c.brand)
            .join(", ") || "Policy check"}{" "}
          excluded
        </div>
      ) : null}
      {d.page?.technique &&
        !approved &&
        (review ? (
          <div className="note">
            Sports technique only. “Armed attack leaves several injured” remains
            restricted under the violence rule.
            <button
              className="pink mt-2"
              onClick={() => {
                set({ approved: true });
                R(false);
              }}
            >
              Approve simulated exception
            </button>
          </div>
        ) : (
          <button className="purple mb-3" onClick={() => R(true)}>
            Review recommendation
          </button>
        ))}
      <div className="signals">
        {[Globe, Layers, Target, ShieldCheck].map((I, i) => (
          <div className="row" key={i}>
            <I size={17} />
            {
              [
                "Page context",
                "Local context",
                "Commercial intent",
                "Brand suitability",
              ][i]
            }
            <b className={i === 3 && d.winner ? "green" : ""}>
              {[
                d.page?.category,
                d.local?.topic || (d.page ? "Page only" : undefined),
                d.ctx?.intent,
                d.winner ? (
                  <span key="ok" className="row">
                    <Check size={15} />
                    Passed
                  </span>
                ) : (
                  "Baseline controls"
                ),
              ][i] || "Unavailable"}
            </b>
          </div>
        ))}
      </div>
      {d.data && !Object.keys(d.data.sections).length && (
        <p>Page profiles 1 · Additional section profiles 0</p>
      )}
      {d.list.length > 0 && (
        <>
          <h4 className="row mt-5">
            Campaign relevance{" "}
            <Hint text="Relevance indicates how closely a campaign matches the content. It does not guarantee delivery or conversion." />
          </h4>
          {[...d.list]
            .sort((a, b) => b.score - a.score)
            .map((c) => (
              <div
                className={"score " + (c === d.winner ? "win" : "")}
                key={c.id}
              >
                <div className="row between">
                  <b>
                    {c.brand}{" "}
                    {c.id < 3
                      ? ["Running", "GPS Watch", "Hydration"][c.id]
                      : ""}
                  </b>
                  {c.reason !== "Eligible" && <span>{c.reason}</span>}
                  <b>{c.score}/100</b>
                </div>
                <div>
                  <div style={{ width: c.score + "%" }} />
                </div>
              </div>
            ))}
        </>
      )}
      <p className="meta my-5">
        {d.source} · Cache {d.status.toLowerCase()} · {d.latency} ms simulated
      </p>
      <Fold title="Why this campaign?">
        <p>
          {d.winner
            ? d.winner.product +
              " leads among eligible campaigns. Context IQ recommends candidates. The existing ad server handles pricing, pacing, frequency caps, auction and delivery."
            : "No contextual winner. Standard safety policies remain active."}{" "}
          Repeated winners are one possible outcome of broad targeting.
        </p>
      </Fold>
      <Fold title="View auction calculation">
        <Auction />
      </Fold>
      <Fold title="Inspect contextual signals">
        <Cache />
      </Fold>
      <Request />
      <Link className="link row mt-5" href="/how-it-works">
        View integration flow <ArrowRight />
      </Link>
    </aside>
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
export default function Simulator() {
  const { a, slot, hybrid, d, get, auto, tour, revision } = useDecision();
  const [modal, M] = useState(""),
    [ad, A] = useState<Winner>(),
    [tick, K] = useState(0);
  const box = useRef<HTMLDivElement>(null),
    lock = useRef(0);
  function go(i: number, smooth = true) {
    const el = box.current!,
      top =
        i === 0
          ? 0
          : (el.querySelectorAll("section")[i] as HTMLElement).offsetTop;
    lock.current = Date.now() + 650;
    set({ slot: i });
    el.scrollTo({
      top,
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth"
          : "instant",
    });
  }
  function pause(e?: Event) {
    if ((e?.target as HTMLElement)?.closest?.(".replay")) return;
    if (useStore.getState().auto) set({ auto: false });
  }
  useEffect(() => {
    if (!useStore.getState().seen) {
      let first = true;
      try {
        first = !localStorage.getItem("iq-tour-v2");
      } catch {}
      if (
        first &&
        useStore.getState().a === articles[0] &&
        !useStore.getState().hybrid
      )
        startTour();
      else
        set({
          seen: true,
          auto: !matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
    }
    document.addEventListener("pointerdown", pause, true);
    document.addEventListener("keydown", pause, true);
    document.addEventListener("wheel", pause, true);
    return () => {
      document.removeEventListener("pointerdown", pause, true);
      document.removeEventListener("keydown", pause, true);
      document.removeEventListener("wheel", pause, true);
    };
  }, []);
  useEffect(() => {
    if (!auto || tour >= 0) return;
    const ids = [
      setTimeout(() => go(1), 2100),
      setTimeout(() => set({ hybrid: true }), 4600),
      setTimeout(() => {
        set({ auto: false });
      }, 10500),
    ];
    return () => ids.forEach(clearTimeout);
  }, [auto, tick, tour]);
  useLayoutEffect(() => {
    go(slot, false);
  }, [a, revision]);
  useEffect(() => {
    const el = box.current!;
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lock.current || useStore.getState().tour >= 0) return;
        for (const e of entries)
          if (e.isIntersecting)
            set({ slot: Number((e.target as HTMLElement).dataset.i) });
      },
      { root: el, rootMargin: "0px 0px -55% 0px" },
    );
    el.querySelectorAll("section").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [a]);
  useEffect(() => {
    if (tour >= 0) {
      M("");
      A(undefined);
      go(tour ? 1 : 0, false);
      set({ hybrid: tour >= 2 });
      try {
        localStorage.setItem("iq-tour-v2", "1");
      } catch {}
    }
  }, [tour]);
  const compared = a.sections.map((s, i) => {
    const page = get(i, false),
      local = get(i, true);
    return {
      s,
      page,
      local,
      better:
        (local.winner?.score || 0) >
        (local.list.find((c) => c.id === page.winner?.id)?.score || 0),
    };
  });
  const count = compared.filter((x) => x.better).length;
  return (
    <>
      <Hero
        title="One page."
        accent="Multiple contexts."
        desc="Discover how understanding the content around each ad placement can improve advertising relevance."
      >
        <button className="white" onClick={() => M("Test your own article")}>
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
      <div className="toolbar row between">
        <div className="switch row">
          {["Page-level targeting", "Hybrid targeting"].map((n, i) => (
            <button
              key={n}
              aria-pressed={hybrid === !!i}
              onClick={() => set({ hybrid: !!i })}
            >
              {hybrid === !!i && (
                <motion.div layoutId="mode" className="active" />
              )}
              <span className="row">
                {i ? <Layers /> : <FileText />}
                {n}
              </span>
              <span className="choiceWinner">
                {(i ? compared[slot].local : compared[slot].page).winner
                  ?.brand || "Baseline"}
              </span>
            </button>
          ))}
        </div>
        <button className="link row" onClick={() => M("Placement comparison")}>
          <ArrowLeftRight />
          View comparison
        </button>
        <button
          className="row replay"
          onClick={(e) => {
            if (e.currentTarget.textContent?.includes("Pause")) {
              pause();
              return;
            }
            choose(articles[0]);
            set({ hybrid: false, auto: true });
            go(0, false);
            K(tick + 1);
          }}
        >
          {auto ? <Pause /> : <RotateCcw />}
          {auto ? "Pause" : "Replay"}
        </button>
      </div>
      <div className="gridMain">
        <div className="left">
          <div className="card publisher">
            <div className="row between slots">
              <button
                aria-label="Previous placement"
                onClick={() => go((slot + 2) % 3)}
              >
                <ChevronLeft />
              </button>
              {a.sections.map((s, i) => (
                <button
                  key={s.key}
                  aria-pressed={i === slot}
                  onClick={() => go(i)}
                >
                  <b>{s.slot}</b>
                  {s.label}
                </button>
              ))}
              <button
                aria-label="Next placement"
                onClick={() => go((slot + 1) % 3)}
              >
                <ChevronRight />
              </button>
            </div>
            <div
              className="scroll"
              ref={box}
              onWheel={() => (lock.current = 0)}
              onTouchStart={() => (lock.current = 0)}
            >
              <div className="intro">
                <div className="mast row">
                  <Mountain />
                  {a.publisher}
                </div>
                <div className="lead">
                  <div>
                    <small>
                      {a.img < 5 ? "Training" : "Features"} &nbsp; · &nbsp; 12
                      Apr 2026 &nbsp; · &nbsp; 4 min read
                    </small>
                    <h2>{a.title}</h2>
                    <p>{a.sub}</p>
                  </div>
                  <img src={"/" + a.img + ".jpg"} alt="" />
                </div>
              </div>
              {a.sections.map((s, i) => {
                const v = get(i);
                return (
                  <section
                    key={s.key}
                    data-i={i}
                    onClick={() => set({ slot: i })}
                  >
                    <h3>{s.name}</h3>
                    <p>
                      {s.text
                        .split(
                          /(running coach|hill repeats|training program\b|GPS|running watch|pace\b|heart rate|running shoes|footwear|hydration|electrolyte drinks|flights|hotels?|laptops?|attack|headphones|smartphone)/gi,
                        )
                        .map((t, j) =>
                          j % 2 && v.local ? <mark key={j}>{t}</mark> : t,
                        )}
                    </p>
                    <div className="row between adlabel">
                      ADVERTISEMENT · SIMULATED <b>SLOT {s.slot}</b>
                    </div>
                    <Creative c={v.winner} preview={A} />
                  </section>
                );
              })}
            </div>
          </div>
          <div className="row between summary">
            <b>{count} of 3 placements found a more relevant campaign.</b>
            <button className="link" onClick={() => M("Placement comparison")}>
              View comparison →
            </button>
          </div>
        </div>
        <DecisionPanel key={a.id} />
      </div>
      {modal && (
        <Modal
          title={modal}
          close={() => M("")}
          drawer={modal.startsWith("Test")}
        >
          {modal.startsWith("Test") ? (
            <Custom close={() => M("")} />
          ) : (
            <div className="compare">
              {compared.map(({ s, page, local, better }) => (
                <div className="note" key={s.key}>
                  <small>
                    {s.slot} / {s.label}
                  </small>
                  <p>Page-level</p>
                  <h3>{page.winner?.brand || "Baseline"}</h3>↓<p>Hybrid</p>
                  <h3>{local.winner?.brand || "Baseline"}</h3>
                  <p>
                    {better
                      ? local.reason
                      : page.winner?.brand === local.winner?.brand
                        ? "Unchanged. " + local.reason
                        : local.reason}
                  </p>
                </div>
              ))}
            </div>
          )}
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
    next = () => (step === 3 ? end() : set({ tour: step + 1 }));
  useLayoutEffect(() => {
    const update = () => {
      const el = document.querySelector(
        step === 3
          ? ".choices"
          : step
            ? '.scroll section[data-i="1"]'
            : ".publisher",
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
            {[0, 1, 2, 3].map((i) => (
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
              "See what changes",
              "Discover how it works",
            ][step]
          }
        </h3>
        <p>
          {
            [
              "Running shoes, fitness watches and hydration each create a different advertising opportunity.",
              "A broad sports profile can miss the topic surrounding a placement. Notice the shoe ad beside watch content.",
              "Context IQ uses the surrounding words to recommend a more relevant eligible campaign.",
              "Explore the integration pipeline, test brand safety or simulate a new webpage.",
            ][step]
          }
        </p>
        <div className="row between mt-4">
          {step === 3 ? (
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
            {step === 3 ? "Explore simulator" : "Next"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
