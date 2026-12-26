# Pharmacy Stock Ledger

A lightweight, browser-based prototype for **Digital Pharmacy Stock Expiry and Inventory Audit System** — built from the SEPM (22AI51) case study at Ballari Institute of Technology & Management (Dept. of AIML).

No build step or backend required: open `index.html` in any browser to run it locally. All sample data is stored in `localStorage` and can be reset anytime from the **Overview** screen.

## Features

- **Overview:** Daily summary of active, expired, near-expiry, and low-stock batches, recent audit entries, and an interactive **FEFO (First Expiry, First Out)** preview.
- **Inventory & Batches:** Searchable, filterable batch register sorted by earliest expiry date, with Add Batch, Adjust, Quarantine, Mark Disposed, Print Sheet, and CSV export.
- **Issue Stock (FEFO):** Automatically blocks expired and quarantined batches, pre-selects the earliest valid expiry date, and logs a reason if staff override the suggested batch.
- **Expiry & Stock Alerts:** Separate tabs for **Expired**, **Near Expiry** (configurable 30 / 45 / 60 / 90-day window), **Low Stock**, and **Quarantined / Disposed**.
- **Audit Log & Reconciliation:** Searchable history (`Receipt`, `Issue`, `Adjustment`, `Quarantine`, `Disposal`, `Access`) plus a **Physical vs. Digital Stock Count** worksheet that flags discrepancies live and writes audit records on save.
- **Role-Based Access:** Switch between **Pharmacy Staff** (`S. Patil`, `M. Nair`) and **Admin** (`A. Deshmukh`) in the header. Permission toggles made by Admin are enforced across the app.
- **Case Study:** Profile table, requirements, updated SVG UML diagrams (Use Case, Workflow with alert decision branch, and Class Diagram with `Alert` entity), comparison table, references, and credits.

## Project Structure

- `index.html` — page shell, views, and modals
- `styles.css` — editorial paper-and-ink styles, responsive layout, and print CSS
- `data.js` — seed data with expiry dates generated relative to today
- `diagrams.js` — inline SVG UML diagrams for the Case Study tab
- `app.js` — state management, `localStorage` persistence, FEFO logic, audit recording, RBAC, and CSV export

## Case Study Credits

- **Course:** Software Engineering & Project Management (22AI51)
- **Institution:** Ballari Institute of Technology & Management, Dept. of AIML
- **Team:** E Joshna (`3BR24AI036`), E Veena (`3BR24AI038`), G Pavithra (`3BR24AI041`), J Saniya (`3BR24AI057`)
- **Faculty Coordinator:** Mrs. P Asha Jyothi, Assistant Professor
- **Head of Department:** Dr. B.M. Vidyavathi, Professor
- **Guidelines referenced:** WHO Technical Report Series No. 1025, Annex 7 (2020) and CDSCO
