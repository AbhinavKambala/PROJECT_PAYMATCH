# PayMatch

A clinic receptionist hears three ₹500 payment announcements in one minute. Which receipt belongs to which bill? PayMatch puts the evidence beside the bill and lets the receptionist leave an uncertain payment open.

![PayMatch daily reconciliation dashboard](dashboard.png)

## Try a shift

1. Open **Needs review**. Select B-1043 and expand the sample slip. The first receipt on the list belongs to a different bill. Compare IDs before confirming.
2. Resolve the two other same-minute payments, then verify B-1047. Its original payment mode remains visible in the exported CSV after correction.
3. On B-1048, simulate a 20-minute delay. Find the new receipt under Other times.
4. Open **Closing summary**. With all demo bills resolved, ₹1,000 in cash and ₹6,000 in UPI should account for ₹7,000 billed. Reopen a bill to see why matching totals alone cannot close the day.
5. Choose **Reset demo** to repeat. Any saved notes and activity for this shift will be replaced.

## Deploy to Vercel

Push the project files to GitHub and [import the repository into Vercel](https://vercel.com/new). Select the root containing `package.json` and `vercel.json`. Use Node.js 24.x and click **Deploy**.

Vercel runs `npm ci`, builds the Vite app, adds third-party notices and publishes `dist/`. No environment variables or database are required. Shift data stays in the current browser. Use demo records only.

## Publish without a build

The repository includes a static site in **docs/**. Extract the ZIP and commit its contents at the repository root. Keep the directory structure intact. In GitHub Pages settings select branch deployment, your main branch and the **/docs** folder. The repository root contains the development entry point. Use the published Pages URL to share the demo.

## Develop

Use Node.js 24 and npm. From the project root run

    npm ci
    npm run dev

Open the URL printed by Vite. Use these commands to verify and release changes.

    npm test
    npm run build
    npm run preview
    npm run release

The release command rebuilds the site and copies it to docs. Commit updated docs after source changes. CI runs tests, TypeScript checks and a production build on pushes and pull requests. Use npm run format for Prettier.

## Inputs and outputs

In **Import CSV**, download the two sample files. Imports replace the current shift. Use test records only. Each file accepts up to 500 rows and 150 KB, with unique alphanumeric IDs including underscores or hyphens. Use whole positive rupees and 24-hour HH:MM or HH:MM:SS times from the same day.

Bills

    id,time,amount,mode
    B-01,09:15,500,UPI
    B-02,09:20,700,Cash

Successful merchant receipts

    id,time,amount
    TX-123,09:15,500

The reconciliation CSV includes all bills, original and reviewed modes, notes, and any receipts still unlinked. The closing view also supports browser printing to PDF.

## Design

| Module | Responsibility |
| --- | --- |
| src/ledger.ts | Pure calculations, candidate ordering, link validation and state changes |
| src/io.ts | CSV parsing, field validation and export |
| src/demo.ts | Fictional shift and expected demo references |
| src/components/Review.tsx | Reference check, handoff notes, correction and reopening |
| src/components/Tools.tsx | Import, manual receipt entry, help and reset |
| src/main.tsx | Navigation, shift state, browser persistence and reports |
| tests/ | Node test suite covering edge cases and core invariants |

Amounts must agree. Candidates are ordered by minute difference, with a three-minute grouping window. Neither proximity nor equal totals prove identity. Each UPI receipt can belong to one bill at a time. The demo has known answers. Imported data relies on manual reference verification.

## Field test and next development steps

First check whether staff can retrieve a bill-specific reference after a patient leaves. Compare the usual workflow and PayMatch on similar fictional shifts. Measure incorrect links, unresolved bills and time separately. A shorter closing time is useful only if accuracy holds.

- If missing references dominate, test capturing a reference at billing before adding automatic matching.
- If the export schemas differ, add adapters at the CSV boundary while preserving ledger tests.
- Before multi-user use, move persistence behind an authenticated service with role-based access, atomic link constraints, conflict handling and a durable audit trail.

## Limits

This is a single-browser prototype using fictional records. One day is saved in local storage, including saved notes. Changes do not sync across devices or concurrent tabs. Activity is local and resettable. There is no bank connection, settlement verification, patient database, split-payment support or refund handling. Keep real patient and financial information out of the app.

Built with React, TypeScript, Vite, Lucide, Inter and Papa Parse. Third-party notices are in docs/THIRD-PARTY.txt.
