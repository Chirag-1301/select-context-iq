"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import { CirclePlay, RotateCcw, Menu, X } from "lucide-react";
import { useStore, reset, startTour, set } from "./store";
import Simulator from "./Simulator";
import { Flow, Method, Performance } from "./Views";
const paths = ["simulator", "how-it-works", "performance", "methodology"];
export default function App({ route }: { route: string }) {
  const [menu, M] = useState(false),
    index = paths.indexOf(route);
  const tour = useStore((s) => s.tour);
  useEffect(() => {
    M(false);
    if (index) set({ tour: -1, auto: false });
  }, [index]);
  return (
    <MotionConfig reducedMotion="user">
      <main>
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
            {["Simulator", "How it works", "Performance", "Methodology"].map(
              (n, i) => (
                <Link
                  key={n}
                  href={i ? "/" + paths[i] : "/"}
                  onClick={() => M(false)}
                >
                  {index === i && (
                    <motion.div layoutId="active" className="active" />
                  )}
                  <span>{n}</span>
                </Link>
              ),
            )}
          </div>
          <div className={"actions row " + (menu ? "open" : "")}>
            <Link
              className="tour row"
              href="/"
              onClick={() => {
                M(false);
                startTour();
              }}
            >
              <CirclePlay />
              Take a tour
            </Link>
            <Link
              className="row"
              href="/"
              onClick={() => {
                M(false);
                reset();
              }}
            >
              <RotateCcw /> Reset demo
            </Link>
          </div>
        </nav>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {index === 0 ? (
            <Simulator />
          ) : index === 1 ? (
            <Flow />
          ) : index === 2 ? (
            <Performance />
          ) : (
            <Method />
          )}
        </motion.div>
        <footer>
          Independent prototype · Simulated data · Illustrative brands only. No
          affiliation or endorsement.
        </footer>
      </main>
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
