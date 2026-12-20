import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { set, endTour, useDecision, visit, recover } from "./store";
import { experiment, economics, delta, percent } from "../engine";

const targets = [
  ".tourPair",
  ".scoring",
  ".safetyBlock",
  ".cachePanel",
  ".cachePanel",
  ".eventPair",
  ".outcome",
  ".outcome",
];
const headings = [
  "Hybrid contextual targeting",
  "Four checks before a deal",
  "Page safety comes first",
  "Asynchronous classification",
  "Cache invalidation and fallback",
  "Auction logging and measurement",
  "Base case",
  "No uplift, no deal",
];
export default function Tour({ step, route }: { step: number; route: string }) {
  const origin = useRef(typeof window !== "undefined" ? window.scrollY : 0);
  const { a, get, d, values, n, market } = useDecision(),
    router = useRouter();
  const [description, describe] = useState("");
  const panel = useRef<HTMLDivElement>(null),
    last = useRef(0);
  const gps = get(1, true),
    page = get(1, false).winner,
    w = gps.winner;
  const stats = economics(
    a.sections.map((_, i) => ({ page: get(i, false), hybrid: get(i, true) })),
  );
  const { a: base, b } = experiment(n, values[0], values[1]);
  const restored = step === 4 && d.status === "Hit";
  const copy = [
    stats.headline +
      " " +
      percent(stats.change) +
      " across three slots. Garmin pays the ₹" +
      market.deals[1].floor +
      " floor because matched clicks are assumed to convert " +
      market.uplift +
      "% better.",
    gps.reason +
      " Nike and Gatorade fail the topic check here. Nothing is scored or weighted.",
    "Aero North excludes stories about flight disruption. Its deal is withheld even beside a positive paragraph about flights, and Haven’s open bid keeps the slot filled.",
    "Each section is labelled when the article changes. At auction time the server only reads the saved label.",
    restored
      ? "Fresh labels restored the deal. The next request hits v" +
        a.version +
        " and " +
        d.winner?.brand +
        " wins."
      : "The edit makes the saved labels out of date, so the deal is dropped. Nike’s open bid keeps the slot earning.",
    "Every request is logged, with or without the deal. Finish opens Performance, where the value model covers a whole guide.",
    "One watch deal matches about 14% of sections on a running guide. Request RPM rises from ₹" +
      base.rpm.toFixed(2) +
      " to ₹" +
      b.rpm.toFixed(2) +
      ". That covers the running cost by a small margin. It does not pay for an automated build.",
    "With no extra conversions, Garmin cannot afford the floor. The open bid serves, request RPM stays at ₹" +
      b.rpm.toFixed(2) +
      " and Media.net is out only its lookup and label costs.",
  ];
  function finish(destination?: string) {
    endTour();
    if (destination === "performance") set({ configure: true });
    if (destination && destination !== route)
      router.push(destination === "performance" ? "/performance/" : "/");
    requestAnimationFrame(() => {
      if (destination) window.scrollTo(0, 0);
      else {
        window.scrollTo(0, origin.current);
        const trigger = document.querySelector<HTMLButtonElement>(".tour");
        const button = trigger?.offsetWidth
          ? trigger
          : document.querySelector<HTMLButtonElement>(".mobile");
        button?.focus({ preventScroll: true });
      }
    });
  }
  function move(next: number) {
    if (next >= 0 && next <= 7) visit(next);
  }
  useLayoutEffect(() => {
    const tip = panel.current!;
    const target = document.querySelector<HTMLElement>(targets[step]);
    if (!target) return;

    const focus = tip.querySelector<HTMLButtonElement>(".pink")!;
    focus.focus({ preventScroll: true });
    target.classList.add("illuminated");
    describe(target.innerText);
    function place() {
      const h = tip.offsetHeight;
      const room = innerHeight - h - 42;
      target!.style.maxHeight = Math.max(90, room) + "px";
      const box = target!.getBoundingClientRect();
      const top = Math.max(12, (room - box.height) / 2 + 12);
      window.scrollBy({ top: box.top - top, behavior: "instant" });
      tip.style.top =
        Math.min(
          innerHeight - h - 10,
          target!.getBoundingClientRect().bottom + 17,
        ) + "px";
    }
    place();
    const resize = new ResizeObserver(place);
    resize.observe(target);
    resize.observe(tip);
    window.addEventListener("resize", place);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      target.classList.remove("illuminated");
      target.style.maxHeight = "";
    };
  }, [step, restored]);
  return (
    <div
      ref={panel}
      className="guide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guideTitle"
      onClickCapture={(e) => {
        if (e.detail > 1 && Date.now() - last.current < 350)
          e.stopPropagation();
        last.current = Date.now();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") finish();
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        if (e.key === "ArrowLeft") move(step - 1);
        if (e.key === "ArrowRight")
          step === 5 ? finish("performance") : move(step + 1);
        if (e.key === "Tab") {
          const buttons = Array.from(panel.current!.querySelectorAll("button"));
          const index = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          e.preventDefault();
          buttons[
            (index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length
          ].focus();
        }
      }}
    >
      <div key={step} aria-live="polite">
        <div className="row between">
          <small>
            {step < 6
              ? "Feature " + (step + 1) + " of 6"
              : "Performance · " +
                (step === 6 ? "Base case" : "No uplift")}{" "}
            · Simulation
          </small>
          <button onClick={() => finish()}>Skip</button>
        </div>
        <h3 id="guideTitle">{headings[step]}</h3>
        <p>{copy[step]}</p>
        <span className="sr-only">{description}</span>
        <div className="row flex-wrap mt-3">
          {step > 0 && <button onClick={() => move(step - 1)}>Back</button>}
          {step === 4 && !restored && (
            <button className="pill" onClick={recover}>
              Show recovery
            </button>
          )}
          {step === 5 && (
            <>
              <button className="link" onClick={() => move(6)}>
                Compare scenarios
              </button>
              <button className="pink" onClick={() => finish("performance")}>
                Finish
              </button>
            </>
          )}
          {step !== 5 && step < 7 && (
            <button className="pink" onClick={() => move(step + 1)}>
              {step === 6 ? "Show no uplift" : "Next"}
            </button>
          )}
          {step >= 6 && (
            <>
              <button
                className={step === 7 ? "pink" : "link"}
                onClick={() => finish("performance")}
              >
                Explore assumptions
              </button>
              <button className="link" onClick={() => finish("simulator")}>
                Return to simulator
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
