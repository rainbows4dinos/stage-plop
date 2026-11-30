import { useState } from "react";
import {
  ALL_MICS,
  DEFAULT_MIC_BRAND,
  MIC_BRANDS,
  MIC_CHOICES,
  STAND_CHOICES,
  defaultSource,
  defaultStand,
  type ChannelSpec,
  type MicBrand,
  type MicGroup,
} from "@/lib/input-defaults";
import { channelsOf, computeInputs, monitorsOf, powerOf, sameAsDefault, type PlotItem } from "@/lib/plot";

type Props = {
  items: PlotItem[];
  selectedId: number | null;
  mics?: MicBrand;
  /** Leave out for a look-only list (view links). */
  onInputs?: (itemId: number, inputs: ChannelSpec[] | undefined) => void;
  onMics?: (mics: MicBrand) => void;
  onSelect?: (itemId: number) => void;
};

const STANDS: MicGroup[] = [{ label: "", mics: STAND_CHOICES }];

export function InputList({ items, selectedId, mics = DEFAULT_MIC_BRAND, onInputs, onMics, onSelect }: Props) {
  const rows = computeInputs(items, mics);
  const mons = monitorsOf(items);
  const pow = powerOf(items);
  const di = rows.filter((r) => isDI(r.source)).length;
  const editable = !!onInputs;
  const selected = items.find((i) => i.id === selectedId);

  /** Save a piece's channels, dropping the edits once they match the defaults again. */
  const save = (item: PlotItem, chans: ChannelSpec[]) =>
    onInputs?.(item.id, sameAsDefault(item, chans) ? undefined : chans);

  const edit = (itemId: number, idx: number, key: "name" | "source" | "stand", value: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const chans = channelsOf(item).map((c) => ({ ...c }));
    const c = chans[idx];
    if (key === "name") {
      // a name that starts with the label keeps following it if the piece is renamed
      c.name = item.label && value.startsWith(item.label) ? "{L}" + value.slice(item.label.length) : value;
    } else if (key === "source") {
      // picking the default again lets the channel follow the mic brand
      if (c.use && value === defaultSource(c.use, mics)) delete c.source;
      else c.source = value;
    } else {
      if (c.use && value === defaultStand(c.use)) delete c.stand;
      else c.stand = value;
    }
    save(item, chans);
  };

  const removeRow = (itemId: number, idx: number) => {
    const item = items.find((i) => i.id === itemId);
    if (item)
      save(
        item,
        channelsOf(item).filter((_, j) => j !== idx),
      );
  };

  const addRow = (item: PlotItem) => {
    const chans = channelsOf(item);
    save(item, [...chans, { name: chans.length ? `{L} ${chans.length + 1}` : "{L}", use: "amp" }]);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-3">
        <span className="tag tag-ink">{rows.length} Inputs</span>
        <span className="tag tag-cyan">{di} DI</span>
        <span className="tag tag-yellow">{mons.length} Mixes</span>
        <span className="tag">{pow.length} Power</span>
        {onMics ? (
          <label className="mics-pick">
            <span className="caption">Mics</span>
            <select className="field" value={mics} onChange={(e) => onMics(e.target.value as MicBrand)}>
              {MIC_BRANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          mics === "house" && <span className="tag">Venue&apos;s Mics</span>
        )}
      </div>
      <div className="scroll">
        {rows.length === 0 && !editable ? (
          <p className="m-0 p-4 text-muted">No inputs on this stage.</p>
        ) : rows.length === 0 && !selected ? (
          <p className="m-0 p-4 text-muted">Plop some gear on the stage and the input list fills in.</p>
        ) : (
          <table className={`data-table${editable ? " data-table-edit" : ""}`}>
            <thead>
              <tr>
                <th className="ch">Ch</th>
                <th>Source</th>
                <th className="col-mic">Mic/DI</th>
                <th className="col-stand">Stand</th>
                {editable && (
                  <th className="row-x">
                    <span className="sr-only">Remove</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={`${r.itemId}-${r.idx}`}
                  className={r.itemId === selectedId ? "hl" : undefined}
                  onFocus={editable ? () => r.itemId !== selectedId && onSelect?.(r.itemId) : undefined}
                >
                  <td className="ch">{r.ch}</td>
                  {editable ? (
                    <>
                      <td>
                        <input
                          className="cell"
                          size={1}
                          aria-label={`Channel ${r.ch} Source`}
                          value={r.name}
                          maxLength={40}
                          onChange={(e) => edit(r.itemId, r.idx, "name", e.target.value)}
                        />
                      </td>
                      <td>
                        <PickCell
                          label={`Channel ${r.ch} Mic or DI`}
                          value={r.source}
                          groups={r.use ? MIC_CHOICES[r.use] : ALL_MICS}
                          className={isDI(r.source) ? "cell-di" : undefined}
                          onChange={(v) => edit(r.itemId, r.idx, "source", v)}
                        />
                      </td>
                      <td>
                        <PickCell
                          label={`Channel ${r.ch} Stand`}
                          value={r.stand}
                          groups={STANDS}
                          className="cell-stand"
                          onChange={(v) => edit(r.itemId, r.idx, "stand", v)}
                        />
                      </td>
                      <td className="row-x">
                        <button
                          type="button"
                          className="cell-x"
                          aria-label={`Remove Channel ${r.ch}, ${r.name}`}
                          onClick={() => removeRow(r.itemId, r.idx)}
                        >
                          ×
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{r.name}</td>
                      <td>{isDI(r.source) ? <span className="tag tag-cyan">{r.source}</span> : r.source}</td>
                      <td className="text-xs text-muted">{r.stand}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {editable && (
          <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
            {selected ? (
              <>
                <button type="button" className="btn btn-sm" onClick={() => addRow(selected)}>
                  Add Channel to {selected.label}
                </button>
                {selected.inputs && (
                  <button type="button" className="btn btn-sm" onClick={() => onInputs?.(selected.id, undefined)}>
                    Reset Channels
                  </button>
                )}
              </>
            ) : (
              rows.length > 0 && <p className="m-0 text-xs text-muted">Change any source, mic or stand right here.</p>
            )}
          </div>
        )}
        <h2 className="h2 px-4 pt-4 pb-2">Monitors</h2>
        <ul className="m-0 grid list-none gap-1.5 px-4 pb-4">
          {mons.length ? (
            mons.map((m) => (
              <li key={m.id} className="flex items-center gap-2">
                <span className="tag tag-yellow">{m.label}</span>
                <span>Wedge</span>
              </li>
            ))
          ) : (
            <li className="text-xs text-muted">No wedges yet.</li>
          )}
        </ul>
        <h2 className="h2 px-4 pb-2">Power</h2>
        <ul className="m-0 grid list-none gap-1.5 px-4 pb-4">
          {pow.length ? (
            pow.map((m) => (
              <li key={m.id} className="flex items-center gap-2">
                <span className="tag">{m.label}</span>
                <span>Quad box</span>
              </li>
            ))
          ) : (
            <li className="text-xs text-muted">No power drops yet.</li>
          )}
        </ul>
      </div>
    </>
  );
}

const isDI = (s: string) => /^(stereo )?di$/i.test(s.trim());

const OTHER = "__other__";

/**
 * A choice from a short list, grouped by brand, that reads as plain text in
 * the table. "Other…" turns it into a text field for anything not listed.
 */
function PickCell({
  label,
  value,
  groups,
  className,
  onChange,
}: {
  label: string;
  value: string;
  groups: MicGroup[];
  className?: string;
  onChange: (value: string) => void;
}) {
  const [typing, setTyping] = useState(false);
  const listed = groups.some((g) => g.mics.includes(value));
  if (typing)
    return (
      <input
        className={`cell ${className ?? ""}`}
        size={1}
        aria-label={label}
        autoFocus
        maxLength={40}
        defaultValue={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setTyping(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
      />
    );
  return (
    <select
      className={`cell cell-pick ${className ?? ""}`}
      aria-label={label}
      value={value}
      onChange={(e) => (e.target.value === OTHER ? setTyping(true) : onChange(e.target.value))}
    >
      {!listed && <option value={value}>{value || "—"}</option>}
      {groups.map((g) =>
        g.label ? (
          <optgroup key={g.label} label={g.label}>
            {g.mics.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </optgroup>
        ) : (
          g.mics.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))
        ),
      )}
      <option value={OTHER}>Other…</option>
    </select>
  );
}
