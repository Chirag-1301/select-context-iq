import test from "node:test";
import assert from "node:assert/strict";
import { article, articles, examples } from "./data";
import { classify, decide, value, metrics, payloads, profile } from "./engine";
const [guide, review, incident, news, hill] = articles;
const cache = new Map(articles.map((a) => [a.url, classify(a)]));
test("single-topic compression", () =>
  assert.equal(Object.keys(classify(review).sections).length, 0));
test("multi-topic profiles", () =>
  assert.equal(Object.keys(classify(guide).sections).length, 3));
test("placement matching and page baseline", () =>
  [0, 1, 2].forEach((i) => {
    assert.equal(decide(guide, i, false, cache).winner?.id, 0);
    assert.equal(decide(guide, i, true, cache).winner?.id, i);
  }));
test("safety before bid and advertiser-specific policies", () => {
  const d = decide(incident, 0, true, cache, 0, { 3: 500 });
  assert.equal(d.winner?.brand, "Haven");
  assert.match(d.list.find((c) => c.id === 3)!.reason, /Accident/);
});
test("conditional review and hard exclusion", () => {
  assert.deepEqual(
    [0, 1, 2].map((slot) => decide(hill, slot, true, cache).winner?.brand),
    ["PeakForm", undefined, "Garmin"],
  );
  assert.deepEqual(
    [0, 1, 2].map(
      (slot) => decide(hill, slot, true, cache, 0, {}, true).winner?.brand,
    ),
    ["PeakForm", "Nike", "Garmin"],
  );
  assert.equal(decide(hill, 1, true, cache, 0, {}, true).winner?.id, 0);
  const a = article("x", "Armed attack leaves several injured", "", 2, [
    ["A", "Running shoes", "Attack uphill"],
  ]);
  assert.equal(
    decide(a, 0, true, new Map([[a.url, classify(a)]]), 0, {}, true).winner,
    undefined,
  );
});
test("cold and warm requests", () => {
  assert.equal(decide(news, 0, true, new Map()).status, "Miss");
  assert.equal(decide(news, 0, true, cache).status, "Hit");
});
test("missing mapping", () =>
  assert.equal(decide(guide, 1, true, cache, 3).source, "Page"));
test("fingerprint invalidation", () =>
  assert.equal(decide({ ...guide, hash: 23 }, 0, true, cache).status, "Stale"));
test("timeout", () =>
  assert.equal(decide(guide, 0, true, cache, 4).source, "Baseline"));
test("score bounds and economic override", () => {
  const d = decide(guide, 1, true, cache, 0, { 0: 100 });
  assert.ok(d.list.every((c) => c.score >= 0 && c.score <= 100));
  assert.equal(d.winner?.id, 1);
  assert.equal(decide(guide, 1, false, cache, 0, { 1: 100 }).winner?.id, 1);
});
test("CPC and CPM", () => {
  assert.equal(value("CPC", 20, 0.005), 100);
  assert.equal(value("CPM", 12, 0.005), 12);
});
test("experiment", () => {
  assert.deepEqual(metrics(1e6, 90, 0.6, 110), {
    clicks: 5400,
    revenue: 99000,
    impressions: 900000,
    rpm: 99,
  });
  assert.equal(metrics(1e6, 90, 0.5, 100).rpm, 90);
});
test("offline custom content", () => {
  assert.equal(classify(examples[0]).page.category, "Travel");
  assert.equal(profile("Unknown").topics.length, 0);
});
test("outgoing allowlist", () => {
  const d = decide(guide, 1, true, cache);
  for (const approved of [true, false]) {
    const json = JSON.stringify(payloads(guide, d, approved)[2]);
    assert.equal(json.includes("context_iq"), approved);
    assert.ok(!json.includes("Nike") && !json.includes("bid"));
  }
});
test("a sports bid cannot bypass missing local evidence", () => {
  const d = decide(hill, 1, true, cache, 0, { 1: 1e6, 12: 1e6 });
  assert.equal(d.winner, undefined);
  assert.match(d.reason, /No strong contextual match/);
  assert.equal(
    decide(hill, 1, true, cache, 0, { 1: 1e6 }, true).winner?.brand,
    "Nike",
  );
});
test("page-only ranking is independent of slot mapping", () => {
  const altered = classify(guide);
  altered.sections = {};
  const base = decide(guide, 1, false, cache);
  assert.deepEqual(
    decide(guide, 1, false, new Map([[guide.url, altered]])).list,
    base.list,
  );
  assert.equal(base.local, undefined);
});
test("a configurable relevance floor can reject all candidates", () => {
  assert.equal(
    decide(guide, 0, false, cache, 0, {}, false, 0.45, 90).winner,
    undefined,
  );
});

import { experiment, scenariosRPM, cutoff } from "./engine";
import { editArticle, logPair, reset, useStore, simulate } from "./app/store";
test("slide 5 uses auction score for CTR and local score for fit", () => {
  const p = decide(guide, 1, false, cache),
    h = decide(guide, 1, true, cache);
  assert.deepEqual(
    [p.winner!.score, p.winner!.bid, h.winner!.score, h.winner!.bid],
    [73, 22, 100, 21],
  );
  assert.deepEqual(
    h.list.map((c) => [c.brand, c.score, c.reason === "Eligible"]),
    [
      ["Garmin", 100, true],
      ["Nike", 35, false],
      ["Gatorade", 35, false],
    ],
  );
  assert.equal(h.minScore, cutoff);
  assert.deepEqual(
    [p, h].map((d) => [
      (100 * d.winner!.predicted).toFixed(3),
      d.winner!.expected.toFixed(2),
    ]),
    [
      ["0.615", "135.30"],
      ["0.725", "152.25"],
    ],
  );
  assert.equal(
    ((h.winner!.expected / p.winner!.expected - 1) * 100).toFixed(1),
    "12.5",
  );
});
test("unknown safety prevents delivery, missing mapping retains the page block", () => {
  const entry = classify(incident);
  assert.equal(
    decide(incident, 0, true, cache, 3, { 3: 999 }).winner?.brand,
    "Haven",
  );
  Reflect.deleteProperty(entry.page, "safety");
  const d = decide(incident, 0, true, new Map([[incident.url, entry]]));
  assert.equal(d.delivery, "No fill");
  assert.equal(d.status, "Stale");
});
test("an article edit invalidates both profiles and logs both arms without rendering", () => {
  reset();
  editArticle();
  const s = useStore.getState();
  assert.equal(s.a.version, 2);
  assert.deepEqual(
    s.logs.map((l) => [l.strategy, l.cache, l.delivery]),
    [
      ["Page-level", "Stale", "No fill"],
      ["Hybrid", "Stale", "No fill"],
    ],
  );
  simulate(0);
  logPair();
  assert.deepEqual(
    useStore
      .getState()
      .logs.slice(2)
      .map((l) => l.winner),
    ["Nike", "Garmin"],
  );
  reset();
  assert.equal(useStore.getState().logs.length, 0);
});
const [control, base, low, stress] = scenariosRPM;
test("slide 6 outcomes, contribution hurdle, and no click extrapolation", () => {
  const m = experiment(1e6, control, base),
    n = experiment(1e6, control, low);
  assert.equal(m.decision, "Promising. Run a controlled test.");
  assert.deepEqual(
    [m.a.rpm, m.b.rpm, m.change, n.b.rpm, n.change],
    [90, 99, 9000, 85.8, -4200],
  );
  assert.equal(n.lift?.toFixed(2), "-4.67");
  assert.equal(m.breakEven?.toFixed(2), "81.82");
  assert.equal(m.floor, 89);
  assert.equal(m.extra.toFixed(2), "0.16");
  assert.equal(
    experiment(1e6, control, [90, 1, 110, ...base.slice(3)]).change,
    9000,
  );
  const below = experiment(1e6, control, [85, ...base.slice(1)]);
  assert.equal(below.b.rpm, 93.5);
  assert.match(below.decision, /Hold/);
  assert.equal(experiment(0, control, base).lift, null);
  assert.equal(
    experiment(1e6, control, [90, 1, 0, ...base.slice(3)]).breakEven,
    null,
  );
});
test("slide 7 requires every guardrail, confidence and contribution", () => {
  const evidence = { lower95: 1, contribution: 0.01, cpaRise: 5 };
  const testCase = (p99: number) => [89, 0.6, 110, 0, p99, 95, 0.46];
  assert.equal(
    experiment(1e6, control, testCase(12), evidence).decision,
    "Expand",
  );
  assert.match(
    experiment(1e6, control, testCase(13), evidence).decision,
    /Pause/,
  );
  assert.match(
    experiment(1e6, control, testCase(13), {
      ...evidence,
      sustainedLatency: true,
    }).decision,
    /Roll back/,
  );
  assert.match(
    experiment(1e6, control, base, { ...evidence, cpaRise: 5.1 }).decision,
    /Pause/,
  );
  assert.match(
    experiment(1e6, control, base, {
      ...evidence,
      cpaRise: 6,
      persistentCPA: true,
    }).decision,
    /Roll back/,
  );
  assert.match(
    experiment(1e6, control, base, { ...evidence, lower95: 0 }).decision,
    /Hold/,
  );
  assert.match(
    experiment(1e6, control, base, { ...evidence, contribution: 0 }).decision,
    /Hold/,
  );
  assert.equal(experiment(1e6, control, stress).added, 11);
  assert.match(experiment(1e6, control, stress).decision, /Roll back/);
});

import { fillMessage, summarize } from "./engine";
import {
  startTour,
  visit,
  recover,
  endTour,
  set,
  classifyCurrent,
  nextRequest,
} from "./app/store";
test("separate switches from lost, gained and empty slots", () => {
  const pairs = (a: typeof guide) =>
    a.sections.map((_, i) => ({
      page: decide(a, i, false, cache),
      hybrid: decide(a, i, true, cache),
    }));
  assert.equal(summarize(pairs(guide)).switches, 2);
  const safe = pairs(incident);
  assert.deepEqual(summarize(safe), {
    switches: 0,
    lost: 1,
    gained: 0,
    pageFilled: 3,
    hybridFilled: 2,
  });
  assert.equal(
    summarize(safe.map(({ page, hybrid }) => ({ page: hybrid, hybrid: page })))
      .gained,
    1,
  );
  const empty = decide(guide, 1, true, new Map());
  assert.deepEqual(summarize([{ page: empty, hybrid: empty }]), {
    switches: 0,
    lost: 0,
    gained: 0,
    pageFilled: 0,
    hybridFilled: 0,
  });
});
test("fill compares current treatment with exact break-even", () => {
  assert.equal(
    fillMessage(100, 90),
    "Fill must rise by 10 percentage points to 100% to match the control.",
  );
  assert.equal(fillMessage(90, 90), "At break-even");
  assert.match(fillMessage(null, 90), /Requires/);
  assert.match(fillMessage(101, 90), /cannot/);
  const req = experiment(1e6, control, base).breakEven;
  assert.match(fillMessage(req, 85), /fall by 3.18/);
  assert.match(fillMessage(req, 81.82), /fall/);
  assert.match(fillMessage(req, 81.818), /rise/);
  const edge = experiment(1e6, control, [89, ...base.slice(1)]);
  assert.equal(edge.b.rpm, 97.9);
  assert.match(edge.decision, /controlled test/);
  assert.match(
    experiment(1e6, control, [90, 0.6, 110, 1, 4, 95, 0.46]).decision,
    /Roll back/,
  );
});
test("tour reuses edit events and restores the original session", () => {
  reset();
  set({ bids: { 0: 30 }, n: 345, index: 1 });
  logPair();
  const before = useStore.getState();
  startTour();
  for (let i = 1; i <= 4; i++) visit(i);
  const pair = useStore.getState().logs;
  recover();
  visit(5);
  visit(4);
  recover();
  visit(5);
  assert.equal(useStore.getState().logs, pair);
  assert.equal(pair.length, 2);
  visit(6);
  visit(7);
  endTour();
  const restored = useStore.getState();
  assert.equal(restored.logs, before.logs);
  assert.equal(restored.bids, before.bids);
  assert.equal(restored.n, 345);
  reset();
  editArticle();
  classifyCurrent();
  assert.equal(useStore.getState().logs[0].cache, "Stale");
  nextRequest();
  assert.deepEqual(
    useStore.getState().logs.map((x) => x.cache),
    ["Stale", "Stale", "Hit", "Hit"],
  );
  reset();
});
test("retired examples retain their underlying simulations", () => {
  assert.equal(decide(news, 0, true, cache).winner?.brand, "Vertex");
  assert.deepEqual(
    [false, true].map(
      (h) =>
        decide(
          examples[0],
          1,
          h,
          new Map([[examples[0].url, classify(examples[0])]]),
        ).winner?.brand,
    ),
    ["Aero North", "Haven"],
  );
});
