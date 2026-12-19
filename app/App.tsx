"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Tour from "./Tour";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { CirclePlay, RotateCcw, Menu, X } from "lucide-react";
import { reset, startTour, useStore } from "./store";
import Simulator from "./Simulator";
import { Flow, Performance } from "./Views";
const paths = ["simulator", "performance"];
export default function App({ route }: { route: string }) {
  const [menu, M] = useState(false);
  const router = useRouter(),
    tour = useStore((s) => s.tour),
    revision = useStore((s) => s.revision);
  const [invite, show] = useState(false);
  function dismiss() {
    show(false);
    try {
      localStorage.setItem("select-tour-v2", "seen");
    } catch {}
  }
  function begin() {
    M(false);
    dismiss();
    startTour();
  }
  useEffect(() => {
    if (route === "methodology") {
      router.replace("/" + location.search);
      return;
    }
    const url = new URL(location.href);
    if (url.searchParams.get("tour") === "1") {
      url.searchParams.delete("tour");
      history.replaceState(null, "", url);
      begin();
    } else if (useStore.getState().tour < 0) {
      try {
        show(!localStorage.getItem("select-tour-v2"));
      } catch {
        show(true);
      }
    }
  }, [route, router]);
  const view =
    tour >= 6
      ? "performance"
      : tour >= 3
        ? "how-it-works"
        : tour >= 0
          ? "simulator"
          : route;
  return (
    <MotionConfig reducedMotion="user">
      <main inert={tour >= 0}>
        <nav className="row between">
          <Link href="/" className="logo row">
            <i>
              {Array.from({ length: 9 }, (_, i) => (
                <em key={i} />
              ))}
            </i>
            SELECT <span>/</span>
            <strong>Context IQ</strong>
          </Link>
          <button
            className="mobile"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => M(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <div className={"links " + (menu ? "open" : "")}>
            {["Simulator", "Performance"].map((n, i) => (
              <Link
                key={n}
                href={i ? "/" + paths[i] : "/"}
                onClick={() => M(false)}
              >
                {(view === "performance" ? 1 : 0) === i && (
                  <motion.div layoutId="active" className="active" />
                )}
                <span>{n}</span>
              </Link>
            ))}
          </div>
          <div className={"actions row " + (menu ? "open" : "")}>
            <button className="tour row" onClick={begin}>
              <CirclePlay />
              Take a tour
            </button>
            <button
              className="row"
              onClick={() => {
                M(false);
                dismiss();
                reset();
                router.push("/");
              }}
            >
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </nav>
        {invite && tour < 0 && (
          <aside className="row flex-wrap invitation">
            <button className="purple" onClick={begin}>
              <CirclePlay />
              Take the 60-second tour
            </button>
            <button onClick={dismiss}>Explore on my own</button>
          </aside>
        )}
        <div key={revision}>
          {view === "performance" ? (
            <Performance />
          ) : view === "how-it-works" ? (
            <Flow />
          ) : (
            <Simulator />
          )}
        </div>
        <footer>
          Independent prototype · Simulated data · Illustrative brands only. No
          affiliation or endorsement.
        </footer>
        <details>
          <summary>Model assumptions and credits</summary>
          <p>
            Illustrative English dictionary scoring. Page exclusions override
            section matches. Unverified safety withholds campaigns requiring
            checks. Section profiles are stored above 0.35 product-vector cosine
            distance. Profiles expire after one hour. No live requests or user
            profiling. Independent IIM Bangalore APM case study by Chirag
            Khandelwal. Photography from Unsplash, fonts via Fontsource. See
            repository for asset credits.
          </p>
        </details>
      </main>
      {tour >= 0 && <Tour step={tour} route={route} />}
    </MotionConfig>
  );
}
export function Hero({
  title,
  accent,
  desc,
  children,
}: {
  title: string;
  accent: string;
  desc: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="row between">
      <svg viewBox="0 0 540 160" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 34 }, (_, i) => (
          <path
            key={i}
            d={
              "M0 " +
              (184 - i * 1.5) +
              " C 210 " +
              (200 - i * 7) +
              " 254 " +
              (-100 + i * 8) +
              " 570 " +
              (52 - i * 3)
            }
            fill="none"
            stroke={i < 10 ? "#D51254" : "#4225A6"}
            strokeOpacity=".25"
          />
        ))}
      </svg>
      <div>
        <h1>
          {title} <span>{accent}</span>
        </h1>
        <p>{desc}</p>
      </div>
      {children}
    </header>
  );
}
