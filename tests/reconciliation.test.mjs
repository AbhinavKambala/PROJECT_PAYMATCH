import { test } from "node:test";
import assert from "node:assert/strict";
import { example, delayed } from "../src/demo.ts";
import {
  summary,
  status,
  confirmBill,
  reopen,
  addReceipt,
  free,
  candidates,
} from "../src/ledger.ts";
import { csv, readRows } from "../src/io.ts";

test("identical fees require verification even if one receipt sorts first", () => {
  const d = example(),
    b = d.bills[2];
  assert.equal(status(b, free(d)), "Multiple matches");
  assert.equal(candidates(b, free(d))[0].id, "UPI-8321");
  assert.throws(() => confirmBill(d, b.id, "UPI-8321"));
  assert.equal(summary(d).matched, 7);
});
test("a receipt is exclusive and reopening releases it", () => {
  const d = confirmBill({ ...example(), demo: false }, "B-1043", "UPI-3952");
  assert.throws(() => confirmBill(d, "B-1044", "UPI-3952"));
  assert.throws(() => confirmBill(d, "B-1043", "UPI-8321"));
  const r = reopen(d, "B-1043");
  assert.equal(summary(r).matched, 7);
  assert(free(r).some((x) => x.id === "UPI-3952"));
  assert.equal(r.events.length, 2);
});
test("late receipt remains available, but cannot be added twice", () => {
  const d = addReceipt(example(), delayed, true);
  assert.throws(() => addReceipt(d, delayed, true));
  assert.equal(confirmBill(d, "B-1048", delayed.id).bills[7].match, delayed.id);
});
test("balanced amounts alone cannot close a day", () => {
  let d = addReceipt(example(), delayed, true);
  for (const b of d.bills.filter((b) => !b.match))
    d = confirmBill(d, b.id, b.expected);
  assert.equal(summary(d).complete, true);
  assert.equal(summary(d).cash, 1000);
  assert.equal(summary(d).linked, 6000);
  assert.match(csv(d), /B-1047,09:38,500,Cash,UPI,Matched,UPI-5417/);
  const r = summary(reopen(d, "B-1043"));
  assert.equal(r.open[0].amount, r.unused[0].amount);
  assert.equal(r.complete, false);
});
test("CSV rejects malformed time, duplicate keys and invalid amounts", () => {
  for (const line of [
    "T,24:00,500",
    "T,10:00,500\nT,10:01,500",
    "T,10:00,-1",
    "T,10:00,2.35",
    "T,09:22,0",
  ])
    assert.throws(() => readRows("id,time,amount\n" + line, false));
  assert.equal(
    readRows("id,time,amount,mode\nB-1,10:00,500,Cash", true)[0].mode,
    "Cash",
  );
});
test("export neutralizes spreadsheet formulas in free-text notes", () => {
  const d = example();
  d.bills[0].note = "=1+1";
  assert(csv(d).includes("'=1+1"));
});
test("an imported bill cannot link to the wrong amount", () => {
  const d = { ...example(), demo: false };
  assert.throws(() => confirmBill(reopen(d, "B-1041"), "B-1041", "UPI-3952"));
});
