"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Tour from "./Tour";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { CirclePlay, RotateCcw, Menu, X } from "lucide-react";
import { reset, autoTour, startTour, useStore } from "./store";
import Simulator from "./Simulator";
import { Flow, Performance } from "./Views";
import Deals from "./Deals";
const pages = [
  ["simulator", "Simulator", "/"],
  ["deals", "Deal builder", "/deals/"],
  ["how-it-works", "Integration", "/how-it-works/"],
  ["performance", "Performance", "/performance/"],
];
export default function App({ route }: { route: string }) {
  const [menu, M] = useState(false);
  const router = useRouter(),
    tour = useStore((s) => s.tour),
    revision = useStore((s) => s.revision);
  function begin() {
    M(false);

    startTour();
  }
  useEffect(() => {
    if (route === "methodology") {
      router.replace("/" + location.search);
      return;
    }
    const url = new URL(location.href);
    const asked = url.searchParams.has("tour");
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      history.replaceState(null, "", url);
    }
    // Links to Integration or Performance open on that page, not on the tour.
    if (asked || route === "simulator") autoTour(asked);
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
            {pages.map(([id, n, href]) => (
              <Link key={n} href={href} onClick={() => M(false)}>
                {(pages.some(([x]) => x === view) ? view : "simulator") ===
                  id && <motion.div layoutId="active" className="active" />}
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

                reset();
                router.push("/");
              }}
            >
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </nav>
        <div key={revision}>
          {view === "performance" ? (
            <Performance />
          ) : view === "deals" ? (
            <Deals />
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
            Sample sections use labels written offline by a large language model
            (Claude) and treated as approved so the demo can run. No person has
            checked them yet. Typed text gets a keyword draft, which cannot
            trigger a deal until you approve it. Keyword safety checks can miss
            risks or flag harmless text, so this is not a production safety
            system. Conversion uplift, bids, bid rate, costs and Media.net’s
            rate are assumptions. An approval lasts until the text changes, or
            180 days. No live ad requests or user profiling. Independent IIM
            Bangalore APM case study by Chirag Khandelwal. Photography from
            Unsplash, fonts via Fontsource. See repository for asset credits.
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
