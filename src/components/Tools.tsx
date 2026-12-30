import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { Dialog } from "./Review.tsx";
import { readRows, sample } from "../io.ts";
import { addReceipt, record } from "../ledger.ts";
import type { Day } from "../ledger.ts";
import { example } from "../demo.ts";
export type Modal = "Import data" | "Add payment" | "Guide" | "Reset demo";
export function Tools({
  day,
  mode,
  save,
  close,
}: {
  day: Day;
  mode: Modal;
  save: (d: Day) => void;
  close: () => void;
}) {
  const [error, setError] = useState("");
  async function submit(data: FormData) {
    try {
      if (mode === "Import data") {
        const files = ["bills", "payments"].map((k) => data.get(k) as File);
        if (files.some((f) => !f.size || f.size > 150000))
          throw Error("Choose two CSV files up to 150 KB each.");
        const [b, p] = await Promise.all(files.map((f) => f.text()));
        const bills = readRows(b, true),
          payments = readRows(p, false);
        save(
          record(
            {
              date: String(data.get("date")),
              demo: false,
              bills,
              payments,
              events: [],
            },
            "CSV import",
            bills.length + " bills · " + payments.length + " receipts",
          ),
        );
      } else if (mode === "Add payment") {
        const row = ["id", "time", "amount"]
          .map((k) => String(data.get(k)))
          .join(",");
        save(addReceipt(day, readRows("id,time,amount\n" + row, false)[0]));
      } else save(example());
      close();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <Dialog close={close} title={mode}>
      {mode === "Guide" ? (
        <>
          <h3>Try a closing shift</h3>
          <p>
            Start with B-1043. Open the sample payment slip and find the
            merchant reference among three identical ₹500 payments.
          </p>
          <p>
            Verify the cash entry for B-1047. Simulate a delayed receipt for
            B-1048. Then check the Closing summary for unresolved items.
          </p>
          <h3>How matching works</h3>
          <p>
            PayMatch lists unused receipts of the same amount. Entries within
            three minutes appear first. Only demo mode knows the correct
            answers.
          </p>
          <h3>Local prototype</h3>
          <p>
            Use fictional records only. The last day and saved notes stay in
            this browser until replaced or reset. Export before switching days.
            No bank or billing system is connected.
          </p>
          <button className="primary wide" onClick={close}>
            Got it
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          {mode === "Import data" ? (
            <>
              <p>
                Replace this day with two CSVs of fictional records. Export the
                current report first. Files stay in this browser.
              </p>
              <label>
                Business date
                <input
                  name="date"
                  type="date"
                  defaultValue={day.date}
                  required
                />
              </label>
              {["bills", "payments"].map((k, i) => (
                <div key={k}>
                  <label>
                    {i ? "Successful UPI receipts" : "Clinic bills"}
                    <input type="file" accept=".csv" name={k} required />
                  </label>
                  <div className="spread">
                    <code>id,time,amount{!i ? ",mode" : ""}</code>
                    <button
                      type="button"
                      className="link"
                      onClick={() => sample(!i)}
                    >
                      <Download />
                      Sample
                    </button>
                  </div>
                </div>
              ))}
              <small>
                Up to 500 rows each. Use unique IDs, HH:MM, whole rupees and UPI
                or Cash.
              </small>
            </>
          ) : mode === "Add payment" ? (
            <>
              <p>Add one fictional merchant receipt for this day.</p>
              <label>
                Merchant reference
                <input
                  name="id"
                  maxLength={22}
                  pattern="[A-Za-z0-9][A-Za-z0-9_\-]*"
                  placeholder="TX-103"
                  required
                />
              </label>
              <label>
                Time
                <input type="time" name="time" required />
              </label>
              <label>
                Amount (₹)
                <input
                  type="number"
                  name="amount"
                  min="1"
                  max="99999999"
                  required
                />
              </label>
            </>
          ) : (
            <p>
              Replace this day, notes and activity with the original fictional
              demo? Export your report first.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary wide" type="submit">
            {mode === "Import data" && <Upload />}
            {mode}
          </button>
        </form>
      )}
    </Dialog>
  );
}
