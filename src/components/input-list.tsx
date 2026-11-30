import { useId } from "react";
import { MIC_SUGGESTIONS, STAND_SUGGESTIONS, type Channel } from "@/lib/input-defaults";
import { channelsOf, computeInputs, monitorsOf, powerOf, sameAsDefault, type PlotItem } from "@/lib/plot";

type Props = {
  items: PlotItem[];
  selectedId: number | null;
  /** Leave out for a look-only list (view links). */
  onInputs?: (itemId: number, inputs: Channel[] | undefined) => void;
  onSelect?: (itemId: number) => void;
};

export function InputList({ items, selectedId, onInputs, onSelect }: Props) {
  const rows = computeInputs(items);
  const mons = monitorsOf(items);
  const pow = powerOf(items);
  const di = rows.filter((r) => isDI(r.source)).length;
  const listId = useId();
  const editable = !!onInputs;
  const selected = items.find((i) => i.id === selectedId);

  /** Save a piece's channels, dropping the edits once they match the defaults again. */
  const save = (item: PlotItem, chans: Channel[]) =>
    onInputs?.(item.id, sameAsDefault(item, chans) ? undefined : chans);

  const edit = (itemId: number, idx: number, key: keyof Channel, value: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const chans = channelsOf(item).map((c) => ({ ...c }));
    // a name that starts with the label keeps following it if the piece is renamed
    if (key === "name" && item.label && value.startsWith(item.label)) value = "{L}" + value.slice(item.label.length);
    chans[idx][key] = value;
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
    save(item, [
      ...chans,
      { name: chans.length ? `{L} ${chans.length + 1}` : "{L}", source: "SM57", stand: "Short Boom" },
    ]);
  };

  return (
    <>
      <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-3">
        <span className="tag tag-ink">{rows.length} Inputs</span>
        <span className="tag tag-cyan">{di} DI</span>
        <span className="tag tag-yellow">{mons.length} Mixes</span>
        <span className="tag">{pow.length} Power</span>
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
                        <input
                          className={`cell cell-mic${isDI(r.source) ? " cell-di" : ""}`}
                          size={1}
                          aria-label={`Channel ${r.ch} Mic or DI`}
                          list={`${listId}-mics`}
                          value={r.source}
                          maxLength={40}
                          onChange={(e) => edit(r.itemId, r.idx, "source", e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          className="cell cell-stand"
                          size={1}
                          aria-label={`Channel ${r.ch} Stand`}
                          list={`${listId}-stands`}
                          value={r.stand}
                          maxLength={40}
                          onChange={(e) => edit(r.itemId, r.idx, "stand", e.target.value)}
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
        <datalist id={`${listId}-mics`}>
          {MIC_SUGGESTIONS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <datalist id={`${listId}-stands`}>
          {STAND_SUGGESTIONS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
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

const isDI = (s: string) => /^di$/i.test(s.trim());
