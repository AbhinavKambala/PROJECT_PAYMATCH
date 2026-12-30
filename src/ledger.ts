export type Mode = "Cash" | "UPI";
export interface Receipt {
  id: string;
  time: string;
  amount: number;
}
export interface Bill extends Receipt {
  mode: Mode;
  match?: string;
  expected?: string;
  note?: string;
}
export interface Entry {
  at: string;
  action: string;
  detail: string;
}
export interface Day {
  date: string;
  demo: boolean;
  bills: Bill[];
  payments: Receipt[];
  events: Entry[];
}
export const rupees = (v: number) => "₹" + v.toLocaleString("en-IN");
export const total = (rows: Receipt[]) =>
  rows.reduce((n, r) => n + r.amount, 0);
export const dateLabel = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const minute = (s: string) =>
  Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
export const delta = (a: Receipt, b: Receipt) =>
  Math.abs(minute(a.time) - minute(b.time));
export function free(day: Day) {
  const used = new Set(day.bills.map((b) => b.match));
  return day.payments.filter((p) => !used.has(p.id));
}
export function candidates(b: Bill, pool: Receipt[]) {
  return pool
    .filter((p) => b.amount === p.amount)
    .sort((x, y) => delta(x, b) - delta(y, b) || x.time.localeCompare(y.time));
}
export function status(b: Bill, pool: Receipt[]) {
  if (b.match) return "Matched";
  const nearby = pool.filter(
    (p) => p.amount === b.amount && delta(p, b) <= 3,
  ).length;
  if (b.mode === "Cash") return nearby ? "Check mode" : "Verify cash";
  return nearby > 1
    ? "Multiple matches"
    : nearby
      ? "Check reference"
      : "Pending";
}
export function summary(d: Day) {
  const open = d.bills.filter((b) => !b.match),
    unused = free(d),
    matched = d.bills.length - open.length;
  return {
    open,
    unused,
    matched,
    percent: Math.round((100 * matched) / d.bills.length),
    cash: total(d.bills.filter((b) => b.match === "Cash")),
    linked: total(d.payments) - total(unused),
    complete: !open.length && !unused.length,
  };
}
export function record(d: Day, action: string, detail: string): Day {
  return {
    ...d,
    events: [{ at: new Date().toISOString(), action, detail }, ...d.events],
  };
}
export function confirmBill(d: Day, id: string, ref: string): Day {
  const b = d.bills.find((b) => b.id === id);
  if (!b || b.match) throw Error("Reopen this bill before changing its match.");
  if (
    ref === "Cash"
      ? b.mode !== "Cash"
      : !free(d).some((p) => p.id === ref && p.amount === b.amount)
  )
    throw Error("Select an available payment of the same amount.");
  if (d.demo && ref !== b.expected)
    throw Error(
      "The reference does not match the sample slip. Check the bill again.",
    );
  const rows = d.bills.map((x) => (x.id === id ? { ...x, match: ref } : x));
  return record(
    { ...d, bills: rows },
    b.mode === "Cash" && ref !== "Cash"
      ? "Cash corrected to UPI"
      : "Bill matched",
    id + " · " + ref + " · " + rupees(b.amount),
  );
}
export function reopen(d: Day, id: string) {
  const b = d.bills.find((b) => b.id === id);
  if (!b?.match) throw Error("Already open.");
  return record(
    {
      ...d,
      bills: d.bills.map((x) => (x.id === id ? { ...x, match: undefined } : x)),
    },
    "Bill reopened",
    id + " · " + b.match,
  );
}
export function addReceipt(d: Day, p: Receipt, simulate = false) {
  if (
    d.payments.some((x) => x.id === p.id) ||
    (d.demo && p.id === "UPI-7694" && !simulate)
  )
    throw Error(
      "Payment ID is already used or reserved for the delayed receipt.",
    );
  return record(
    { ...d, payments: [...d.payments, p] },
    "UPI payment added",
    p.id + " · " + rupees(p.amount),
  );
}
