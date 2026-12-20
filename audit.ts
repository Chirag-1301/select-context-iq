// Product headings on publisher-owned guides, read from page text on
// 20 December 2026. Product topics were grouped by Claude. Ad slots were not
// observed, so product sections stand in for slots.
// [publisher, url, product sections, product topics, largest topic, watch sections]
export const guides: [string, string, number, number, number, number][] = [
  [
    "Gear Patrol",
    "https://www.gearpatrol.com/outdoors/a561695/gear-to-run-your-first-marathon/",
    5,
    5,
    1,
    1,
  ],
  [
    "NBC Select · Marathon",
    "https://www.nbcnews.com/select/shopping/marathon-running-gear-checklist-rcna603477",
    23,
    13,
    6,
    1,
  ],
  [
    "Fox News",
    "https://www.foxnews.com/deals/marathon-running-accessories",
    8,
    8,
    1,
    1,
  ],
  [
    "Live Science",
    "https://www.livescience.com/health/runners-heres-everything-you-need-for-a-spring-marathon",
    4,
    4,
    1,
    1,
  ],
  [
    "TechRadar",
    "https://www.techradar.com/home/create-the-ultimate-work-from-home-setup",
    14,
    14,
    1,
    0,
  ],
  [
    "Consumer Reports",
    "https://www.consumerreports.org/home-office/home-office-upgrades-for-a-productive-workspace-a1032212505",
    11,
    8,
    3,
    0,
  ],
  [
    "Android Authority",
    "https://androidauthority.com/how-to-set-up-your-home-office-1094671",
    8,
    8,
    1,
    0,
  ],
  [
    "Essence",
    "https://www.essence.com/shopping/home-office-essentials-2024/",
    6,
    6,
    1,
    0,
  ],
  [
    "NBC Select · Camping",
    "https://www.nbcnews.com/select/shopping/best-camping-gear-for-beginners-rcna350525",
    15,
    15,
    1,
    0,
  ],
  [
    "CNN Underscored",
    "https://amp.cnn.com/cnn/cnn-underscored/outdoors/camping-packing-checklist",
    5,
    5,
    1,
    0,
  ],
  [
    "Only In Your State",
    "https://www.onlyinyourstate.com/travel-goods/usa/beginners-guide-camping-gear",
    7,
    4,
    2,
    0,
  ],
];
export function auditSummary() {
  const topics = guides.map((g) => g[3]).sort((a, b) => a - b);
  const running = guides.filter((g) => g[5] > 0);
  return {
    guides: guides.length,
    sections: guides.reduce((s, g) => s + g[2], 0),
    medianTopics: topics[Math.floor(topics.length / 2)],
    largestShare: Math.max(...guides.map((g) => g[4] / g[2])) * 100,
    running: running.length,
    watchShare:
      (running.reduce((s, g) => s + g[5] / g[2], 0) / running.length) * 100,
  };
}
