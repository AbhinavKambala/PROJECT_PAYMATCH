import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ListChecks,
  Wallet,
  History,
  ChartNoAxesCombined,
  HelpCircle,
  RotateCcw,
  ChevronRight,
  CalendarDays,
  Upload,
  Download,
  Search,
  ArrowUpDown,
  ReceiptText,
  ArrowDownLeft,
  Clock3,
  Check,
  Plus,
  Smartphone,
  Banknote,
  Menu,
  X,
  StickyNote,
  Building2,
  ShieldCheck,
  ArrowRight,
  PanelLeft,
  SlidersHorizontal,
  ChevronDown,
  CheckCircle2,
  FlaskConical,
} from "lucide-react";
import { example } from "./demo.ts";
import { summary, total, rupees, dateLabel, status } from "./ledger.ts";
import type { Day, Bill } from "./ledger.ts";
import { csv, download } from "./io.ts";
import { Review, Badge } from "./components/Review.tsx";
import { Tools, type Modal } from "./components/Tools.tsx";
import "./style.css";

const KEY = "paymatch.day.v1";
function initial(): Day {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (
        d.bills?.length &&
        Array.isArray(d.payments) &&
        Array.isArray(d.events)
      )
        return d;
    }
  } catch {}
  return example();
}
const navigation = [
  ["Reconciliation", ListChecks],
  ["UPI payments", Wallet],
  ["Closing summary", ChartNoAxesCombined],
  ["Activity log", History],
] as const;
const modes = ["All modes", "UPI", "Cash"];
const filters = ["All bills", "Needs review", "Matched"];
const actual = (b: Bill) => (b.match && b.match !== "Cash" ? "UPI" : b.mode);

function App() {
  const [d, setDay] = useState(initial),
    [page, setPage] = useState(0),
    [modal, setModal] = useState<Modal>(),
    [bill, setBill] = useState(""),
    [filter, setFilter] = useState(0),
    [mode, setMode] = useState("All modes"),
    [query, search] = useState(""),
    [reverse, sort] = useState(false),
    [menu, setMenu] = useState(false),
    [collapsed, fold] = useState(false),
    [saved, setSaved] = useState(true),
    [msg, toast] = useState(""),
    [unlinked, only] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [d]);
  useEffect(() => {
    const t = setTimeout(() => toast(""), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const s = summary(d),
    pool = s.unused,
    selected = d.bills.find((b) => b.id === bill);
  const matchQuery = (str: string) =>
    str.toLowerCase().includes(query.trim().toLowerCase());
  const visible = d.bills
    .filter(
      (b) =>
        (!filter || (filter === 2 ? b.match : !b.match)) &&
        (mode === "All modes" || actual(b) === mode) &&
        matchQuery(b.id + " " + (b.match || "")),
    )
    .sort((a, b) => a.time.localeCompare(b.time) * (reverse ? -1 : 1));
  const payments = d.payments.filter(
    (p) => (!unlinked || pool.includes(p)) && matchQuery(p.id),
  );
  function go(n: number) {
    setPage(n);
    search("");
    setFilter(0);
    setMode(modes[0]);
    only(false);
    setMenu(false);
    setBill("");
    window.scrollTo(0, 0);
  }
  function open(m: Modal) {
    setModal(m);
    setMenu(false);
  }
  function save(day: Day) {
    setDay(day);
    toast(day.events[0]?.action || "Demo restored");
  }
  function next(day: Day) {
    const i = day.bills.findIndex((b) => b.id === bill);
    const other = [...day.bills.slice(i + 1), ...day.bills.slice(0, i)].find(
      (b) => !b.match,
    );
    setBill(other?.id || "");
    if (!other && !day.bills.some((x) => !x.match)) go(2);
  }
  function exportCSV() {
    download("PayMatch-" + (d.demo ? "demo-" : "") + d.date, csv(d));
    toast("CSV report generated");
  }
  const counts = [d.bills.length, s.open.length, s.matched];
  const find = (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label="Search"
        value={query}
        placeholder={page === 1 ? "Search payment ID" : "Search bill or UPI ID"}
        onChange={(e) => search(e.target.value)}
      />
    </label>
  );
  return (
    <div
      className={"app " + (menu ? "mobile " : "") + (collapsed ? "fold" : "")}
    >
      {menu && (
        <button
          className="shade"
          aria-label="Close menu"
          onClick={() => setMenu(false)}
        />
      )}
      <aside>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          PayMatch
          <button
            className="bare mobileOnly"
            onClick={() => setMenu(false)}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        <div className="clinic">
          <span>
            <Building2 />
          </span>
          <div>
            <b>Clinic desk</b>
            <small>Reception</small>
          </div>
        </div>
        <div className="caption">Workspace</div>
        {navigation.map(([title, Icon], i) => (
          <button
            key={title}
            className={"nav " + (page === i ? "active" : "")}
            onClick={() => go(i)}
          >
            <Icon />
            {title}
          </button>
        ))}
        <div className="spacer" />
        <button className="nav" onClick={() => open("Guide")}>
          <HelpCircle />
          Quick guide
        </button>
        <button className="nav" onClick={() => open("Reset demo")}>
          <RotateCcw />
          Reset demo
        </button>
        <div className="local">
          <ShieldCheck />
          <div>
            <b>{saved ? "Saved locally" : "Storage unavailable"}</b>
            <small>
              {saved ? "On this browser only" : "Export before closing"}
            </small>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="row">
            <button
              className="bare desktop"
              aria-label="Toggle sidebar"
              onClick={() => fold(!collapsed)}
            >
              <PanelLeft />
            </button>
            <button
              className="bare mobileOnly"
              aria-label="Menu"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <span className="crumb">
              Workspace <ChevronRight />
            </span>
            <b>{navigation[page][0]}</b>
          </div>
          <div className="row">
            <button className="demo" onClick={() => open("Guide")}>
              <FlaskConical />
              {d.demo ? "Demo data" : "Test CSV"}
            </button>
            <button
              className="bare desktop"
              aria-label="Guide"
              onClick={() => open("Guide")}
            >
              <HelpCircle />
            </button>
            <span className="avatar">CR</span>
          </div>
        </header>
        <section className="page">
          <div className="spread hero">
            <div>
              <h1>
                {page === 0 ? "Daily reconciliation" : navigation[page][0]}
              </h1>
              <div className="date">
                <CalendarDays />
                {dateLabel(d.date)}
                <i /> {d.demo ? "Sample clinic shift" : "Imported shift"}
              </div>
            </div>
            <div className="row">
              {page === 1 ? (
                <button onClick={() => open("Add payment")}>
                  <Plus />
                  Add payment
                </button>
              ) : (
                <button onClick={() => open("Import data")}>
                  <Upload />
                  Import CSV
                </button>
              )}
              <button className="primary" onClick={exportCSV}>
                <Download />
                Export report
              </button>
            </div>
          </div>
          {page !== 3 && (
            <div className="metrics">
              <button className="metric progress" onClick={() => go(2)}>
                <div>
                  <span>Reconciled</span>
                  <strong>{s.percent}%</strong>
                  <small>
                    {s.matched} of {counts[0]} bills matched
                  </small>
                </div>
                <svg viewBox="0 0 80 80" className="ring">
                  <circle cx="40" cy="40" r="33" stroke="#ffffff36" />
                  <circle
                    cx="40"
                    cy="40"
                    r="33"
                    pathLength="100"
                    stroke="white"
                    strokeDasharray={s.percent + " 100"}
                    transform="rotate(-90 40 40)"
                  />
                  <path d="M29 40l8 8 15-16" stroke="white" strokeWidth="4" />
                </svg>
              </button>
              <button className="metric" onClick={() => go(0)}>
                <span>
                  <em>
                    <ReceiptText />
                  </em>
                  Total billed
                </span>
                <strong>{rupees(total(d.bills))}</strong>
                <small>{counts[0]} clinic bills</small>
              </button>
              <button className="metric" onClick={() => go(1)}>
                <span>
                  <em className="green">
                    <ArrowDownLeft />
                  </em>
                  UPI received
                </span>
                <strong>{rupees(total(d.payments))}</strong>
                <small>
                  {d.payments.length} payments · {pool.length} unlinked
                </small>
              </button>
              <button
                className="metric"
                onClick={() => {
                  go(0);
                  setFilter(1);
                }}
              >
                <span>
                  <em className="orange">
                    <Clock3 />
                  </em>
                  Needs review
                </span>
                <strong>{s.open.length}</strong>
                <small>{rupees(total(s.open))} in open bills</small>
              </button>
            </div>
          )}
          {page === 0 && (
            <div className="panel">
              <div className="toolbar spread">
                <div className="tabs">
                  {filters.map((t, i) => (
                    <button
                      key={t}
                      className={filter === i ? "on" : ""}
                      onClick={() => setFilter(i)}
                    >
                      {t}
                      <span>{counts[i]}</span>
                    </button>
                  ))}
                </div>
                <div className="row">
                  {find}
                  <label className="mode">
                    <SlidersHorizontal />
                    {mode === "All modes" ? "Filter" : mode}
                    <ChevronDown />
                    <select
                      aria-label="Payment mode"
                      value={mode}
                      onChange={(e) => setMode(e.target.value)}
                    >
                      {modes.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Bill ID</th>
                      <th>
                        <button className="bare" onClick={() => sort(!reverse)}>
                          Time <ArrowUpDown />
                        </button>
                      </th>
                      <th>Amount</th>
                      <th>Mode</th>
                      <th>Status</th>
                      <th>UPI reference</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((b) => (
                      <tr
                        key={b.id}
                        className="selectable"
                        onClick={() => setBill(b.id)}
                      >
                        <td>
                          <b>{b.id}</b>
                          {b.note && <StickyNote className="tiny" />}
                        </td>
                        <td>{b.time}</td>
                        <td>
                          <b>{rupees(b.amount)}</b>
                        </td>
                        <td>
                          <span className="payMode">
                            {actual(b) === "UPI" ? (
                              <Smartphone />
                            ) : (
                              <Banknote />
                            )}
                            {actual(b)}
                          </span>
                        </td>
                        <td>
                          <Badge label={status(b, pool)} />
                        </td>
                        <td className="ref">
                          {b.match && b.match !== "Cash" ? b.match : "—"}
                        </td>
                        <td>
                          <button
                            className={b.match ? "bare arrow" : "link"}
                            aria-label={"Review " + b.id}
                          >
                            {!b.match && "Review"}
                            <ChevronRight />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!visible.length && (
                <p className="empty">
                  No bills in this view.{" "}
                  <button className="link" onClick={() => go(0)}>
                    Show all
                  </button>
                </p>
              )}
              <div className="spread foot">
                <small>
                  Showing {visible.length} of {counts[0]} bills
                </small>
                <button className="link" onClick={() => go(2)}>
                  Closing summary <ArrowRight />
                </button>
              </div>
            </div>
          )}
          {page === 1 && (
            <div className="panel">
              <div className="toolbar spread">
                <div className="tabs">
                  {["All payments", "Unlinked"].map((t, i) => (
                    <button
                      className={+unlinked === i ? "on" : ""}
                      key={t}
                      onClick={() => only(!!i)}
                    >
                      {t}
                      <span>{i ? pool.length : d.payments.length}</span>
                    </button>
                  ))}
                </div>
                {find}
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Payment ID</th>
                      <th>Time</th>
                      <th>Amount</th>
                      <th>Bill</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => {
                      const b = d.bills.find((x) => x.match === p.id);
                      return (
                        <tr key={p.id}>
                          <td>
                            <b>{p.id}</b>
                          </td>
                          <td>{p.time}</td>
                          <td>{rupees(p.amount)}</td>
                          <td>
                            {b ? (
                              <button
                                className="link"
                                onClick={() => setBill(b.id)}
                              >
                                {b.id}
                              </button>
                            ) : (
                              <button
                                className="link"
                                onClick={() => {
                                  go(0);
                                  setFilter(1);
                                }}
                              >
                                Open bills
                              </button>
                            )}
                          </td>
                          <td>
                            <Badge label={b ? "Matched" : "Unlinked"} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {!payments.length && (
                <p className="empty">No payments in this view.</p>
              )}
            </div>
          )}
          {page === 2 && (
            <div className="columns">
              <section className="panel pad">
                <h2>Shift totals</h2>
                {[
                  ["Total billed", total(d.bills)],
                  ["Confirmed cash", s.cash],
                  ["Linked UPI payments", s.linked],
                  ["Open bills", total(s.open)],
                  ["Unlinked UPI payments", total(pool)],
                ].map(([label, n]) => (
                  <div className="line spread" key={label}>
                    {label}
                    <b>{rupees(+n)}</b>
                  </div>
                ))}
              </section>
              <section className="panel pad">
                <h2>
                  {s.complete ? (
                    <>
                      <CheckCircle2 />
                      All entries accounted for
                    </>
                  ) : (
                    "Review outstanding items"
                  )}
                </h2>
                <p>
                  {s.complete
                    ? "Verify the cash drawer before closing the shift."
                    : "Bills and receipts can balance even when they belong to different people. Review both lists before closing."}
                </p>
                {s.open.length > 0 && (
                  <button
                    className="wide"
                    onClick={() => {
                      go(0);
                      setFilter(1);
                    }}
                  >
                    {s.open.length} open bills <ArrowRight />
                  </button>
                )}
                {pool.length > 0 && (
                  <button
                    className="wide"
                    onClick={() => {
                      go(1);
                      only(true);
                    }}
                  >
                    {pool.length} unlinked payments <ArrowRight />
                  </button>
                )}
                <button className="wide primary" onClick={() => window.print()}>
                  Print summary / Save PDF
                </button>
              </section>
            </div>
          )}
          {page === 3 && (
            <section className="panel pad">
              <h2>Changes for this shift</h2>
              {d.events.map((e, i) => (
                <div key={i} className="line spread">
                  <div>
                    <b>{e.action}</b>
                    <small>{e.detail}</small>
                  </div>
                  <small>{new Date(e.at).toLocaleString()}</small>
                </div>
              ))}
              {!d.events.length && (
                <p>Match a bill or add a payment to see your changes here.</p>
              )}
            </section>
          )}
          <footer>
            {d.demo
              ? "Fictional records for demonstration."
              : "Test records only."}{" "}
            No bank or clinic connection.
          </footer>
        </section>
      </main>
      {modal && (
        <Tools
          mode={modal}
          day={d}
          close={() => setModal(undefined)}
          save={(day) => {
            save(day);
            go(modal === "Add payment" ? 1 : 0);
          }}
        />
      )}
      {selected && (
        <Review
          key={selected.id}
          day={d}
          bill={selected}
          close={() => setBill("")}
          next={next}
          save={save}
        />
      )}
      {msg && !selected && (
        <div className="toast" role="status">
          <Check />
          {msg}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
