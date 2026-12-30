import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  X,
  Check,
  Clock3,
  ReceiptText,
  Undo2,
  ArrowRight,
  FileText,
  Info,
} from "lucide-react";
import {
  addReceipt,
  candidates,
  confirmBill,
  delta,
  free,
  record,
  reopen,
  rupees,
  status,
} from "../ledger.ts";
import type { Bill, Day } from "../ledger.ts";
import { delayed } from "../demo.ts";

export function Dialog({
  title,
  children,
  close,
  side = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  side?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={side ? "side" : ""}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="inside">
        <div className="spread heading">
          <h2>{title}</h2>
          <button className="bare" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Badge({ label }: { label: string }) {
  return (
    <span
      className={
        "badge " +
        (label === "Matched"
          ? "green"
          : label === "Pending"
            ? "gray"
            : label === "Check mode"
              ? "purple"
              : "orange")
      }
    >
      <i />
      {label}
    </span>
  );
}
export function Review({
  day,
  bill: b,
  save,
  close,
  next,
}: {
  day: Day;
  bill: Bill;
  save: (d: Day) => void;
  close: () => void;
  next: (d: Day) => void;
}) {
  const pool = free(day),
    opts = candidates(b, pool),
    near = opts.filter((p) => delta(p, b) <= 3),
    others = opts.slice(near.length);
  const [ref, setRef] = useState(""),
    [error, setError] = useState(""),
    [note, setNote] = useState(b.note || "");
  function choose(id: string) {
    setRef(id);
    setError("");
  }
  function withNote() {
    return note === (b.note || "")
      ? day
      : record(
          {
            ...day,
            bills: day.bills.map((x) => (x.id === b.id ? { ...x, note } : x)),
          },
          "Note updated",
          b.id,
        );
  }
  function confirm() {
    try {
      const d = confirmBill(withNote(), b.id, ref);
      save(d);
      next(d);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const choices = (arr: typeof opts) =>
    arr.map((p) => (
      <label className="choice" key={p.id}>
        <input
          type="radio"
          name="ref"
          checked={ref === p.id}
          onChange={() => choose(p.id)}
        />
        <span>
          <b>{p.id}</b>
          <small>
            {p.time} · {delta(p, b) || "<1"} min apart
          </small>
        </span>
        <b>{rupees(p.amount)}</b>
      </label>
    ));
  const late =
    day.demo &&
    b.expected === delayed.id &&
    !day.payments.some((p) => p.id === delayed.id);
  return (
    <Dialog title="Bill review" side close={close}>
      <section className="summaryBill">
        <div className="spread">
          <b>{b.id}</b>
          <Badge label={status(b, pool)} />
        </div>
        <h1>{rupees(b.amount)}</h1>
        <small>
          {b.time} · Originally recorded as {b.mode}
        </small>
      </section>
      {b.match ? (
        <>
          <h3>Confirmed · {b.match}</h3>
          <p>
            {b.match === "Cash"
              ? "Cash verified."
              : "Merchant receipt at " +
                day.payments.find((p) => p.id === b.match)?.time}
          </p>
          <button
            onClick={() => {
              save(reopen(day, b.id));
              choose("");
            }}
          >
            <Undo2 />
            Reopen bill
          </button>
        </>
      ) : (
        <>
          <p className="notice">
            <Info />
            {b.mode === "Cash"
              ? "Verify the register before correcting a cash bill to UPI."
              : near.length > 1
                ? "Several receipts have the same amount. Compare their references before linking."
                : !near.length
                  ? "No nearby receipt. Check for a delay or leave this bill open."
                  : "Check the reference against the merchant receipt."}
          </p>
          {day.demo && b.expected !== "Cash" && (
            <details className="slip">
              <summary>
                <FileText />
                View sample payment slip
              </summary>
              <p>
                Customer copy · {rupees(b.amount)}
                <br />
                Reference <b>{b.expected}</b>
              </p>
            </details>
          )}
          {late && (
            <button
              className="wide"
              onClick={() => save(addReceipt(day, delayed, true))}
            >
              <Clock3 />
              Simulate 20-minute delay
            </button>
          )}
          <h3>Available UPI receipts</h3>
          {choices(near)}
          {!!others.length && (
            <details open={!near.length}>
              <summary>Other times ({others.length})</summary>
              {choices(others)}
            </details>
          )}
          {!opts.length && <p>No available payment for this amount.</p>}
          {b.mode === "Cash" && (
            <label className="choice">
              <input
                type="radio"
                name="ref"
                checked={ref === "Cash"}
                onChange={() => choose("Cash")}
              />
              Verified cash payment
            </label>
          )}
          {error && <p role="alert">{error}</p>}
        </>
      )}
      <div className="note">
        <h3>
          <ReceiptText /> Handoff note
        </h3>
        <textarea
          aria-label="Handoff note"
          value={note}
          maxLength={220}
          placeholder="What should the next shift check? No personal details."
          onChange={(e) => setNote(e.target.value)}
        />
        <button
          disabled={note === (b.note || "")}
          onClick={() =>
            save(
              record(
                {
                  ...day,
                  bills: day.bills.map((x) =>
                    x.id === b.id ? { ...x, note } : x,
                  ),
                },
                "Note updated",
                b.id,
              ),
            )
          }
        >
          Save note
        </button>
      </div>
      {!b.match && (
        <div className="actions">
          <button className="primary wide" disabled={!ref} onClick={confirm}>
            <Check />
            {b.mode === "Cash" && ref !== "Cash"
              ? "Correct to UPI & confirm"
              : "Confirm match"}
          </button>
          <button
            className="bare wide"
            onClick={() => {
              const updated = withNote();
              if (updated !== day) save(updated);
              next(updated);
            }}
          >
            Skip for now
            <ArrowRight />
          </button>
        </div>
      )}
    </Dialog>
  );
}
