// What each kind of input gets on a fresh plot. Gear files only say what a
// channel is for ("kick-in", "amp", "di"); the mic and stand come from here,
// and the band can change both on the input list.

export const INPUT_USES = {
  "kick-in": { label: "Kick, Inside", source: "Beta 91A", stand: "None" },
  "kick-out": { label: "Kick, Outside", source: "Beta 52A", stand: "Short Boom" },
  snare: { label: "Snare", source: "SM57", stand: "Short Boom" },
  hat: { label: "Hi-Hat", source: "SM81", stand: "Short Boom" },
  tom: { label: "Tom", source: "e604", stand: "Clip" },
  overhead: { label: "Overhead", source: "KM184", stand: "Tall Boom" },
  amp: { label: "Amp or Instrument Mic", source: "SM57", stand: "Short Boom" },
  "bass-amp": { label: "Bass Amp Mic", source: "RE20", stand: "Short Boom" },
  vocal: { label: "Vocal", source: "SM58", stand: "Tall Boom" },
  di: { label: "DI", source: "DI", stand: "None" },
} as const;
export type InputUse = keyof typeof INPUT_USES;
export const isInputUse = (v: unknown): v is InputUse => typeof v === "string" && v in INPUT_USES;

/** One channel as it shows on the input list. `{L}` in a name is the piece's label. */
export type Channel = { name: string; source: string; stand: string };

/** Suggestions for the Mic/DI field. Anything typed is fine too. */
export const MIC_SUGGESTIONS = [
  "DI",
  "SM57",
  "SM58",
  "Beta 52A",
  "Beta 57A",
  "Beta 58A",
  "Beta 91A",
  "Beta 98",
  "SM7B",
  "SM81",
  "e602",
  "e604",
  "e606",
  "e609",
  "e835",
  "e906",
  "e935",
  "MD 421",
  "M88",
  "M201",
  "D112",
  "D6",
  "i5",
  "RE20",
  "C414",
  "KM184",
  "AT4050",
  "R-121",
  "Wireless",
  "Line",
  "Talkback",
];

export const STAND_SUGGESTIONS = ["None", "Short Boom", "Tall Boom", "Straight", "Clip", "Table"];

/** Most input lists cap a single piece's channels well below this. */
export const MAX_CHANNELS_PER_PIECE = 32;
export const MAX_CHANNEL_TEXT = 40;
