import Papa from "papaparse";
import { free, status } from "./ledger.ts";
import type { Bill, Receipt, Day } from "./ledger.ts";
export function readRows(text: string, isBill: boolean): Bill[] {
  const { data, errors } = Papa.parse<string[]>(text.trim(), {
    skipEmptyLines: "greedy",
    delimiter: ",",
  });
  const header = isBill ? "id,time,amount,mode" : "id,time,amount";
  if (
    errors.length ||
    data.shift()?.join(",") !== header ||
    !data.length ||
    data.length > 500
  )
    throw Error("Expected " + header + " and 1–500 rows.");
  const seen = new Set<string>();
  return data.map((row, i) => {
    const [id, time, v, mode] = row.map((cell) => cell.trim());
    if (
      row.length !== (isBill ? 4 : 3) ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,21}$/.test(id) ||
      id === "Cash" ||
      seen.has(id) ||
      !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time) ||
      !/^[1-9]\d{0,7}$/.test(v) ||
      (isBill && !["UPI", "Cash"].includes(mode))
    )
      throw Error(
        "Check " +
          (isBill ? "bill" : "payment") +
          " row " +
          (i + 2) +
          ". Use unique IDs, 24-hour times, whole rupees and valid modes.",
      );
    seen.add(id);
    return { id, time, amount: Number(v), mode: mode as Bill["mode"] };
  });
}
export function csv(day: Day) {
  const pool = free(day);
  const rows = [
    [
      "bill_id",
      "bill_time",
      "amount_inr",
      "original_mode",
      "reviewed_mode",
      "status",
      "payment_id",
      "merchant_time",
      "note",
    ],
  ];
  for (const b of day.bills) {
    const p = day.payments.find((t) => t.id === b.match);
    rows.push([
      b.id,
      b.time,
      String(b.amount),
      b.mode,
      p ? "UPI" : b.match || "",
      status(b, pool),
      p?.id || "",
      p?.time || "",
      b.note || "",
    ]);
  }
  for (const p of pool)
    rows.push([
      "",
      "",
      String(p.amount),
      "",
      "",
      "Unlinked UPI",
      p.id,
      p.time,
      "",
    ]);
  return Papa.unparse(
    rows.map((r, i) => [
      i ? day.date : "date",
      i ? (day.demo ? "Demo" : "Imported") : "source",
      ...r,
    ]),
    { escapeFormulae: true },
  );
}
export function download(name: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function sample(bills: boolean) {
  download(
    bills ? "bills" : "payments",
    bills
      ? "id,time,amount,mode\nB-01,09:15,500,UPI\nB-02,09:16,500,UPI\nB-03,09:30,700,Cash"
      : "id,time,amount\nTX-123,09:15,500\nTX-124,09:16,500\nTX-125,09:30,700",
  );
}
