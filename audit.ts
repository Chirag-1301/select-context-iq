// Product headings on publisher-owned running guides, read from page text on
// 20 December 2026, some from stored copies. Topics were assigned by Claude and
// have not been checked by a person. Sections stand in for ad slots, which were
// not observed. Found with three searches for running and marathon gear guides.
export const dropped = [
  "Rolling Stone (blocked)",
  "CBS Sports (redirected to its home page)",
  "TechRadar running kit (address too long to fetch)",
  "Yahoo beginner guide (redirect not followed)",
];
export type Guide = {
  name: string;
  country: string;
  url: string;
  headings: [string, string][];
};
export const guides: Guide[] = [
  {
    name: "Man's World India",
    country: "India",
    url: "https://www.mansworldindia.com/grooming-special/complete-guide-running-marathons-season",
    headings: [
      ["Training shoes: Puma Ignite 500", "Shoes"],
      ["Race day shoes: Adidas Adios Boost", "Shoes"],
      ["Gel-based", "Shoes"],
      ["Cushion maximum: Hoka One One", "Shoes"],
      ["Overall: On Running", "Shoes"],
      ["Garmin 735", "Watches"],
      ["TomTom Spark Cardio", "Watches"],
      ["TomTom Touch", "Watches"],
      ["iWatch", "Watches"],
      ["Headgear", "Apparel"],
      ["Oakley", "Accessories"],
      ["Smith", "Accessories"],
      ["Rudy Project", "Accessories"],
      ["Compression", "Recovery"],
      ["Race-day Nutrition", "Hydration and nutrition"],
      ["Special chafing creams", "Personal care"],
      ["Hydration belts", "Hydration and nutrition"],
      ["Kinesio/BB Tape", "Recovery"],
    ],
  },
  {
    name: "Business Standard",
    country: "India",
    url: "https://www.business-standard.com/article/specials/get-set-for-the-marathon-116111801574_1.html",
    headings: [
      ["Identify your foot type", "Shoes"],
      ["Reebok ZPump Fusion 2.5", "Shoes"],
      ["Adidas Vengeful Boost", "Shoes"],
      ["Apple Watch", "Watches"],
      ["Titan Juxt Pro", "Watches"],
      ["Samsung Gear Fit2", "Watches"],
      ["Garmin Vivosmart HR+", "Watches"],
    ],
  },
  {
    name: "Jammu Virasat",
    country: "India",
    url: "https://jammuvirasat.com/?p=11617",
    headings: [
      ["Running Shoes: The Most Important Marathon Gear", "Shoes"],
      ["Running Socks: Small Gear, Huge Impact", "Apparel"],
      ["Choosing the Right Running Shorts or Tights", "Apparel"],
      ["Short Sleeve vs Sleeveless Running Tops", "Apparel"],
      ["Sports Bra: Essential Gear for Women Runners", "Apparel"],
      ["Best Running Gear for Hot Weather Marathons", "Accessories"],
      ["Running Gear for Cold Weather Marathons", "Apparel"],
      ["Smartwatches and Fitness Trackers", "Watches"],
    ],
  },
  {
    name: "Sakal Times",
    country: "India",
    url: "https://www.sakaltimes.com/art-culture/gear-45687",
    headings: [
      ["Running shoes", "Shoes"],
      ["Socks", "Apparel"],
      ["Shorts/ Running Tights", "Apparel"],
      ["Nutrition", "Hydration and nutrition"],
      ["Earphones/ Headphones", "Headphones"],
    ],
  },
  {
    name: "NBC Select",
    country: "US",
    url: "https://www.nbcnews.com/select/shopping/marathon-running-gear-checklist-rcna603477",
    headings: [
      ["Rabbit Pocket Bra", "Apparel"],
      ["Comfortable post-race clothes", "Apparel"],
      ["Body Glide For Her Anti Chafe Balm", "Personal care"],
      ["Sprints HyperG Hat", "Apparel"],
      ["Goodr Bolt G Polarized Running Sunglasses", "Accessories"],
      ["Nathan Pinnacle Breeze Hydration Vest", "Hydration and nutrition"],
      ["SPIbelt Original", "Accessories"],
      ["Feetures High Performance Max Cushion Ankle Sock", "Apparel"],
      ["OOfos OOyea Recovery Slides", "Shoes"],
      ["Bare Performance Nutrition Go Gel", "Hydration and nutrition"],
      ["Skratch Labs Hydration Sports Drink Mix", "Hydration and nutrition"],
      ["SaltStick Fast Chews", "Hydration and nutrition"],
      ["Shokz OpenRun Open-Ear Headphones", "Headphones"],
      ["Garmin Forerunner 165", "Watches"],
      ["Kieba Massage Lacrosse Balls", "Recovery"],
      ["Fit Simplify Resistance Loops", "Other"],
      ["Therabody JetBoots Prime", "Recovery"],
      ["Theragun Therabody Mini", "Recovery"],
      ["Nike Vomero Plus", "Shoes"],
      ["Asics Megablast", "Shoes"],
      ["HOKA Clifton 11", "Shoes"],
      ["Saucony Endorphin Speed 5", "Shoes"],
      ["Adidas Adizero Adios Pro 5", "Shoes"],
    ],
  },
  {
    name: "AOL",
    country: "US",
    url: "https://www.aol.com/news/running-everything-first-few-miles-150000649.html",
    headings: [
      ["Running Shoes", "Shoes"],
      ["Sports Bra", "Apparel"],
      ["Running Clothing", "Apparel"],
      ["Running Socks", "Apparel"],
      ["A Running Belt", "Accessories"],
      ["A Portable Water Bottle", "Hydration and nutrition"],
      ["Headphones", "Headphones"],
      ["A GPS Watch", "Watches"],
      ["Anti-Chafe Sticks, Creams and Gels", "Personal care"],
      ["Safety Measures", "Accessories"],
      ["A Foam Roller or Other Recovery Tools", "Recovery"],
      ["Hair Ties and Headbands", "Accessories"],
      ["Compression Sleeves", "Apparel"],
      ["Sport Sunglasses", "Accessories"],
      ["Workout Underwear", "Apparel"],
      ["A Heart Monitor", "Accessories"],
    ],
  },
  {
    name: "Tom's Guide · Beginner kit",
    country: "US",
    url: "https://www.tomsguide.com/wellness/running/ive-been-running-for-10-years-these-are-the-12-crucial-products-i-always-recommend-to-beginners",
    headings: [
      ["Asics Novablast 5 Running Shoes", "Shoes"],
      ["SPIbelt Running Belt", "Accessories"],
      ["Saysky 2 in 1 Pace Shorts 5''", "Apparel"],
      ["Rabbit EZ Tee", "Apparel"],
      ["Stance Performance Crew Socks 3-Pack", "Apparel"],
      ["Shokz OpenRun Pro", "Headphones"],
      ["Nike Vomero Plus", "Shoes"],
      ["Garmin Forerunner 165", "Watches"],
      ["Hoka Run Hat", "Apparel"],
      ["Asics Road Packable Jacket", "Apparel"],
      ["Zenni Optical Wrap-Around Sports Sunglasses", "Accessories"],
      ["Buff Neck Gaiter", "Accessories"],
    ],
  },
  {
    name: "Tom's Guide · Race day",
    country: "US",
    url: "https://www.tomsguide.com/wellness/fitness/running-your-first-marathon-here-are-9-essential-things-to-pack-for-race-day",
    headings: [
      ["Running watch or GPS device", "Watches"],
      ["Weather-appropriate layers", "Apparel"],
      ["Anti-chafe & personal toiletries", "Personal care"],
      ["Fuel & hydration", "Hydration and nutrition"],
      ["Running belt or vest", "Accessories"],
      ["Phone, earphones and power bank", "Accessories"],
      ["Post-race comfort kit", "Apparel"],
      ["Snacks", "Hydration and nutrition"],
    ],
  },
  {
    name: "Live Science · Beginner",
    country: "US",
    url: "https://www.livescience.com/health/exercise/what-to-buy-as-a-beginner-runner-must-haves-vs-non-essentials",
    headings: [
      ["Running shoes", "Shoes"],
      ["A good running watch", "Watches"],
      ["Good running socks", "Apparel"],
      ["Cold weather running gear", "Apparel"],
      ["A good night's sleep", "Headphones"],
      ["Expensive supplements", "Hydration and nutrition"],
      [
        "Gels and drinks — and a vest to carry it all in",
        "Hydration and nutrition",
      ],
      ["Expensive race shoes", "Shoes"],
      ["High tech gadgets", "Other"],
    ],
  },
  {
    name: "Live Science · Marathon",
    country: "US",
    url: "https://www.livescience.com/health/runners-heres-everything-you-need-for-a-spring-marathon",
    headings: [
      ["Tracking your training", "Watches"],
      ["Running at home", "Other"],
      ["Running shoes", "Shoes"],
      ["Best recovery tools", "Recovery"],
    ],
  },
  {
    name: "Fox News",
    country: "US",
    url: "https://www.foxnews.com/deals/marathon-running-accessories",
    headings: [
      ["Running shoes", "Shoes"],
      ["GPS watch", "Watches"],
      ["Hydration backpack", "Hydration and nutrition"],
      ["Anti-chafe balm", "Personal care"],
      ["Running belt", "Accessories"],
      ["Running shorts", "Apparel"],
      ["Post-run massage tools", "Recovery"],
      ["Sweat-wicking hat", "Apparel"],
    ],
  },
  {
    name: "Gear Patrol",
    country: "US",
    url: "https://www.gearpatrol.com/outdoors/a561695/gear-to-run-your-first-marathon/",
    headings: [
      ["Watch: Garmin Fenix 5", "Watches"],
      [
        "Fluids: Salomon S-Lab Sense Ultra 5L Hydration Vest",
        "Hydration and nutrition",
      ],
      [
        "Fuel: Nuun Hydration, Maurten Gels and Revere Cardio Recovery Mix",
        "Hydration and nutrition",
      ],
      ["Shoes: Mizuno Wave Rider 22 and WaveKnit R2", "Shoes"],
      ["Massage: Brazyn Morph Foam Roller", "Recovery"],
    ],
  },
  {
    name: "SAYS",
    country: "Malaysia",
    url: "https://says.com/my/shopping/sports-and-wellness/everything-a-beginner-runner-needs-for-their-first-marathon",
    headings: [
      ["Running outfit", "Apparel"],
      ["Running shoes", "Shoes"],
      ["Fitness smartwatch", "Watches"],
      ["Running vest or belt", "Accessories"],
      ["Electrolytes", "Hydration and nutrition"],
      ["Anti-chafing balm", "Personal care"],
      ["Sun protection", "Accessories"],
    ],
  },
  {
    name: "Free Malaysia Today",
    country: "Malaysia",
    url: "https://www.freemalaysiatoday.com/category/leisure/2018/09/07/essential-running-gear-for-beginners",
    headings: [
      ["Shoes", "Shoes"],
      ["Attire", "Apparel"],
      ["A watch", "Watches"],
    ],
  },
];
export const dealTopics: Record<number, string> = {
  0: "Shoes",
  1: "Watches",
  2: "Hydration and nutrition",
};
export function share(topics: string[], list = guides) {
  const all = list.flatMap((g) => g.headings);
  return (all.filter(([, t]) => topics.includes(t)).length / all.length) * 100;
}
const middle = (n: number[]) => {
  const s = [...n].sort((a, b) => a - b),
    i = s.length / 2;
  return s.length % 2 ? s[Math.floor(i)] : (s[i - 1] + s[i]) / 2;
};
export function auditSummary() {
  const counts = guides.map((g) => {
    const by: Record<string, number> = {};
    for (const [, t] of g.headings) by[t] = (by[t] ?? 0) + 1;
    return {
      topics: Object.keys(by).length,
      largest: (Math.max(...Object.values(by)) / g.headings.length) * 100,
    };
  });
  return {
    guides: guides.length,
    indian: guides.filter((g) => g.country === "India").length,
    sections: guides.reduce((s, g) => s + g.headings.length, 0),
    medianTopics: middle(counts.map((c) => c.topics)),
    medianLargest: middle(counts.map((c) => c.largest)),
    watch: share(["Watches"]),
    four: share(["Watches", "Shoes", "Hydration and nutrition", "Recovery"]),
  };
}
