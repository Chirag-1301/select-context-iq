export const scenarios = [
  "Marathon guide",
  "Single-topic article",
  "Brand safety",
  "Breaking news",
  "Keyword ambiguity",
];
export function article(
  id: string,
  title: string,
  sub: string,
  img: number,
  rows: string[][],
) {
  const sections = rows.map(([label, name, text], i) => ({
    label,
    name,
    text,
    key: id + "-" + i,
    slot: "0" + (i + 1),
  }));
  const body = sections.map((s) => s.text).join(" ");
  return {
    id,
    title,
    sub,
    img,
    sections,
    body,
    url: "https://journal.example/" + id,
    publisher: [1, 2, 3, 4].includes(img)
      ? "The Endurance Journal"
      : "The Daily Review",
    version: 1,
    date: "2026-04-12T12:00:00Z",
    hash: Array.from(title + JSON.stringify(rows)).reduce(
      (n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0,
      0,
    ),
  };
}
export type Article = ReturnType<typeof article>;
export const articles = [
  article(
    "marathon",
    "Everything You Need for Your First Marathon",
    "From choosing running shoes to tracking your training and staying hydrated on race day.",
    2,
    [
      [
        "Shoes",
        "Find the right running shoes",
        "The right pair of running shoes can make a significant difference during marathon training. Look for cushioning, comfort, durability and grip when selecting footwear for long-distance running.",
      ],
      [
        "Watches",
        "Track every kilometre",
        "A GPS-enabled running watch can help runners monitor pace, distance, heart rate, cadence and recovery throughout their training programme.",
      ],
      [
        "Hydration",
        "Plan your race-day hydration",
        "Long-distance runners often plan hydration stops and consider electrolyte drinks during extended training sessions and endurance events.",
      ],
    ],
  ),
  article(
    "review",
    "A Complete Review of Long-Distance Running Shoes",
    "Three things to check before your next training block.",
    3,
    [
      [
        "Cushioning",
        "Soft landings",
        "Try running shoes on a hard surface. Cushioning should soften each landing without making it difficult to push off.",
      ],
      [
        "Durability",
        "Sole durability",
        "Inspect the rubber on the sole of each shoe. Extra coverage under the heel can extend the life of your footwear.",
      ],
      [
        "Comfort",
        "Comfort and fit",
        "Leave room for your toes as your feet swell. Try on both shoes with your usual running socks.",
      ],
    ],
  ),
  article(
    "aviation",
    "Authorities Investigate Passenger Aircraft Accident",
    "Investigators are reviewing flight records as passengers seek guidance.",
    8,
    [
      [
        "Travel",
        "Changing travel plans",
        "Travel destinations remain open but passengers are reviewing flights, holiday bookings and hotel accommodation as schedules change.",
      ],
      [
        "Hotels",
        "An extended stay",
        "Several hotels near the terminal have offered flexible room bookings for families awaiting updates.",
      ],
      [
        "Investigation",
        "Officials seek records",
        "Authorities have requested maintenance logs and interviews. Investigators have yet to establish a cause for the incident.",
      ],
    ],
  ),
  article(
    "news",
    "New Generation of AI-Powered Laptops Announced",
    "Chip makers promise more computing power on the move.",
    9,
    [
      [
        "Laptops",
        "New hardware",
        "The new laptops include dedicated processors for on-device models. Buyers can compare notebook configurations this month.",
      ],
      [
        "Audio",
        "Audio on the move",
        "Wireless headphones and noise cancelling earbuds will be available alongside the new range.",
      ],
      [
        "Phones",
        "Connected devices",
        "A companion app lets users switch from their smartphone to a larger screen. The first mobile phones with this feature arrive in June.",
      ],
    ],
  ),
  article(
    "uphill",
    "How to Attack Uphill Sections During a Marathon",
    "A coach’s guide to climbing without losing momentum.",
    4,
    [
      [
        "Stride",
        "Shorten your stride",
        "Experienced marathon runners recommend shortening their stride and maintaining a steady cadence while running uphill. A running coach can build hill repeats into a weekly training program.",
      ],
      [
        "Grip",
        "Find traction",
        "Choose running shoes with reliable grip for uphill traction. Cushioned performance footwear should provide stability on steep roads.",
      ],
      [
        "Pacing",
        "Measure your uphill effort",
        "Use a GPS running watch to track elevation and compare your pace and heart rate on successive climbs. Keep your effort steady as the slope changes.",
      ],
    ],
  ),
];
export const examples = [
  article("travel", "International travel guide", "", 10, [
    ["Flights", "Flights", "Compare flights and airline fares before booking."],
    ["Hotels", "Hotels", "Choose a hotel near the train station."],
    ["Cover", "Cover", "Check travel insurance and trip cancellation cover."],
  ]),
  article(
    "tech",
    "Consumer electronics comparison",
    "",
    9,
    articles[3].sections.map((s) => [s.label, s.name, s.text]),
  ),
  articles[0],
  article("study", "University student guide", "", 11, [
    ["Study", "Study", "Compare university courses and tuition fees."],
    ["Budget", "Budget", "Open a bank account and plan your savings."],
    ["Sport", "Sport", "Try sports equipment at the campus gym."],
  ]),
  articles[3],
];
