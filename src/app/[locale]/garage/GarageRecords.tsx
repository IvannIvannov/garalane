import type { ReactNode } from "react";

import GarageIcon, { type GarageIconName } from "./GarageIcon";
import styles from "./garage.module.css";

export function GarageEmpty({ icon, children }: { icon: GarageIconName; children: ReactNode }) {
  return <div className={styles.recordEmpty}><GarageIcon name={icon} /><p>{children}</p></div>;
}

export function RecordTable({ name, headers, rows }: {
  name: string;
  headers: readonly string[];
  rows: { key: string; cells: ReactNode[]; action?: ReactNode }[];
}) {
  return (
    <table className={styles.recordTable} aria-label={name} role="table">
      <thead role="rowgroup">
        <tr role="row">{headers.map((header) => <th key={header} scope="col" role="columnheader">{header}</th>)}</tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(({ key, cells, action }) => (
          <tr key={key} role="row">
            {cells.map((cell, index) => (
              index === 0 ? <th key={headers[index]} scope="row" role="rowheader">{cell}{action}</th>
                : <td key={headers[index]} role="cell">
                    <span className={styles.mobileHeader} aria-hidden="true">{headers[index]}</span>{cell}
                  </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
