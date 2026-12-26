/* ============================================================
   Clean Vector UML Diagrams for the Case Study Tab
   Resolves visual overlap from Slide 10, centers Figure 2 with
   a decision branch, and adds methods + Alert class to Figure 3.
   ============================================================ */

(function () {
  function renderUseCaseDiagram() {
    return `
      <svg viewBox="0 0 820 410" width="820" height="410" role="img" aria-label="Use Case Diagram for Pharmacy Stock and Audit System" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif">
        <defs>
          <marker id="ucArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#4d5550"/>
          </marker>
        </defs>

        <!-- System boundary -->
        <rect x="175" y="20" width="470" height="370" rx="6" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.6"/>
        <text x="410" y="46" text-anchor="middle" font-size="14" font-weight="600" fill="#1e2320">Pharmacy Stock &amp; Audit System</text>

        <!-- Admin actor (left) -->
        <g stroke="#1e2320" stroke-width="1.6" fill="none">
          <circle cx="78" cy="145" r="15" fill="#fdfcf9"/>
          <line x1="78" y1="160" x2="78" y2="208"/>
          <line x1="50" y1="176" x2="106" y2="176"/>
          <line x1="78" y1="208" x2="55" y2="240"/>
          <line x1="78" y1="208" x2="101" y2="240"/>
        </g>
        <text x="78" y="264" text-anchor="middle" font-size="13" font-weight="600" fill="#1e2320">Admin</text>

        <!-- Pharmacy Staff actor (right) -->
        <g stroke="#1e2320" stroke-width="1.6" fill="none">
          <circle cx="742" cy="165" r="15" fill="#fdfcf9"/>
          <line x1="742" y1="180" x2="742" y2="228"/>
          <line x1="714" y1="196" x2="770" y2="196"/>
          <line x1="742" y1="228" x2="719" y2="260"/>
          <line x1="742" y1="228" x2="765" y2="260"/>
        </g>
        <text x="742" y="284" text-anchor="middle" font-size="13" font-weight="600" fill="#1e2320">Pharmacy Staff</text>

        <!-- Admin association lines -->
        <line x1="108" y1="178" x2="215" y2="102" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="108" y1="184" x2="215" y2="170" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="108" y1="194" x2="215" y2="338" stroke="#4d5550" stroke-width="1.3"/>

        <!-- Staff association lines -->
        <line x1="712" y1="196" x2="598" y2="102" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="712" y1="201" x2="598" y2="160" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="712" y1="206" x2="598" y2="218" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="712" y1="211" x2="598" y2="276" stroke="#4d5550" stroke-width="1.3"/>
        <line x1="712" y1="216" x2="598" y2="338" stroke="#4d5550" stroke-width="1.3"/>

        <!-- Dashed include / extend relations -->
        <line x1="422" y1="227" x2="386" y2="269" stroke="#6c736e" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ucArrow)"/>
        <text x="372" y="246" text-anchor="end" font-size="10.5" fill="#4d5550">&laquo;include&raquo;</text>

        <line x1="426" y1="205" x2="430" y2="176" stroke="#6c736e" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#ucArrow)"/>
        <text x="418" y="195" text-anchor="end" font-size="10.5" fill="#4d5550">&laquo;extend&raquo;</text>

        <!-- Admin use cases -->
        <ellipse cx="305" cy="100" rx="92" ry="25" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.3"/>
        <text x="305" y="104" text-anchor="middle" font-size="12" fill="#1e2320">Manage users</text>

        <ellipse cx="305" cy="168" rx="92" ry="27" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.3"/>
        <text x="305" y="165" text-anchor="middle" font-size="12" fill="#1e2320">Manage access</text>
        <text x="305" y="180" text-anchor="middle" font-size="12" fill="#1e2320">permissions</text>

        <!-- Shared / Staff use cases -->
        <ellipse cx="506" cy="100" rx="94" ry="25" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.3"/>
        <text x="506" y="97" text-anchor="middle" font-size="11.8" fill="#1e2320">Manage medicines</text>
        <text x="506" y="112" text-anchor="middle" font-size="11.8" fill="#1e2320">&amp; batches</text>

        <ellipse cx="506" cy="160" rx="94" ry="23" fill="#fbf2e1" stroke="#9a5b08" stroke-width="1.3"/>
        <text x="506" y="164" text-anchor="middle" font-size="12" fill="#1e2320">Check expiry alerts</text>

        <ellipse cx="506" cy="218" rx="94" ry="23" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.3"/>
        <text x="506" y="222" text-anchor="middle" font-size="12" fill="#1e2320">Issue &amp; update stock</text>

        <ellipse cx="506" cy="276" rx="94" ry="23" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.3"/>
        <text x="506" y="280" text-anchor="middle" font-size="12" fill="#1e2320">Perform stock audits</text>

        <ellipse cx="305" cy="280" rx="92" ry="23" fill="#efece4" stroke="#6c736e" stroke-width="1.2"/>
        <text x="305" y="284" text-anchor="middle" font-size="11.8" fill="#1e2320">Record audit log</text>

        <ellipse cx="406" cy="342" rx="194" ry="24" fill="#eaf1f6" stroke="#25577a" stroke-width="1.3"/>
        <text x="406" y="346" text-anchor="middle" font-size="12" fill="#1e2320">View reports &amp; export audit CSV</text>
      </svg>
    `;
  }

  function renderWorkflowDiagram() {
    return `
      <svg viewBox="0 0 760 440" width="760" height="440" role="img" aria-label="System Workflow Diagram" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif">
        <defs>
          <marker id="wfArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e2320"/>
          </marker>
        </defs>

        <!-- Step 1 -->
        <rect x="200" y="18" width="360" height="46" rx="5" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.4"/>
        <text x="380" y="46" text-anchor="middle" font-size="13" font-weight="500" fill="#1e2320">1. Enter medicine, batch, quantity &amp; expiry date</text>

        <line x1="380" y1="64" x2="380" y2="92" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>

        <!-- Step 2 -->
        <rect x="200" y="94" width="360" height="46" rx="5" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.4"/>
        <text x="380" y="122" text-anchor="middle" font-size="13" font-weight="500" fill="#1e2320">2. Validate fields &amp; store batch in ledger</text>

        <line x1="380" y1="140" x2="380" y2="168" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>

        <!-- Decision diamond -->
        <polygon points="380,170 500,224 380,278 260,224" fill="#fbf2e1" stroke="#9a5b08" stroke-width="1.5"/>
        <text x="380" y="219" text-anchor="middle" font-size="12" font-weight="600" fill="#1e2320">Expired, near-expiry,</text>
        <text x="380" y="236" text-anchor="middle" font-size="12" font-weight="600" fill="#1e2320">or below reorder?</text>

        <!-- Yes branch (left) -->
        <line x1="260" y1="224" x2="118" y2="224" stroke="#1e2320" stroke-width="1.4"/>
        <line x1="118" y1="224" x2="118" y2="286" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>
        <text x="190" y="215" text-anchor="middle" font-size="11.5" font-weight="600" fill="#9b2c20">Yes</text>

        <rect x="24" y="288" width="212" height="58" rx="5" fill="#f9ebe9" stroke="#9b2c20" stroke-width="1.4"/>
        <text x="130" y="313" text-anchor="middle" font-size="12" font-weight="600" fill="#9b2c20">Generate alert &amp; restrict</text>
        <text x="130" y="330" text-anchor="middle" font-size="11.5" fill="#1e2320">Block expired; quarantine / reorder</text>

        <!-- No branch (right) -->
        <line x1="500" y1="224" x2="638" y2="224" stroke="#1e2320" stroke-width="1.4"/>
        <line x1="638" y1="224" x2="638" y2="286" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>
        <text x="568" y="215" text-anchor="middle" font-size="11.5" font-weight="600" fill="#266041">No</text>

        <rect x="524" y="288" width="212" height="58" rx="5" fill="#e7f2ec" stroke="#266041" stroke-width="1.4"/>
        <text x="630" y="313" text-anchor="middle" font-size="12" font-weight="600" fill="#266041">Keep in active FEFO queue</text>
        <text x="630" y="330" text-anchor="middle" font-size="11.5" fill="#1e2320">Pick earliest valid expiry first</text>

        <!-- Merge arrows -->
        <line x1="130" y1="346" x2="130" y2="394" stroke="#1e2320" stroke-width="1.4"/>
        <line x1="130" y1="394" x2="226" y2="394" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>
        <line x1="630" y1="346" x2="630" y2="394" stroke="#1e2320" stroke-width="1.4"/>
        <line x1="630" y1="394" x2="534" y2="394" stroke="#1e2320" stroke-width="1.4" marker-end="url(#wfArrow)"/>

        <!-- Final Step -->
        <rect x="228" y="368" width="304" height="52" rx="5" fill="#eaf1f6" stroke="#25577a" stroke-width="1.5"/>
        <text x="380" y="391" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">Update stock &amp; write AuditRecord</text>
        <text x="380" y="408" text-anchor="middle" font-size="11.2" fill="#4d5550">Reconcile periodically with physical count</text>
      </svg>
    `;
  }

  function renderClassDiagram() {
    return `
      <svg viewBox="0 0 860 360" width="860" height="360" role="img" aria-label="Class Diagram of the Pharmacy Data Model" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans, sans-serif">
        <!-- Medicine -->
        <g transform="translate(18, 28)">
          <rect width="170" height="145" rx="3" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.4"/>
          <rect width="170" height="30" rx="2" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.4"/>
          <text x="85" y="20" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">Medicine</text>
          <text x="10" y="50" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- medicineID: string</text>
          <text x="10" y="67" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- name: string</text>
          <text x="10" y="84" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- category: string</text>
          <text x="10" y="101" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- unit: string</text>
          <line x1="0" y1="112" x2="170" y2="112" stroke="#1c5b4c" stroke-width="1"/>
          <text x="10" y="130" font-size="11" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ getFEFOBatches()</text>
        </g>

        <!-- Relation Medicine 1 — * Batch -->
        <line x1="188" y1="98" x2="234" y2="98" stroke="#1e2320" stroke-width="1.3"/>
        <text x="195" y="90" font-size="11" font-weight="600" fill="#1e2320">1</text>
        <text x="220" y="90" font-size="11" font-weight="600" fill="#1e2320">*</text>

        <!-- Batch -->
        <g transform="translate(234, 28)">
          <rect width="184" height="170" rx="3" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.4"/>
          <rect width="184" height="30" rx="2" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.4"/>
          <text x="92" y="20" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">Batch</text>
          <text x="10" y="50" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- batchNumber: string</text>
          <text x="10" y="67" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- expiryDate: Date</text>
          <text x="10" y="84" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- quantity: int</text>
          <text x="10" y="101" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- reorderLevel: int</text>
          <text x="10" y="118" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- status: enum</text>
          <line x1="0" y1="129" x2="184" y2="129" stroke="#1c5b4c" stroke-width="1"/>
          <text x="10" y="146" font-size="11" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ isExpired(): bool</text>
          <text x="10" y="162" font-size="11" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ quarantine()</text>
        </g>

        <!-- Relation Batch 1 — * StockTransaction -->
        <line x1="418" y1="98" x2="464" y2="98" stroke="#1e2320" stroke-width="1.3"/>
        <text x="425" y="90" font-size="11" font-weight="600" fill="#1e2320">1</text>
        <text x="450" y="90" font-size="11" font-weight="600" fill="#1e2320">*</text>

        <!-- StockTransaction -->
        <g transform="translate(464, 28)">
          <rect width="184" height="156" rx="3" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.4"/>
          <rect width="184" height="30" rx="2" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.4"/>
          <text x="92" y="20" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">StockTransaction</text>
          <text x="10" y="50" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- transactionID: string</text>
          <text x="10" y="67" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- date: DateTime</text>
          <text x="10" y="84" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- quantityDelta: int</text>
          <text x="10" y="101" font-size="11" font-family="IBM Plex Mono, monospace" fill="#1e2320">- type: Receipt|Issue|Adj</text>
          <line x1="0" y1="112" x2="184" y2="112" stroke="#1c5b4c" stroke-width="1"/>
          <text x="10" y="130" font-size="11" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ apply(): void</text>
          <text x="10" y="146" font-size="11" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ validateFEFO()</text>
        </g>

        <!-- Relation StockTransaction 1 — 1 AuditRecord -->
        <line x1="648" y1="98" x2="674" y2="98" stroke="#1e2320" stroke-width="1.3"/>
        <text x="651" y="90" font-size="11" font-weight="600" fill="#1e2320">1</text>
        <text x="665" y="90" font-size="11" font-weight="600" fill="#1e2320">1</text>

        <!-- AuditRecord -->
        <g transform="translate(674, 28)">
          <rect width="176" height="156" rx="3" fill="#fdfcf9" stroke="#25577a" stroke-width="1.4"/>
          <rect width="176" height="30" rx="2" fill="#eaf1f6" stroke="#25577a" stroke-width="1.4"/>
          <text x="88" y="20" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">AuditRecord</text>
          <text x="10" y="50" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- auditID: string</text>
          <text x="10" y="67" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- user: string</text>
          <text x="10" y="84" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- timestamp: DateTime</text>
          <text x="10" y="101" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- stockChanges: string</text>
          <line x1="0" y1="112" x2="176" y2="112" stroke="#25577a" stroke-width="1"/>
          <text x="10" y="130" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ exportCSV()</text>
          <text x="10" y="146" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ isImmutable()</text>
        </g>

        <!-- Relation Batch 1 — 0..* Alert -->
        <line x1="326" y1="198" x2="326" y2="232" stroke="#9a5b08" stroke-width="1.3"/>
        <text x="334" y="212" font-size="11" font-weight="600" fill="#9a5b08">1</text>
        <text x="334" y="227" font-size="11" font-weight="600" fill="#9a5b08">0..*</text>

        <!-- Alert (new entity filling gap from Slide 12) -->
        <g transform="translate(234, 232)">
          <rect width="184" height="112" rx="3" fill="#fdfcf9" stroke="#9a5b08" stroke-width="1.4"/>
          <rect width="184" height="28" rx="2" fill="#fbf2e1" stroke="#9a5b08" stroke-width="1.4"/>
          <text x="92" y="19" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">Alert</text>
          <text x="10" y="48" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- alertType: Exp|Near|Low</text>
          <text x="10" y="64" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- thresholdDays: int</text>
          <line x1="0" y1="74" x2="184" y2="74" stroke="#9a5b08" stroke-width="1"/>
          <text x="10" y="92" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ evaluate(batch): Alert?</text>
        </g>

        <!-- User -->
        <g transform="translate(674, 232)">
          <rect width="176" height="112" rx="3" fill="#fdfcf9" stroke="#1c5b4c" stroke-width="1.4"/>
          <rect width="176" height="28" rx="2" fill="#e8f1ee" stroke="#1c5b4c" stroke-width="1.4"/>
          <text x="88" y="19" text-anchor="middle" font-size="12.5" font-weight="600" fill="#1e2320">User</text>
          <text x="10" y="48" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- userID: string</text>
          <text x="10" y="64" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#1e2320">- role: Admin|Staff</text>
          <line x1="0" y1="74" x2="176" y2="74" stroke="#1c5b4c" stroke-width="1"/>
          <text x="10" y="92" font-size="10.8" font-family="IBM Plex Mono, monospace" fill="#4d5550">+ can(permission): bool</text>
        </g>

        <!-- User 1 — * AuditRecord -->
        <line x1="764" y1="184" x2="764" y2="232" stroke="#1e2320" stroke-width="1.3"/>
        <text x="772" y="198" font-size="11" font-weight="600" fill="#1e2320">*</text>
        <text x="772" y="226" font-size="11" font-weight="600" fill="#1e2320">1</text>

        <!-- Legend -->
        <text x="18" y="340" font-size="11" fill="#6c736e">Multiplicity: 1 = one &middot; * = many &middot; 0..* = zero or many</text>
      </svg>
    `;
  }

  window.CaseStudyDiagrams = {
    mount() {
      const uc = document.getElementById("diagramUseCase");
      const wf = document.getElementById("diagramWorkflow");
      const cl = document.getElementById("diagramClass");
      if (uc) uc.innerHTML = renderUseCaseDiagram();
      if (wf) wf.innerHTML = renderWorkflowDiagram();
      if (cl) cl.innerHTML = renderClassDiagram();
    }
  };
})();
