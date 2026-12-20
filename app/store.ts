import type { BuyerEvent } from "../buyer";
import { create } from "zustand";
import { articles, Article } from "../data";
import {
  decide,
  classify,
  groups,
  pilot,
  defaultMarket,
  pilotCases,
  type Bids,
  type Market,
  type Pilot,
} from "../engine";
// Simulator, Deal builder and Performance share one uplift and one floor price.
function outcome(market: Market, c: Pilot, situation = 0) {
  const m = pilot(c, market);
  return groups(m.average, m.cost / 1000, situation, c.cpm);
}
function initial() {
  return {
    revision: 0,
    configure: false,
    market: defaultMarket,
    pilotCase: pilotCases["One deal"],
    events: [] as BuyerEvent[],
    missFill: 0,
    guide: articles[0],
    index: 0,
    n: 1e6,
    values: outcome(defaultMarket, pilotCases["One deal"]),
    draft: {} as Bids,
    a: articles[0],
    slot: 1,
    hybrid: true,
    logs: [] as {
      id: string;
      slot: string;
      version: number;
      strategy: string;
      cache: string;
      safety: string;
      winner?: string;
      bid: string;
      expected?: number;
      ctr?: number;
      fallback: string | null;
      latency: number;
      delivery: string;
    }[],
    bids: {} as Bids,
    approved: false,
    fault: 0,
    cache: new Map(
      articles.filter((_, i) => i !== 3).map((a) => [a.url, classify(a)]),
    ),
    tour: -1,

    ready: false,
    tab: 0,
    phase: -1,
  };
}
export const useStore = create(initial);
export const set = useStore.setState;
export function tune(change: {
  market?: Partial<Market>;
  pilotCase?: Pilot;
  situation?: number;
}) {
  const s = useStore.getState();
  const market = { ...s.market, ...change.market },
    pilotCase = change.pilotCase ?? s.pilotCase,
    index = change.situation ?? s.index;
  set({ market, pilotCase, index, values: outcome(market, pilotCase, index) });
}
export function setDeal(id: number, change: { on?: boolean; floor?: number }) {
  const { deals } = useStore.getState().market;
  tune({ market: { deals: { ...deals, [id]: { ...deals[id], ...change } } } });
}
export function choose(a: Article) {
  if (a === articles[0] && useStore.getState().tour < 0)
    a = useStore.getState().guide;
  const cache = new Map(useStore.getState().cache);
  if (a.id === "news") cache.delete(a.url);
  else cache.set(a.url, classify(a));
  set({
    revision: useStore.getState().revision + 1,
    a,
    slot: ["marathon", "uphill"].includes(a.id) ? 1 : 0,
    approved: false,

    fault: 0,
    cache,
    ready: false,
    phase: -1,
  });
}
let edited: ReturnType<typeof initial> | undefined, recovered: typeof edited;
let previous: ReturnType<typeof initial> | undefined;
export function reset() {
  previous = edited = recovered = undefined;
  set({ ...initial(), revision: useStore.getState().revision + 1 });
}
const seen = "context-iq-tour";
// Offered once per visitor. Storage can be unavailable, so fail quietly.
export function autoTour(force = false) {
  let shown = false;
  try {
    shown = localStorage.getItem(seen) === "1";
    localStorage.setItem(seen, "1");
  } catch {}
  if (force || !shown) startTour();
}
export function startTour() {
  if (useStore.getState().tour >= 0) return;
  edited = recovered = undefined;
  previous = useStore.getState();
  set({
    ...initial(),
    bids: previous.bids,
    tour: 0,
    revision: previous.revision + 1,
  });
}
export function endTour() {
  edited = recovered = undefined;
  if (previous)
    set({ ...previous, tour: -1, revision: useStore.getState().revision + 1 });
  previous = undefined;
}
export function simulate(fault: number) {
  const { a, cache: old, approved } = useStore.getState(),
    cache = new Map(old);
  if (fault === 1) cache.delete(a.url);
  else if (fault === 0 || fault === 2)
    cache.set(
      a.url,
      classify(a, 0.35, fault === 2 ? Date.now() - 200 * 86400000 : Date.now()),
    );
  set({
    cache,
    fault,
    phase: -1,
    ready: false,
    approved: approved && fault !== 2 && fault !== 1,
  });
}
export function useDecision() {
  const s = useStore();
  const get = (i: number, h = s.hybrid) =>
    decide(s.a, i, h, s.cache, s.fault, s.bids, s.approved, s.market);
  return { ...s, get, d: get(s.slot) };
}

function snapshot(
  s: ReturnType<typeof initial>,
  assignment: boolean,
  sequence: number,
) {
  const d = decide(
    s.a,
    s.slot,
    assignment,
    s.cache,
    s.fault,
    s.bids,
    s.approved,
    s.market,
  );
  const w = d.winner;
  return {
    id: s.a.id + "-" + sequence,
    slot: d.section.key,
    version: s.a.version,
    strategy: assignment ? "Hybrid" : "Page-level",
    cache: d.mappingFailure ?? d.status,
    safety: !d.page
      ? "Unknown · verification required"
      : d.list.some((c) => c.reason.startsWith("Excluded"))
        ? "Policy block enforced"
        : "Page checked",
    winner: w?.brand,
    expected: w?.expected,
    ctr: w?.kind === "CPC" ? w.ctr : undefined,
    bid: w ? "₹" + +w.bid.toFixed(2) + " " + w.kind : "—",
    fallback: d.fallback,
    latency: d.latency,
    delivery: d.delivery,
  };
}
export function logPair() {
  const s = useStore.getState();
  const n = s.logs.length;
  set({
    ready: false,
    logs: [...s.logs, snapshot(s, false, n + 1), snapshot(s, true, n + 2)],
  });
}
export function editArticle() {
  const { a } = useStore.getState();
  set({
    a: { ...a, version: a.version + 1 },
    fault: 0,
    ready: false,
    phase: -1,
    approved: false,
  });
  logPair();
}

export function classifyCurrent() {
  const { a, cache } = useStore.getState();
  set({
    cache: new Map(cache).set(a.url, classify(a)),
    ready: true,
    phase: -1,
    fault: 0,
  });
}
export function nextRequest() {
  set({ ready: false });
  logPair();
}
export function recover() {
  if (!recovered) {
    classifyCurrent();
    nextRequest();
    recovered = useStore.getState();
  }
  set({ ...recovered, tour: 4 });
}
export function visit(tour: number) {
  if (!previous) return;
  if (tour < 4) {
    set({ ...initial(), bids: previous.bids, tour, tab: tour === 3 ? 1 : 0 });
    if (tour === 2) choose(articles[2]);
  } else if (tour <= 5) {
    if (!edited) {
      editArticle();
      edited = useStore.getState();
    }
    set({ ...edited, tour });
  } else {
    set({ ...initial(), tour });
    if (tour === 7) tune({ market: { uplift: 0 } });
  }
}
