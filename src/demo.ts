import type { Day, Bill } from "./ledger.ts";
export const delayed = { id: "UPI-7694", time: "10:10", amount: 500 };
export function example(): Day {
  const bills: Bill[] = [
    "09:00",
    "09:08",
    "09:15",
    "09:15",
    "09:15",
    "09:23",
    "09:38",
    "09:50",
    "10:05",
    "10:18",
    "10:27",
    "10:41",
  ].map((time, i) => {
    const ref = [
      "7812",
      "",
      "3952",
      "8321",
      "6174",
      "2789",
      "5417",
      "7694",
      "8630",
      "",
      "5238",
      "9025",
    ][i];
    const expected = ref ? "UPI-" + ref : "Cash";
    return {
      id: "B-" + (1041 + i),
      time,
      amount: [700, 500, 500, 500, 500, 800, 500, 500, 700, 500, 500, 800][i],
      mode: [1, 6, 9].includes(i) ? "Cash" : "UPI",
      expected,
      match: [2, 3, 4, 6, 7].includes(i) ? undefined : expected,
    };
  });
  const payments = bills.flatMap((b, i) =>
    b.expected === "Cash" || i === 7
      ? []
      : [
          {
            id: b.expected!,
            time: b.time + ({ 2: ":42", 3: ":08", 4: ":26" }[i] || ""),
            amount: b.amount,
          },
        ],
  );
  return { bills, payments, date: "2026-12-30", demo: true, events: [] };
}
