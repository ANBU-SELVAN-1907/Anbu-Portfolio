import type { Entry } from "./content";

export const issuerNames = {
  sap: "SAP",
  claude: "Claude",
  google: "Google",
  oracle: "Oracle",
  ibm: "IBM",
  aws: "AWS",
  neutral: "Other",
};
export type Issuer = keyof typeof issuerNames;

const matchers: [Issuer, RegExp][] = [
  ["claude", /\b(anthropic|claude)\b/i],
  ["sap", /\b(sap|joule studio)\b/i],
  ["google", /\b(google|gcp|googlecloud|gemini)\b/i],
  ["oracle", /\b(oracle|oci)\b/i],
  ["ibm", /\b(ibm|watsonx|international business machines)\b/i],
  ["aws", /\b(aws|amazon(?: web services)?)\b/i],
];

export function issuerOf(
  item: Pick<Entry, "issuerTheme" | "subtitle" | "title" | "tags" | "award">,
): Issuer {
  if (item.issuerTheme && item.issuerTheme !== "auto") return item.issuerTheme;
  if (item.award) return "neutral";
  for (const value of [item.subtitle, item.title, item.tags]) {
    const hit = matchers.find(([, pattern]) => pattern.test(value));
    if (hit) return hit[0];
  }
  return "neutral";
}
