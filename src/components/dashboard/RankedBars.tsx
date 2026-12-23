type Row = { key: string; name: string; value: number; display: string; detail: string };

type RankedBarsProps = { rows: Row[]; valueHeading: string; detailHeading: string; tableLabel: string };

/**
 * Horizontal ranked bars: one colour for every bar (single series), value at
 * the tip, details on hover or keyboard focus, and the same rows as a table.
 */
export const RankedBars = ({ rows, valueHeading, detailHeading, tableLabel }: RankedBarsProps) => {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <div>
      <ol className="space-y-3.5">
        {rows.map((row) => (
          <li key={row.key} tabIndex={0} className="group relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-saffron">
            <p className="truncate text-sm font-medium">{row.name}</p>
            <div className="mt-1 flex items-center gap-2">
              <div
                className="h-3 rounded-e-[4px] bg-saffron-deep transition-opacity group-hover:opacity-80"
                style={{ width: `${Math.max(2, (row.value / max) * 82)}%` }}
                aria-hidden
              />
              <span className="text-xs font-semibold tabular">{row.display}</span>
            </div>
            <div
              role="tooltip"
              className="pointer-events-none absolute end-0 -top-2 z-10 hidden rounded-xl bg-ink px-3 py-2 text-cream shadow-lg group-hover:block group-focus-visible:block"
            >
              <p className="text-sm font-semibold tabular">{row.detail}</p>
              <p className="text-xs text-cream/70">
                {row.name} · {row.display} {valueHeading}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <details className="mt-3 text-xs text-stone">
        <summary className="w-fit cursor-pointer rounded-md px-1 hover:text-ink">{tableLabel}</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr>
              <th scope="col" className="py-1 text-start font-normal" />
              <th scope="col" className="py-1 text-end font-normal">{valueHeading}</th>
              <th scope="col" className="py-1 text-end font-normal">{detailHeading}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <th scope="row" className="py-1 text-start font-normal">{row.name}</th>
                <td className="py-1 text-end text-ink tabular">{row.display}</td>
                <td className="py-1 text-end text-ink tabular">{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};
