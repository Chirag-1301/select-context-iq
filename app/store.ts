import { create } from "zustand";
import { articles, Article } from "../data";
import { decide, classify, Bids, Entry } from "../engine";
function initial() {
  return {
    revision: 0,
    a: articles[0],
    slot: 1,
    hybrid: false,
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
let previous: ReturnType<typeof initial> | undefined;
export function reset() {
  previous = undefined;
  set({ ...initial(), revision: useStore.getState().revision + 1 });
}
export function startTour() {
  if (useStore.getState().tour >= 0) return;
  previous = useStore.getState();
  set({ ...initial(), tour: 0, revision: previous.revision + 1 });
}
export function endTour() {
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
