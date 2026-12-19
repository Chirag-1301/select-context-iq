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
