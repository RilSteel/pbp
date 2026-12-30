
export type AccordFamily =
  | "Floral"
  | "Woody"
  | "Citrus"
  | "Fruity"
  | "Oriental"
  | "Aquatic"
  | "Gourmand"
  | "Spicy"
  | "Aromatic";

const FAMILY_CLASS: Record<AccordFamily, string> = {
  Floral: "text-accord-floral",
  Woody: "text-accord-woody",
  Citrus: "text-accord-citrus",
  Fruity: "text-accord-fruity",
  Oriental: "text-accord-oriental",
  Aquatic: "text-accord-aquatic",
  Gourmand: "text-accord-gourmand",
  Spicy: "text-accord-spicy",
  Aromatic: "text-accord-aromatic",
};

const FALLBACK_CLASS = "text-success";

export function getAccordFamily(accord: string): AccordFamily {
  return accord.split(" · ")[0].trim() as AccordFamily;
}

export function getAccordAccentClass(accord: string): string {
  const family = getAccordFamily(accord);
  return FAMILY_CLASS[family] ?? FALLBACK_CLASS;
}
