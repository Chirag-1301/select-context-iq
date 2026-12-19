import { create } from "zustand";
import { articles, Article } from "../data";
import { decide, classify, Bids, scenariosRPM } from "../engine";
function initial() {
  return {
    revision: 0,
    configure: false,
    index: 0,
    n: 1e6,
    values: scenariosRPM.slice(0, 2),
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
      score?: number;
      bid: string;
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
    auto: false,
    ready: false,
    tab: 0,
    phase: -1,
  };
}
export const useStore = create(initial);
export const set = useStore.setState;
export function choose(a: Article) {
  const cache = new Map(useStore.getState().cache);
  if (a.id === "news") cache.delete(a.url);
  else cache.set(a.url, classify(a));
  set({
    revision: useStore.getState().revision + 1,
    a,
    slot: ["marathon", "uphill"].includes(a.id) ? 1 : 0,
    approved: false,
    auto: false,
    fault: 0,
    cache,
    ready: false,
    phase: -1,
  });
}
let edited: ReturnType<typeof initial> | undefined, recovered: typeof edited;
let previous: ReturnType<typeof initial> | undefined;
export function reset() {
  previous = undefined;
  set({ ...initial(), revision: useStore.getState().revision + 1 });
}
export function startTour() {
  if (useStore.getState().tour >= 0) return;
  edited = recovered = undefined;
  previous = useStore.getState();
  set({ ...initial(), tour: 0, revision: previous.revision + 1 });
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
  else
    cache.set(
      a.url,
      classify(a, 0.35, fault === 2 ? Date.now() - 4000000 : Date.now()),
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
    decide(s.a, i, h, s.cache, s.fault, s.bids, s.approved);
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
  );
  const w = d.winner;
  return {
    id: s.a.id + "-" + sequence,
    slot: d.section.key,
    version: s.a.version,
    strategy: assignment ? "Hybrid" : "Page-level",
    cache: d.status,
    safety: !d.page
      ? "Unknown · verification required"
      : d.list.some((c) => c.reason.startsWith("Excluded"))
        ? "Policy block enforced"
        : "Page checked",
    winner: w?.brand,
    score: w?.score,
    bid: w ? "₹" + w.bid + " " + w.kind : "—",
    fallback: d.fallback,
    latency: d.latency,
    delivery: d.delivery,
  };
}
export function logPair() {
  const s = useStore.getState();
  const n = s.logs.length;
  set({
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
  set({ ready: false, fault: 0 });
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
    set({ ...initial(), tour, tab: tour === 3 ? 1 : 0 });
    if (tour === 2) choose(articles[2]);
  } else if (tour <= 5) {
    if (!edited) {
      editArticle();
      edited = useStore.getState();
    }
    set({ ...edited, tour });
  } else {
    const index = tour - 6;
    set({ tour, index, values: [scenariosRPM[0], scenariosRPM[index + 1]] });
  }
}
