// What each kind of input gets on a plot. Gear files only say what a channel
// is for ("kick-in", "amp", "di"); the mic comes from the plot's mic brand
// (Shure, Audix, or the venue's choice) and the stand from INPUT_USES. The
// band can change either on the input list.

export const INPUT_USES = {
  "kick-in": { label: "Kick, Inside", stand: "None" },
  "kick-out": { label: "Kick, Outside", stand: "Short Boom" },
  snare: { label: "Snare", stand: "Short Boom" },
  hat: { label: "Hi-Hat", stand: "Short Boom" },
  tom: { label: "Rack Tom", stand: "Clip" },
  "floor-tom": { label: "Floor Tom", stand: "Clip" },
  overhead: { label: "Overhead", stand: "Tall Boom" },
  amp: { label: "Amp or Instrument Mic", stand: "Short Boom" },
  "bass-amp": { label: "Bass Amp Mic", stand: "Short Boom" },
  vocal: { label: "Vocal", stand: "Tall Boom" },
  di: { label: "DI", stand: "None" },
} as const;
export type InputUse = keyof typeof INPUT_USES;
export const isInputUse = (v: unknown): v is InputUse => typeof v === "string" && v in INPUT_USES;

/**
 * A channel as stored: what it's for, plus any mic or stand someone picked.
 * A missing source or stand means "the default", so it follows the plot's
 * mic brand. `{L}` in a name is the piece's label.
 */
export type ChannelSpec = { name: string; use?: InputUse; source?: string; stand?: string };

/** A channel as it shows on the input list. */
export type Channel = { name: string; use?: InputUse; source: string; stand: string };

/* ---------- Mic brands ---------- */

export const MIC_BRANDS = [
  { id: "shure", label: "Shure" },
  { id: "audix", label: "Audix" },
  { id: "house", label: "Venue's Choice" },
] as const;
export type MicBrand = (typeof MIC_BRANDS)[number]["id"];
export const DEFAULT_MIC_BRAND: MicBrand = "shure";
export const isMicBrand = (v: unknown): v is MicBrand => MIC_BRANDS.some((b) => b.id === v);

/** The mic each brand's usual club package puts on each kind of input. */
const PACKAGES: Record<Exclude<MicBrand, "house">, Record<InputUse, string>> = {
  shure: {
    "kick-in": "Beta 91A",
    "kick-out": "Beta 52A",
    snare: "SM57",
    hat: "SM81",
    tom: "Beta 56A",
    "floor-tom": "Beta 56A",
    overhead: "SM81",
    amp: "SM57",
    "bass-amp": "Beta 52A",
    vocal: "SM58",
    di: "DI",
  },
  audix: {
    "kick-in": "D6",
    "kick-out": "D4",
    snare: "i5",
    hat: "ADX51",
    tom: "D2",
    "floor-tom": "D4",
    overhead: "ADX51",
    amp: "i5",
    "bass-amp": "D6",
    vocal: "OM5",
    di: "DI",
  },
};

/** "House" tells the engineer any suitable mic is fine. */
export const HOUSE_MIC = "House";

export function defaultSource(use: InputUse, brand: MicBrand): string {
  if (use === "di") return "DI";
  return brand === "house" ? HOUSE_MIC : PACKAGES[brand][use];
}

export const defaultStand = (use: InputUse) => INPUT_USES[use].stand;

/** Fill in a stored channel's mic and stand. */
export function resolveChannel(c: ChannelSpec, brand: MicBrand): Channel {
  return {
    name: c.name,
    ...(c.use ? { use: c.use } : {}),
    source: c.source ?? (c.use ? defaultSource(c.use, brand) : ""),
    stand: c.stand ?? (c.use ? defaultStand(c.use) : ""),
  };
}

/* ---------- What the pickers offer ---------- */

export type MicGroup = { label: string; mics: string[] };

const KICK: MicGroup[] = [
  { label: "Shure", mics: ["Beta 91A", "Beta 52A", "PGA52"] },
  { label: "Audix", mics: ["D6", "D4", "f6"] },
  { label: "Sennheiser", mics: ["e602", "MD 421"] },
  { label: "Other", mics: ["AKG D112", "EV RE20"] },
];
const SNARE: MicGroup[] = [
  { label: "Shure", mics: ["SM57", "Beta 57A", "PGA57"] },
  { label: "Audix", mics: ["i5", "f5"] },
  { label: "Sennheiser", mics: ["e604", "MD 421"] },
];
const TOM: MicGroup[] = [
  { label: "Shure", mics: ["Beta 56A", "Beta 98AMP", "PGA56", "SM57"] },
  { label: "Audix", mics: ["D2", "D4", "f2"] },
  { label: "Sennheiser", mics: ["e604", "MD 421"] },
];
const CONDENSER: MicGroup[] = [
  { label: "Shure", mics: ["SM81", "PGA81", "KSM137", "Beta 181"] },
  { label: "Audix", mics: ["ADX51", "f9"] },
  { label: "Sennheiser", mics: ["e614", "e914"] },
  { label: "Other", mics: ["AKG C414", "Neumann KM184"] },
];
const AMP: MicGroup[] = [
  { label: "Shure", mics: ["SM57", "Beta 57A", "SM7B"] },
  { label: "Audix", mics: ["i5", "f5"] },
  { label: "Sennheiser", mics: ["e906", "e609", "MD 421"] },
  { label: "Other", mics: ["Royer R-121"] },
];
const VOCAL: MicGroup[] = [
  { label: "Shure", mics: ["SM58", "Beta 58A", "Beta 87A"] },
  { label: "Audix", mics: ["OM2", "OM5", "OM7"] },
  { label: "Sennheiser", mics: ["e835", "e935", "e945"] },
  { label: "Other", mics: ["Wireless"] },
];
const DIRECT: MicGroup = { label: "Direct", mics: ["DI", "Stereo DI", "Line"] };

export const MIC_CHOICES: Record<InputUse, MicGroup[]> = {
  "kick-in": KICK,
  "kick-out": KICK,
  snare: SNARE,
  hat: CONDENSER,
  tom: TOM,
  "floor-tom": TOM,
  overhead: CONDENSER,
  amp: [...AMP, DIRECT],
  "bass-amp": [...KICK, DIRECT],
  vocal: VOCAL,
  di: [DIRECT, ...AMP],
};

/** Every mic, by brand, for channels that don't say what they're for. */
export const ALL_MICS: MicGroup[] = (() => {
  const by = new Map<string, Set<string>>();
  for (const groups of Object.values(MIC_CHOICES))
    for (const g of groups) {
      if (!by.has(g.label)) by.set(g.label, new Set());
      g.mics.forEach((m) => by.get(g.label)!.add(m));
    }
  return [...by].map(([label, mics]) => ({ label, mics: [...mics] }));
})();

export const STAND_CHOICES = ["None", "Short Boom", "Tall Boom", "Straight", "Clip", "Table"];

/** Most input lists cap a single piece's channels well below this. */
export const MAX_CHANNELS_PER_PIECE = 32;
export const MAX_CHANNEL_TEXT = 40;
