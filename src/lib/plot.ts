// A plot is plain data: the stage, the gear on it, and the band's name.
// Everything else (input list, monitor mixes, power) is derived from it.
import { GEAR, INPUT_ORDER, defOf, type CustomGear, type GearDef } from "./gear.ts";
import { validateCustom } from "./gear-schema.ts";
import {
  DEFAULT_MIC_BRAND,
  MAX_CHANNELS_PER_PIECE,
  MAX_CHANNEL_TEXT,
  isInputUse,
  isMicBrand,
  resolveChannel,
  type ChannelSpec,
  type InputUse,
  type MicBrand,
} from "./input-defaults.ts";

export type PlotItem = {
  id: number;
  type: string;
  label: string;
  /** Feet from stage center. +x is stage left, +z is downstage (toward the audience). */
  x: number;
  z: number;
  /** Radians around the vertical axis. */
  rot: number;
  /** Drum kits only: mirrored for a left-handed drummer. Kits default to right-handed. */
  lefty?: boolean;
  /** Set when type is "custom": the piece's own definition. */
  custom?: CustomGear;
  /**
   * Set once the band edits this piece's channels on the input list: the
   * whole list, replacing the gear's defaults. A channel with no source or
   * stand keeps following the defaults. `{L}` in a name is the label.
   */
  inputs?: ChannelSpec[];
};

export type Plot = {
  band: string;
  stage: { w: number; d: number };
  items: PlotItem[];
  /** Whose mics fill in the input list. Shure when missing. */
  mics?: MicBrand;
};

export type InputRow = {
  ch: number;
  itemId: number;
  /** This channel's place in its piece's list, for edits. */
  idx: number;
  use?: InputUse;
  name: string;
  source: string;
  stand: string;
};

/** A piece's channels as the band has them: their edits, or the gear's defaults. */
export function channelsOf(item: Pick<PlotItem, "type" | "custom" | "inputs">): ChannelSpec[] {
  return item.inputs ?? defOf(item)?.inputs ?? [];
}

const specKey = (c: ChannelSpec) => JSON.stringify([c.name, c.use ?? null, c.source ?? null, c.stand ?? null]);

/** True when the edits match the defaults, so they don't need keeping. */
export function sameAsDefault(item: Pick<PlotItem, "type" | "custom">, chans: ChannelSpec[]): boolean {
  const def = defOf(item)?.inputs ?? [];
  return def.length === chans.length && def.every((d, i) => specKey(d) === specKey(chans[i]));
}

/** Keeps edited channels to sane sizes; anything else is dropped. */
export function cleanChannels(value: unknown): ChannelSpec[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const txt = (v: unknown) => (typeof v === "string" ? v.slice(0, MAX_CHANNEL_TEXT) : "");
  return value
    .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
    .slice(0, MAX_CHANNELS_PER_PIECE)
    .map((c) => {
      const out: ChannelSpec = { name: txt(c.name) };
      if (isInputUse(c.use)) out.use = c.use;
      // channels from before uses existed had no use; give them a blank rather than nothing
      if (typeof c.source === "string" || !out.use) out.source = txt(c.source);
      if (typeof c.stand === "string" || !out.use) out.stand = txt(c.stand);
      return out;
    });
}

export const STAGE_PRESETS = [
  { id: "12x8", label: "Basement, 12 × 8 ft", w: 12, d: 8 },
  { id: "16x12", label: "Bar Stage, 16 × 12 ft", w: 16, d: 12 },
  { id: "24x16", label: "Club, 24 × 16 ft", w: 24, d: 16 },
  { id: "32x24", label: "Theater, 32 × 24 ft", w: 32, d: 24 },
] as const;

export const clampStage = (w: number, d: number) => ({
  w: Math.max(6, Math.min(60, Math.round(w) || 16)),
  d: Math.max(6, Math.min(40, Math.round(d) || 12)),
});

export function nextLabel(items: Pick<PlotItem, "type" | "label" | "custom">[], def: GearDef): string {
  if (!def.numbered) return def.base;
  const used = new Set(items.filter((i) => defOf(i)?.base === def.base).map((i) => i.label));
  let n = 1;
  while (used.has(`${def.base} ${n}`)) n++;
  return `${def.base} ${n}`;
}

export function computeInputs(items: PlotItem[], mics: MicBrand = DEFAULT_MIC_BRAND): InputRow[] {
  const known = items.filter((i) => defOf(i));
  const order = known.slice().sort((a, b) => {
    const da = defOf(a)!,
      db = defOf(b)!;
    return INPUT_ORDER[da.cat] - INPUT_ORDER[db.cat] || da.base.localeCompare(db.base) || a.id - b.id;
  });
  const rows: InputRow[] = [];
  for (const it of order) {
    for (const [idx, spec] of channelsOf(it).entries()) {
      const inp = resolveChannel(spec, mics);
      rows.push({
        ch: rows.length + 1,
        itemId: it.id,
        idx,
        ...(inp.use ? { use: inp.use } : {}),
        name: inp.name.replace("{L}", it.label),
        source: inp.source,
        stand: inp.stand,
      });
    }
  }
  return rows;
}

export const monitorsOf = (items: PlotItem[]) => items.filter((i) => defOf(i)?.monitor);
export const powerOf = (items: PlotItem[]) => items.filter((i) => defOf(i)?.power);

/** Tab-separated, so it pastes cleanly into a spreadsheet or an email. */
export function inputListText(plot: Plot): string {
  const rows = computeInputs(plot.items, plot.mics);
  let t = `${plot.band || "Band"} · Stage Plot (${plot.stage.w} × ${plot.stage.d} ft)\n\nCH\tSOURCE\tMIC/DI\tSTAND\n`;
  t += rows.map((r) => `${r.ch}\t${r.name}\t${r.source}\t${r.stand}`).join("\n");
  const mons = monitorsOf(plot.items);
  if (mons.length) t += `\n\nMONITORS\n${mons.map((m) => m.label).join("\n")}`;
  const pow = powerOf(plot.items).length;
  if (pow) t += `\n\nPOWER\n${pow} drop${pow > 1 ? "s" : ""}`;
  return t;
}

/** Clearly fictional starter plot: a four-piece on a bar stage. */
export const EXAMPLE_PLOT: Plot = (() => {
  const raw: [string, number, number, number, string?][] = [
    ["riser", 0, -3, 0],
    ["kit4", 0, -3.6, 0],
    ["svt", -6, -4.6, 0.25, "Bass"],
    ["vox", -5, 3.6, 0, "Vox 2"],
    ["nano", -5, 2.6, 0, "Bass Board"],
    ["twin", 5.8, -4.8, -0.25, "Guitar 1"],
    ["classic1", 0.5, 3.0, 0, "Guitar Board"],
    ["vox", 0.5, 4.0, 0, "Vox 1"],
    ["nord88", 5.4, 1.4, -0.35, "Keys 1"],
    ["vox", 5.2, 3.0, -0.35, "Vox 3"],
    ["wedge", -5, 5.0, 0, "Mix 1"],
    ["wedge", 0.5, 5.0, 0, "Mix 2"],
    ["wedge", 5.0, 4.6, -0.35, "Mix 3"],
    ["wedge", 4.8, -2.6, Math.PI / 2, "Mix 4"],
    ["power", -4.6, -5.4, 0, "Power 1"],
    ["power", 4.2, -5.4, 0, "Power 2"],
    ["power", 7, 2.6, 0, "Power 3"],
  ];
  return {
    band: "Example Band",
    stage: { w: 16, d: 12 },
    items: raw.map(([type, x, z, rot, label], idx) => ({
      id: idx + 1,
      type,
      x,
      z,
      rot,
      label: label ?? GEAR[type].base,
    })),
  };
})();

/** Accepts anything from storage and returns a valid plot, or null. */
export function parsePlot(value: unknown): Plot | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<Plot>;
  if (!Array.isArray(v.items) || !v.stage) return null;
  const stage = clampStage(Number(v.stage.w), Number(v.stage.d));
  let id = 1;
  const items: PlotItem[] = [];
  for (const raw of v.items as Partial<PlotItem>[]) {
    if (!raw || typeof raw.type !== "string") continue;
    const custom =
      raw.type === "custom" && validateCustom(raw.custom).length === 0 ? (raw.custom as CustomGear) : undefined;
    const def = raw.type === "custom" ? (custom ? defOf({ type: "custom", custom }) : undefined) : GEAR[raw.type];
    if (!def) continue;
    const inputs = cleanChannels(raw.inputs);
    items.push({
      id: id++,
      type: raw.type,
      label: typeof raw.label === "string" && raw.label ? raw.label : def.base,
      x: Number(raw.x) || 0,
      z: Number(raw.z) || 0,
      rot: Number(raw.rot) || 0,
      ...(raw.lefty === true && def.handed ? { lefty: true } : {}),
      ...(custom ? { custom } : {}),
      ...(inputs ? { inputs } : {}),
    });
  }
  return {
    band: typeof v.band === "string" ? v.band : "",
    stage,
    items,
    ...(isMicBrand(v.mics) && v.mics !== DEFAULT_MIC_BRAND ? { mics: v.mics } : {}),
  };
}
