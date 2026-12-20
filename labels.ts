import { articles } from "./data";
// Section labels written once, offline, by a large language model (Claude).
// They are treated as approved so the demo can run. The author should check them.
// They are stored with the article and read at request time. The site never
// calls a model. A label applies only while the section text is unchanged.
export type Label = {
  product: number | null;
  intent: "Product research" | "Informational";
  negative?: boolean;
  safety?: string[];
  why: string;
  by?: string;
};
const research = "Product research" as const,
  info = "Informational" as const;
const byArticle: Record<string, Label[]> = {
  marathon: [
    { product: 0, intent: research, why: "Advice on choosing running shoes." },
    { product: 1, intent: research, why: "Explains what a GPS watch tracks." },
    { product: 2, intent: research, why: "Recommends electrolyte drinks." },
  ],
  review: [
    { product: 0, intent: research, why: "Compares shoe cushioning." },
    { product: 0, intent: research, why: "Checks shoe sole durability." },
    { product: 0, intent: research, why: "Explains shoe fit." },
  ],
  disruption: [
    { product: 3, intent: research, why: "Advice on choosing a flight." },
    { product: 4, intent: research, why: "Advice on choosing a hotel." },
    {
      product: null,
      intent: info,
      safety: ["Flight disruption"],
      why: "Rebooking help after a cancellation. The reader is not shopping.",
    },
  ],
};
export const examples: [string, string, string, Label][] = [
  [
    "Paraphrase",
    "Training on the move",
    "Strap it on before you leave. It counts every lap, reads your pulse and buzzes when you drift off target.",
    {
      product: 1,
      intent: research,
      why: "Describes a running watch without naming one.",
    },
  ],
  [
    "Negative advice",
    "Leave the gadgets at home",
    "Do not buy a GPS watch for your first race. The numbers are distracting and often misleading.",
    {
      product: 1,
      intent: research,
      negative: true,
      why: "Discusses watches but tells the reader not to buy one.",
    },
  ],
  [
    "Safety exclusion",
    "Race day safety",
    "Two runners lost their lives on this course last year. Their GPS watch data showed heart rate spikes.",
    {
      product: null,
      intent: info,
      safety: ["Severe coverage"],
      why: "Reports deaths. The watch is incidental.",
    },
  ],
  [
    "Unrelated",
    "Weekend workshop",
    "Shape clay in a pottery studio and fire the glaze in a kiln.",
    { product: null, intent: info, why: "Pottery. No matching campaign." },
  ],
];
const key = (heading: string, text: string) =>
  (heading + " " + text).toLowerCase().replace(/\s+/g, " ").trim();
const store = new Map<string, Label>();
for (const a of articles)
  byArticle[a.id]?.forEach((label, i) =>
    store.set(key(a.sections[i].name, a.sections[i].text), label),
  );
for (const [, heading, text, label] of examples)
  store.set(key(heading, text), label);
export function findLabel(heading: string, text: string) {
  return store.get(key(heading, text));
}
