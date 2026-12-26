/* ============================================================
   Pharmacy Stock Ledger — Application Logic
   Local-storage backed prototype for SEPM Case Study (22AI51)
   ============================================================ */

(function () {
  const STORAGE_KEY = "pharmacy_stock_ledger_v1";

  let state = loadState();
  let currentView = "overview";
  let currentAlertTab = "expired";
  let currentAuditTab = "history";
  let reconcileDraft = {}; // { [batchId]: { count: string, note: string } }

  // ---------- Persistence ----------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.batches) && Array.isArray(parsed.medicines)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn("Could not read saved ledger state:", err);
    }
    return window.PharmacySeed.createSeedState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Could not save ledger state:", err);
    }
  }

  // ---------- Helpers ----------
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function daysUntil(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    target.setHours(0, 0, 0, 0);
    return Math.round((target - startOfToday()) / (1000 * 60 * 60 * 24));
  }

  function formatDate(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatTimestamp(isoTs) {
    const date = new Date(isoTs);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    if (isToday) return `Today, ${time}`;
    const dayStr = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    return `${dayStr}, ${time}`;
  }

  function formatRelativeDays(days) {
    if (days < 0) {
      const abs = Math.abs(days);
      return `Expired ${abs} ${abs === 1 ? "day" : "days"} ago`;
    }
    if (days === 0) return "Expires today";
    if (days === 1) return "1 day left";
    return `${days} days left`;
  }

  function getMedicine(medicineId) {
    return state.medicines.find((m) => m.id === medicineId);
  }

  function getActiveUser() {
    const found = state.users.find((u) => u.id === state.activeUserId && u.active);
    if (found) return found;
    const fallback = state.users.find((u) => u.active) || state.users[0];
    if (fallback) state.activeUserId = fallback.id;
    return fallback;
  }

  function isAdmin() {
    const u = getActiveUser();
    return Boolean(u && u.role === "Admin");
  }

  function hasPermission(key) {
    if (isAdmin()) return true;
    const perm = state.permissions.find((p) => p.key === key);
    return perm ? perm.enabled : true;
  }

  function classifyBatch(batch) {
    const days = daysUntil(batch.expiryDate);
    if (batch.status === "disposed") {
      return { days, expiryState: "disposed", isLow: false, active: false };
    }
    if (batch.status === "quarantined") {
      return { days, expiryState: "quarantined", isLow: false, active: false };
    }
    let expiryState = "healthy";
    if (days < 0) expiryState = "expired";
    else if (days <= state.nearExpiryDays) expiryState = "near";

    const isLow = batch.quantity <= batch.reorderLevel;
    return { days, expiryState, isLow, active: true };
  }

  function recordAudit({ type, medicineName, batchNumber, beforeQty, afterQty, unit, reason }) {
    const user = getActiveUser();
    const auditId = `AUD-${state.nextAuditSeq++}`;
    const transactionId = `TXN-${state.nextTxnSeq++}`;
    state.auditLogs.unshift({
      auditId,
      transactionId,
      timestamp: new Date().toISOString(),
      user: user ? user.name : "System",
      role: user ? user.role : "System",
      type,
      medicineName: medicineName || "—",
      batchNumber: batchNumber || "—",
      beforeQty: beforeQty === undefined ? null : beforeQty,
      afterQty: afterQty === undefined ? null : afterQty,
      unit: unit || "",
      reason
    });
  }

  function showToast(message, isError = false) {
    const region = document.getElementById("toastRegion");
    const el = document.createElement("div");
    el.className = `toast${isError ? " error" : ""}`;
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function requirePerm(key, label) {
    if (!hasPermission(key)) {
      showToast(`Permission restricted by Admin: ${label}.`, true);
      return false;
    }
    return true;
  }

  function downloadCsv(filename, rows) {
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const s = String(cell ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function computeMetrics() {
    let activeBatches = 0;
    let expired = 0;
    let near = 0;
    let low = 0;
    let quarantined = 0;
    const medIds = new Set();

    state.batches.forEach((b) => {
      const info = classifyBatch(b);
      if (info.active) {
        activeBatches++;
        medIds.add(b.medicineId);
        if (info.expiryState === "expired") expired++;
        if (info.expiryState === "near") near++;
        if (info.isLow) low++;
      } else {
        quarantined++;
      }
    });

    return {
      activeBatches,
      medCount: medIds.size,
      expired,
      near,
      low,
      quarantined,
      totalAlerts: expired + near + low
    };
  }

  // ---------- Navigation ----------
  function switchView(viewName, options = {}) {
    currentView = viewName;
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === viewName);
    });

    // Close mobile menu
    const mobileNav = document.getElementById("mobileNav");
    const menuBtn = document.getElementById("mobileMenuBtn");
    if (mobileNav && !mobileNav.hidden) {
      mobileNav.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    }

    if (options.alertTab) {
      currentAlertTab = options.alertTab;
    }
    if (options.subtab && viewName === "audit") {
      currentAuditTab = options.subtab;
    }
    if (options.filter && viewName === "inventory") {
      document.getElementById("invStatusFilter").value = options.filter;
    }

    renderAll();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ---------- Header & User Switcher ----------
  function renderHeader() {
    const metrics = computeMetrics();
    const badge = document.getElementById("navAlertCount");
    badge.textContent = metrics.totalAlerts;
    badge.classList.toggle("zero", metrics.totalAlerts === 0);

    const select = document.getElementById("activeUserSelect");
    const activeUsers = state.users.filter((u) => u.active);
    select.innerHTML = activeUsers
      .map((u) => `<option value="${u.id}">${escapeHtml(u.name)} · ${escapeHtml(u.role === "Admin" ? "Admin" : "Staff")}</option>`)
      .join("");
    const current = getActiveUser();
    if (current) select.value = current.id;

    const dot = document.getElementById("activeUserDot");
    dot.classList.toggle("admin", current && current.role === "Admin");

    // Disable buttons clearly when permission is turned off for staff
    const canAdd = hasPermission("addBatch");
    const canIssue = hasPermission("issueStock");
    const canExport = hasPermission("exportReports");
    const canAudit = hasPermission("performAudit");

    document.getElementById("addBatchBtn").disabled = !canAdd;
    document.getElementById("quickIssueBtn").disabled = !canIssue;
    document.getElementById("inventoryIssueBtn").disabled = !canIssue;
    document.getElementById("exportInventoryCsvBtn").disabled = !canExport;
    document.getElementById("printInventoryBtn").disabled = !canExport;
    document.getElementById("exportAuditCsvBtn").disabled = !canExport;
    document.getElementById("printAuditBtn").disabled = !canExport;
    document.getElementById("commitReconcileBtn").disabled = !canAudit;
    document.getElementById("addUserBtn").disabled = !isAdmin();
  }

  // ---------- Overview ----------
  function renderOverview() {
    const m = computeMetrics();
    const user = getActiveUser();

    document.getElementById("todayDateLabel").textContent = startOfToday().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
    document.getElementById("signedInLabel").textContent = user ? `${user.name} (${user.role})` : "—";
    document.getElementById("alertWindowLabel").textContent = `${state.nearExpiryDays} days`;

    document.getElementById("statTotalBatches").textContent = m.activeBatches;
    document.getElementById("statTotalMeds").textContent = `${m.medCount} medicines`;
    document.getElementById("statExpired").textContent = m.expired;
    document.getElementById("statNearExpiry").textContent = m.near;
    document.getElementById("statNearSub").textContent = `Within ${state.nearExpiryDays} days`;
    document.getElementById("statLowStock").textContent = m.low;
    document.getElementById("statAudits").textContent = state.auditLogs.length;

    // Priority attention list
    const flagged = state.batches
      .map((b) => ({ batch: b, med: getMedicine(b.medicineId), info: classifyBatch(b) }))
      .filter((x) => x.info.active && (x.info.expiryState === "expired" || x.info.expiryState === "near" || x.info.isLow))
      .sort((a, b) => a.info.days - b.info.days)
      .slice(0, 6);

    const attEl = document.getElementById("overviewAttentionList");
    if (flagged.length === 0) {
      attEl.innerHTML = `<div class="empty-state"><strong>Shelf looks clear</strong>No expired, near-expiry, or low-stock batches right now.</div>`;
    } else {
      attEl.innerHTML = flagged
        .map(({ batch, med, info }) => {
          let tag = "";
          if (info.expiryState === "expired") {
            tag = `<span class="status-tag status-expired">Expired</span>`;
          } else if (info.expiryState === "near") {
            tag = `<span class="status-tag status-near">${info.days}d left</span>`;
          } else {
            tag = `<span class="status-tag status-low">Low stock</span>`;
          }
          return `
            <div class="attention-item">
              <div class="attention-main">
                <strong>${escapeHtml(med ? med.name : "Unknown")}</strong>
                <div class="attention-meta">
                  <span class="mono">${escapeHtml(batch.batchNumber)}</span> &middot;
                  ${batch.quantity} ${escapeHtml(med ? med.unit : "")} &middot;
                  ${escapeHtml(batch.shelf)} &middot;
                  ${escapeHtml(formatRelativeDays(info.days))}
                </div>
              </div>
              <div>${tag}</div>
            </div>
          `;
        })
        .join("");
    }

    // Recent audit entries
    const logsEl = document.getElementById("overviewRecentLogs");
    const recent = state.auditLogs.slice(0, 5);
    logsEl.innerHTML = recent
      .map((log) => {
        const changeText =
          log.beforeQty !== null && log.afterQty !== null
            ? ` (${log.beforeQty} &rarr; ${log.afterQty} ${escapeHtml(log.unit)})`
            : "";
        return `
          <div class="activity-item">
            <span class="activity-dot ${escapeHtml(log.type)}" aria-hidden="true"></span>
            <div>
              <div class="activity-title">
                <strong>${escapeHtml(log.type)}:</strong>
                ${log.medicineName !== "—" ? `${escapeHtml(log.medicineName)} <span class="mono">${escapeHtml(log.batchNumber)}</span>${changeText}` : escapeHtml(log.reason)}
              </div>
              <div class="activity-meta">
                ${escapeHtml(formatTimestamp(log.timestamp))} &middot; ${escapeHtml(log.user)} &middot; <span class="mono">${escapeHtml(log.auditId)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    // FEFO sample selector
    const multiBatchMeds = state.medicines.filter(
      (med) => state.batches.filter((b) => b.medicineId === med.id).length >= 2
    );
    const fefoSelect = document.getElementById("fefoSampleSelect");
    const prevVal = fefoSelect.value;
    const pool = multiBatchMeds.length > 0 ? multiBatchMeds : state.medicines.slice(0, 3);
    fefoSelect.innerHTML = pool
      .map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`)
      .join("");
    if (prevVal && pool.some((m) => m.id === prevVal)) {
      fefoSelect.value = prevVal;
    }
    renderFefoShowcase();
  }

  function renderFefoShowcase() {
    const medId = document.getElementById("fefoSampleSelect").value;
    const med = getMedicine(medId);
    const container = document.getElementById("fefoTimeline");
    if (!med) {
      container.innerHTML = "";
      return;
    }
    const batches = state.batches
      .filter((b) => b.medicineId === medId && b.status !== "disposed")
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    let rank = 1;
    container.innerHTML = batches
      .map((b) => {
        const info = classifyBatch(b);
        if (!info.active || info.expiryState === "expired" || b.quantity === 0) {
          const reason = !info.active
            ? "Quarantined — off shelf"
            : info.expiryState === "expired"
            ? "Blocked — expired"
            : "Out of stock";
          return `
            <div class="fefo-card is-blocked">
              <div class="fefo-rank">${reason}</div>
              <strong>${escapeHtml(b.batchNumber)}</strong>
              <div class="fefo-detail">
                Exp: ${escapeHtml(formatDate(b.expiryDate))}<br/>
                Qty: ${b.quantity} ${escapeHtml(med.unit)} &middot; ${escapeHtml(b.shelf)}
              </div>
            </div>
          `;
        }
        const isFirst = rank === 1;
        const label = isFirst ? "Pick #1 — Issue First" : `Pick #${rank} — Hold for next`;
        rank++;
        return `
          <div class="fefo-card${isFirst ? " is-next" : ""}">
            <div class="fefo-rank">${label}</div>
            <strong>${escapeHtml(b.batchNumber)}</strong>
            <div class="fefo-detail">
              Exp: ${escapeHtml(formatDate(b.expiryDate))} (${escapeHtml(formatRelativeDays(info.days))})<br/>
              Qty: ${b.quantity} ${escapeHtml(med.unit)} &middot; ${escapeHtml(b.shelf)}
            </div>
          </div>
        `;
      })
      .join("");
  }

  // ---------- Inventory View ----------
  function renderCategoryOptions() {
    const sel = document.getElementById("invCategoryFilter");
    const current = sel.value;
    const cats = [...new Set(state.medicines.map((m) => m.category))].sort();
    sel.innerHTML = `<option value="all">All categories</option>` + cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (cats.includes(current)) sel.value = current;
  }

  function renderInventory() {
    renderCategoryOptions();
    const query = document.getElementById("invSearch").value.trim().toLowerCase();
    const cat = document.getElementById("invCategoryFilter").value;
    const statusFilter = document.getElementById("invStatusFilter").value;
    const sortBy = document.getElementById("invSort").value;

    let rows = state.batches.map((b) => ({
      batch: b,
      med: getMedicine(b.medicineId),
      info: classifyBatch(b)
    }));

    if (query) {
      rows = rows.filter(({ batch, med }) => {
        const hay = `${med ? med.name : ""} ${med ? med.category : ""} ${batch.batchNumber} ${batch.shelf}`.toLowerCase();
        return hay.includes(query);
      });
    }

    if (cat !== "all") {
      rows = rows.filter(({ med }) => med && med.category === cat);
    }

    if (statusFilter === "all") {
      rows = rows.filter(({ info }) => info.active);
    } else if (statusFilter === "quarantined") {
      rows = rows.filter(({ info }) => !info.active);
    } else if (statusFilter === "low") {
      rows = rows.filter(({ info }) => info.active && info.isLow);
    } else {
      rows = rows.filter(({ info }) => info.active && info.expiryState === statusFilter);
    }

    rows.sort((a, b) => {
      if (sortBy === "name") {
        const nA = a.med ? a.med.name : "";
        const nB = b.med ? b.med.name : "";
        return nA.localeCompare(nB) || a.batch.expiryDate.localeCompare(b.batch.expiryDate);
      }
      if (sortBy === "qty-asc") return a.batch.quantity - b.batch.quantity;
      if (sortBy === "qty-desc") return b.batch.quantity - a.batch.quantity;
      return a.batch.expiryDate.localeCompare(b.batch.expiryDate);
    });

    document.getElementById("inventoryResultMeta").textContent = `Showing ${rows.length} ${rows.length === 1 ? "batch" : "batches"}`;

    const tbody = document.getElementById("inventoryTableBody");
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--ink-muted);">No batches match your current filters.</td></tr>`;
      return;
    }

    const canAdjust = hasPermission("adjustStock");
    const canIssue = hasPermission("issueStock");
    const canQuar = hasPermission("quarantineDispose");

    tbody.innerHTML = rows
      .map(({ batch, med, info }) => {
        const tags = [];
        if (batch.status === "disposed") {
          tags.push(`<span class="status-tag status-neutral">Disposed</span>`);
        } else if (batch.status === "quarantined") {
          tags.push(`<span class="status-tag status-neutral">Quarantined</span>`);
        } else {
          if (info.expiryState === "expired") tags.push(`<span class="status-tag status-expired">Expired</span>`);
          else if (info.expiryState === "near") tags.push(`<span class="status-tag status-near">Near expiry</span>`);
          else tags.push(`<span class="status-tag status-healthy">Valid</span>`);
          if (info.isLow) tags.push(`<span class="status-tag status-low">Low stock</span>`);
        }

        const relClass = info.expiryState === "expired" ? "bad" : info.expiryState === "near" ? "soon" : "";
        const rowClass = !info.active ? "row-quarantined" : info.expiryState === "expired" ? "row-expired" : "";

        let actions = "";
        if (batch.status === "active") {
          if (info.expiryState === "expired") {
            actions = `
              <button class="btn btn-danger-outline btn-sm" data-quarantine="${batch.id}" ${!canQuar ? "disabled" : ""}>Quarantine</button>
            `;
          } else {
            actions = `
              <button class="btn btn-secondary btn-sm" data-issue-med="${batch.medicineId}" ${!canIssue || batch.quantity === 0 ? "disabled" : ""}>Issue</button>
              <button class="btn btn-ghost btn-sm" data-adjust="${batch.id}" ${!canAdjust ? "disabled" : ""}>Adjust</button>
            `;
          }
        } else if (batch.status === "quarantined") {
          actions = `
            <button class="btn btn-danger-outline btn-sm" data-dispose="${batch.id}" ${!canQuar ? "disabled" : ""}>Mark Disposed</button>
          `;
        } else {
          actions = `<span class="muted" style="font-size:0.78rem;">Closed</span>`;
        }

        return `
          <tr class="${rowClass}">
            <td class="med-cell">
              <strong>${escapeHtml(med ? med.name : "Unknown")}</strong>
              <small>${escapeHtml(med ? med.category : "")} &middot; ${escapeHtml(med ? med.unit : "")}</small>
            </td>
            <td class="mono">${escapeHtml(batch.batchNumber)}</td>
            <td class="mono">${escapeHtml(batch.shelf)}</td>
            <td>
              ${escapeHtml(formatDate(batch.expiryDate))}
              <span class="expiry-sub ${relClass}">${escapeHtml(formatRelativeDays(info.days))}</span>
            </td>
            <td class="num mono"><strong>${batch.quantity}</strong></td>
            <td class="num mono muted">${batch.reorderLevel}</td>
            <td><div class="tag-row">${tags.join("")}</div></td>
            <td class="actions-col"><div class="row-actions">${actions}</div></td>
          </tr>
        `;
      })
      .join("");
  }

  // ---------- Alerts View ----------
  function renderAlerts() {
    const m = computeMetrics();
    document.getElementById("alertTabExpiredCount").textContent = m.expired;
    document.getElementById("alertTabNearCount").textContent = m.near;
    document.getElementById("alertTabLowCount").textContent = m.low;
    document.getElementById("alertTabQuarCount").textContent = m.quarantined;

    document.getElementById("nearExpiryDaysInput").value = String(state.nearExpiryDays);

    document.querySelectorAll("[data-alerttab]").forEach((btn) => {
      if (btn.classList.contains("subtab")) {
        btn.classList.toggle("active", btn.dataset.alerttab === currentAlertTab);
      }
    });

    const mapped = state.batches.map((b) => ({
      batch: b,
      med: getMedicine(b.medicineId),
      info: classifyBatch(b)
    }));

    let items = [];
    if (currentAlertTab === "expired") {
      items = mapped.filter((x) => x.info.active && x.info.expiryState === "expired");
    } else if (currentAlertTab === "near") {
      items = mapped.filter((x) => x.info.active && x.info.expiryState === "near");
    } else if (currentAlertTab === "low") {
      items = mapped.filter((x) => x.info.active && x.info.isLow);
    } else {
      items = mapped.filter((x) => !x.info.active);
    }
    items.sort((a, b) => a.info.days - b.info.days);

    const container = document.getElementById("alertsContent");
    if (items.length === 0) {
      const titles = {
        expired: "No expired batches on active shelves",
        near: `No batches expiring within ${state.nearExpiryDays} days`,
        low: "All active batches are above reorder level",
        quarantined: "Quarantine area is empty"
      };
      container.innerHTML = `<div class="empty-state"><strong>${titles[currentAlertTab]}</strong>Everything in this category looks under control.</div>`;
      return;
    }

    const canQuar = hasPermission("quarantineDispose");
    const canIssue = hasPermission("issueStock");
    const canAdjust = hasPermission("adjustStock");

    container.innerHTML = items
      .map(({ batch, med, info }) => {
        const cardClass = currentAlertTab;
        let badge = "";
        let foot = "";

        if (currentAlertTab === "expired") {
          badge = `<span class="status-tag status-expired">Blocked</span>`;
          foot = `
            <button class="btn btn-danger-outline btn-sm" data-quarantine="${batch.id}" ${!canQuar ? "disabled" : ""}>Move to Quarantine</button>
            <button class="btn btn-ghost btn-sm" data-dispose="${batch.id}" ${!canQuar ? "disabled" : ""}>Mark Disposed</button>
          `;
        } else if (currentAlertTab === "near") {
          badge = `<span class="status-tag status-near">${info.days} days left</span>`;
          foot = `
            <button class="btn btn-primary btn-sm" data-issue-med="${batch.medicineId}" ${!canIssue || batch.quantity === 0 ? "disabled" : ""}>Prioritize Issue (FEFO)</button>
            <button class="btn btn-secondary btn-sm" data-quarantine="${batch.id}" ${!canQuar ? "disabled" : ""}>Quarantine</button>
          `;
        } else if (currentAlertTab === "low") {
          badge = `<span class="status-tag status-low">${batch.quantity} / ${batch.reorderLevel}</span>`;
          foot = `
            <button class="btn btn-primary btn-sm" data-adjust="${batch.id}" ${!canAdjust ? "disabled" : ""}>Receive / Restock</button>
          `;
        } else {
          badge = `<span class="status-tag status-neutral">${batch.status === "disposed" ? "Disposed" : "Quarantined"}</span>`;
          foot =
            batch.status === "quarantined"
              ? `<button class="btn btn-danger-outline btn-sm" data-dispose="${batch.id}" ${!canQuar ? "disabled" : ""}>Confirm Disposal</button>`
              : `<span class="muted" style="font-size:0.8rem;">Removed from active stock and logged.</span>`;
        }

        return `
          <article class="alert-card ${cardClass}">
            <div class="alert-card-top">
              <div>
                <h3>${escapeHtml(med ? med.name : "Unknown")}</h3>
                <span class="mono muted" style="font-size:0.78rem;">Batch ${escapeHtml(batch.batchNumber)}</span>
              </div>
              ${badge}
            </div>
            <div class="alert-card-meta">
              <div><span>Expiry date</span>${escapeHtml(formatDate(batch.expiryDate))}</div>
              <div><span>Quantity</span>${batch.quantity} ${escapeHtml(med ? med.unit : "")}</div>
              <div><span>Shelf location</span>${escapeHtml(batch.shelf)}</div>
              <div><span>Status</span>${escapeHtml(formatRelativeDays(info.days))}</div>
            </div>
            <div class="alert-card-foot">${foot}</div>
          </article>
        `;
      })
      .join("");
  }

  // ---------- Audit View ----------
  function renderAudit() {
    document.querySelectorAll("[data-audittab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.audittab === currentAuditTab);
    });
    document.getElementById("audit-pane-history").hidden = currentAuditTab !== "history";
    document.getElementById("audit-pane-reconcile").hidden = currentAuditTab !== "reconcile";

    if (currentAuditTab === "history") {
      renderAuditHistory();
    } else {
      renderReconcileTable();
    }
  }

  function renderAuditHistory() {
    const query = document.getElementById("auditSearch").value.trim().toLowerCase();
    const typeFilter = document.getElementById("auditTypeFilter").value;

    let logs = state.auditLogs;
    if (typeFilter !== "all") {
      logs = logs.filter((l) => l.type === typeFilter);
    }
    if (query) {
      logs = logs.filter((l) => {
        const hay = `${l.auditId} ${l.user} ${l.type} ${l.medicineName} ${l.batchNumber} ${l.reason}`.toLowerCase();
        return hay.includes(query);
      });
    }

    const tbody = document.getElementById("auditTableBody");
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:2rem; color:var(--ink-muted);">No audit records match your search.</td></tr>`;
      return;
    }

    tbody.innerHTML = logs
      .map((l) => {
        let change = "—";
        if (l.beforeQty !== null && l.afterQty !== null) {
          const delta = l.afterQty - l.beforeQty;
          const sign = delta > 0 ? `+${delta}` : String(delta);
          change = `<span class="mono">${l.beforeQty} &rarr; ${l.afterQty}</span> <span class="muted" style="font-size:0.78rem;">(${sign})</span>`;
        }
        const badgeClass =
          l.type === "Quarantine" || l.type === "Disposal"
            ? "status-expired"
            : l.type === "Adjustment"
            ? "status-near"
            : l.type === "Receipt"
            ? "status-healthy"
            : l.type === "Issue"
            ? "status-low"
            : "status-neutral";

        return `
          <tr>
            <td class="mono">${escapeHtml(l.auditId)}</td>
            <td style="white-space:nowrap; font-size:0.82rem;">${escapeHtml(formatTimestamp(l.timestamp))}</td>
            <td>
              <strong>${escapeHtml(l.user)}</strong>
              <span class="expiry-sub">${escapeHtml(l.role)}</span>
            </td>
            <td><span class="status-tag ${badgeClass}">${escapeHtml(l.type)}</span></td>
            <td>
              <span class="mono">${escapeHtml(l.batchNumber)}</span>
              ${l.medicineName !== "—" ? `<span class="expiry-sub">${escapeHtml(l.medicineName)}</span>` : ""}
            </td>
            <td style="white-space:nowrap;">${change}</td>
            <td style="max-width:300px;">${escapeHtml(l.reason)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderReconcileTable() {
    const activeBatches = state.batches
      .filter((b) => b.status === "active")
      .sort((a, b) => a.shelf.localeCompare(b.shelf) || a.expiryDate.localeCompare(b.expiryDate));

    const tbody = document.getElementById("reconcileTableBody");
    tbody.innerHTML = activeBatches
      .map((b) => {
        const med = getMedicine(b.medicineId);
        const draft = reconcileDraft[b.id] || { count: "", note: "" };
        const hasVal = draft.count !== "";
        const diff = hasVal ? Number(draft.count) - b.quantity : null;
        const diffHtml =
          diff === null
            ? `<span class="diff-zero">—</span>`
            : diff === 0
            ? `<span class="diff-zero">0</span>`
            : diff > 0
            ? `<span class="diff-pos">+${diff}</span>`
            : `<span class="diff-neg">${diff}</span>`;

        return `
          <tr>
            <td class="med-cell">
              <strong>${escapeHtml(med ? med.name : "Unknown")}</strong>
              <small>${escapeHtml(med ? med.unit : "")}</small>
            </td>
            <td class="mono">${escapeHtml(b.batchNumber)}</td>
            <td class="mono">${escapeHtml(b.shelf)}</td>
            <td class="num mono">${b.quantity}</td>
            <td class="num">
              <input
                type="number"
                min="0"
                step="1"
                class="count-input"
                data-reconcile-count="${b.id}"
                value="${escapeHtml(draft.count)}"
                placeholder="${b.quantity}"
                aria-label="Physical count for ${escapeHtml(b.batchNumber)}"
              />
            </td>
            <td class="num" id="diff-${b.id}">${diffHtml}</td>
            <td>
              <input
                type="text"
                class="note-input"
                data-reconcile-note="${b.id}"
                value="${escapeHtml(draft.note)}"
                placeholder="Optional note (e.g. damaged box)"
                aria-label="Observation for ${escapeHtml(b.batchNumber)}"
              />
            </td>
          </tr>
        `;
      })
      .join("");

    updateDiscrepancyCounter();
  }

  function updateDiscrepancyCounter() {
    let count = 0;
    state.batches.forEach((b) => {
      if (b.status !== "active") return;
      const d = reconcileDraft[b.id];
      if (d && d.count !== "" && Number(d.count) !== b.quantity) {
        count++;
      }
    });
    document.getElementById("discrepancyCountLabel").textContent =
      count === 1 ? "1 discrepancy entered" : `${count} discrepancies entered`;
  }

  function commitReconciliation() {
    if (!requirePerm("performAudit", "Run physical stock reconciliation")) return;
    let updated = 0;
    let verified = 0;

    state.batches.forEach((b) => {
      if (b.status !== "active") return;
      const draft = reconcileDraft[b.id];
      if (!draft || draft.count === "") return;
      const physical = Math.max(0, Math.floor(Number(draft.count)));
      if (Number.isNaN(physical)) return;
      const med = getMedicine(b.medicineId);
      const before = b.quantity;
      const note = draft.note.trim();

      if (physical !== before) {
        b.quantity = physical;
        recordAudit({
          type: "Adjustment",
          medicineName: med ? med.name : "Unknown",
          batchNumber: b.batchNumber,
          beforeQty: before,
          afterQty: physical,
          unit: med ? med.unit : "",
          reason: note ? `Physical count audit: ${note}` : "Physical vs. digital count reconciliation"
        });
        updated++;
      } else {
        verified++;
      }
    });

    if (updated === 0 && verified === 0) {
      showToast("Enter at least one physical count before saving.", true);
      return;
    }

    if (verified > 0 && updated === 0) {
      recordAudit({
        type: "Adjustment",
        medicineName: "Multiple batches",
        batchNumber: "—",
        beforeQty: null,
        afterQty: null,
        unit: "",
        reason: `Routine physical verification completed (${verified} ${verified === 1 ? "batch" : "batches"} matched system count)`
      });
    }

    reconcileDraft = {};
    saveState();
    currentAuditTab = "history";
    renderAll();
    showToast(
      updated > 0
        ? `Saved reconciliation: ${updated} ${updated === 1 ? "batch" : "batches"} adjusted and logged.`
        : `Verified ${verified} ${verified === 1 ? "batch" : "batches"} — no discrepancies found.`
    );
  }

  // ---------- Access & Users View ----------
  function renderUsers() {
    const admin = isAdmin();
    const notice = document.getElementById("accessNotice");
    if (!admin) {
      notice.hidden = false;
      notice.innerHTML = `You are currently viewing as <strong>Pharmacy Staff</strong> (read-only). Switch to <strong>A. Deshmukh · Admin</strong> in the header to add users or change role permissions.`;
    } else {
      notice.hidden = true;
    }

    const tbody = document.getElementById("usersTableBody");
    tbody.innerHTML = state.users
      .map((u) => {
        const isCurrent = u.id === state.activeUserId;
        const canToggle = admin && !isCurrent;
        return `
          <tr>
            <td><strong>${escapeHtml(u.name)}</strong>${isCurrent ? ` <span class="muted" style="font-size:0.76rem;">(you)</span>` : ""}</td>
            <td>${escapeHtml(u.role)}</td>
            <td><span class="status-tag ${u.active ? "status-healthy" : "status-neutral"}">${u.active ? "Active" : "Inactive"}</span></td>
            <td class="actions-col">
              <button class="btn btn-ghost btn-sm" data-toggle-user="${u.id}" ${!canToggle ? "disabled" : ""}>
                ${u.active ? "Deactivate" : "Reactivate"}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    const permEl = document.getElementById("permissionsList");
    permEl.innerHTML = state.permissions
      .map(
        (p) => `
        <div class="perm-row">
          <div>
            <strong>${escapeHtml(p.label)}</strong>
            <small>${escapeHtml(p.description)}</small>
          </div>
          <label class="toggle" aria-label="${escapeHtml(p.label)}">
            <input type="checkbox" data-perm="${p.key}" ${p.enabled ? "checked" : ""} ${!admin ? "disabled" : ""} />
            <span class="toggle-slider"></span>
          </label>
        </div>
      `
      )
      .join("");
  }

  // ---------- Modals ----------
  function openModal(id) {
    document.getElementById(id).hidden = false;
  }

  function closeModal(id) {
    document.getElementById(id).hidden = true;
  }

  function openAddBatchModal() {
    if (!requirePerm("addBatch", "Add & receive new batches")) return;
    document.getElementById("batchForm").reset();
    document.getElementById("bfReorder").value = 20;
    const dl = document.getElementById("existingMedicinesList");
    dl.innerHTML = state.medicines.map((m) => `<option value="${escapeHtml(m.name)}"></option>`).join("");
    openModal("batchModal");
    document.getElementById("bfMedicine").focus();
  }

  function openIssueModal(preselectMedId) {
    if (!requirePerm("issueStock", "Issue / dispense stock")) return;
    const sel = document.getElementById("ifMedicine");
    sel.innerHTML = state.medicines
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`)
      .join("");

    if (preselectMedId) sel.value = preselectMedId;
    document.getElementById("ifQty").value = "";
    document.getElementById("ifReason").value = "Counter dispensing";
    document.getElementById("ifOverrideReason").value = "";
    populateIssueBatches();
    openModal("issueModal");
  }

  function populateIssueBatches() {
    const medId = document.getElementById("ifMedicine").value;
    const med = getMedicine(medId);
    const batchSel = document.getElementById("ifBatch");
    const hint = document.getElementById("ifFefoHint");
    const submitBtn = document.getElementById("issueSubmitBtn");

    const batches = state.batches
      .filter((b) => b.medicineId === medId && b.status !== "disposed")
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    let firstValidId = null;
    batchSel.innerHTML = batches
      .map((b) => {
        const info = classifyBatch(b);
        const blocked = !info.active || info.expiryState === "expired" || b.quantity === 0;
        if (!blocked && !firstValidId) firstValidId = b.id;
        let suffix = `${b.quantity} ${med ? med.unit : ""} · Exp ${formatDate(b.expiryDate)}`;
        if (b.status === "quarantined") suffix += " [QUARANTINED]";
        else if (info.expiryState === "expired") suffix += " [EXPIRED — BLOCKED]";
        else if (b.quantity === 0) suffix += " [OUT OF STOCK]";
        else if (b.id === firstValidId) suffix += " (FEFO #1)";
        return `<option value="${b.id}" ${blocked ? "disabled" : ""}>${escapeHtml(b.batchNumber)} — ${escapeHtml(suffix)}</option>`;
      })
      .join("");

    if (firstValidId) {
      batchSel.value = firstValidId;
      const b = batches.find((x) => x.id === firstValidId);
      hint.className = "field-hint";
      hint.textContent = `FEFO picked earliest valid expiry: Batch ${b.batchNumber} (${formatRelativeDays(daysUntil(b.expiryDate))}).`;
      submitBtn.disabled = false;
    } else {
      hint.className = "field-hint warn";
      hint.textContent = "No valid stock available for this medicine. Expired and quarantined batches are blocked from issue.";
      submitBtn.disabled = true;
    }
    checkFefoOverride();
  }

  function checkFefoOverride() {
    const medId = document.getElementById("ifMedicine").value;
    const selectedId = document.getElementById("ifBatch").value;
    const validSorted = state.batches
      .filter((b) => {
        const info = classifyBatch(b);
        return b.medicineId === medId && info.active && info.expiryState !== "expired" && b.quantity > 0;
      })
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    const wrap = document.getElementById("ifOverrideWrap");
    const input = document.getElementById("ifOverrideReason");
    const isOverride = validSorted.length > 0 && selectedId && selectedId !== validSorted[0].id;
    wrap.hidden = !isOverride;
    input.required = isOverride;
  }

  function openAdjustModal(batchId) {
    if (!requirePerm("adjustStock", "Adjust batch quantities")) return;
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch) return;
    const med = getMedicine(batch.medicineId);
    document.getElementById("afBatchId").value = batch.id;
    document.getElementById("afContext").innerHTML = `
      <strong>${escapeHtml(med ? med.name : "Unknown")}</strong> &middot;
      Batch <span class="mono">${escapeHtml(batch.batchNumber)}</span><br/>
      Current quantity: <strong>${batch.quantity} ${escapeHtml(med ? med.unit : "")}</strong> &middot;
      Expiry: ${escapeHtml(formatDate(batch.expiryDate))}
    `;
    document.getElementById("afAction").value = "Receipt";
    document.getElementById("afQty").value = "";
    document.getElementById("afReason").value = "";
    openModal("adjustModal");
    document.getElementById("afQty").focus();
  }

  // ---------- Batch Actions ----------
  function quarantineBatch(batchId) {
    if (!requirePerm("quarantineDispose", "Quarantine & dispose expired stock")) return;
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch) return;
    const med = getMedicine(batch.medicineId);
    const oldShelf = batch.shelf;
    batch.status = "quarantined";
    batch.shelf = "Quarantine Bin";
    recordAudit({
      type: "Quarantine",
      medicineName: med ? med.name : "Unknown",
      batchNumber: batch.batchNumber,
      beforeQty: batch.quantity,
      afterQty: batch.quantity,
      unit: med ? med.unit : "",
      reason: `Segregated from ${oldShelf} to Quarantine Bin — removed from active dispensing`
    });
    saveState();
    renderAll();
    showToast(`Batch ${batch.batchNumber} moved to Quarantine Bin.`);
  }

  function disposeBatch(batchId) {
    if (!requirePerm("quarantineDispose", "Quarantine & dispose expired stock")) return;
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch) return;
    const med = getMedicine(batch.medicineId);
    const before = batch.quantity;
    batch.status = "disposed";
    batch.quantity = 0;
    batch.shelf = "Disposed Register";
    recordAudit({
      type: "Disposal",
      medicineName: med ? med.name : "Unknown",
      batchNumber: batch.batchNumber,
      beforeQty: before,
      afterQty: 0,
      unit: med ? med.unit : "",
      reason: "Marked disposed following expired-medicine segregation guidelines"
    });
    saveState();
    renderAll();
    showToast(`Batch ${batch.batchNumber} marked disposed and recorded in audit log.`);
  }

  // ---------- Render Dispatcher ----------
  function renderAll() {
    renderHeader();
    if (currentView === "overview") renderOverview();
    if (currentView === "inventory") renderInventory();
    if (currentView === "alerts") renderAlerts();
    if (currentView === "audit") renderAudit();
    if (currentView === "users") renderUsers();
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    // Navigation buttons
    document.body.addEventListener("click", (e) => {
      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        e.preventDefault();
        switchView(navBtn.dataset.nav);
        return;
      }

      const gotoBtn = e.target.closest("[data-goto]");
      if (gotoBtn) {
        switchView(gotoBtn.dataset.goto, {
          alertTab: gotoBtn.dataset.alerttab,
          subtab: gotoBtn.dataset.subtab,
          filter: gotoBtn.dataset.filter
        });
        return;
      }

      const closeBtn = e.target.closest("[data-close]");
      if (closeBtn) {
        closeModal(closeBtn.dataset.close);
        return;
      }

      const issueMedBtn = e.target.closest("[data-issue-med]");
      if (issueMedBtn) {
        openIssueModal(issueMedBtn.dataset.issueMed);
        return;
      }

      const adjustBtn = e.target.closest("[data-adjust]");
      if (adjustBtn) {
        openAdjustModal(adjustBtn.dataset.adjust);
        return;
      }

      const quarBtn = e.target.closest("[data-quarantine]");
      if (quarBtn) {
        quarantineBatch(quarBtn.dataset.quarantine);
        return;
      }

      const dispBtn = e.target.closest("[data-dispose]");
      if (dispBtn) {
        disposeBatch(dispBtn.dataset.dispose);
        return;
      }

      const alertTabBtn = e.target.closest(".subtab[data-alerttab]");
      if (alertTabBtn) {
        currentAlertTab = alertTabBtn.dataset.alerttab;
        renderAlerts();
        return;
      }

      const auditTabBtn = e.target.closest(".subtab[data-audittab]");
      if (auditTabBtn) {
        currentAuditTab = auditTabBtn.dataset.audittab;
        renderAudit();
        return;
      }

      const toggleUserBtn = e.target.closest("[data-toggle-user]");
      if (toggleUserBtn && isAdmin()) {
        const u = state.users.find((x) => x.id === toggleUserBtn.dataset.toggleUser);
        if (u && u.id !== state.activeUserId) {
          u.active = !u.active;
          recordAudit({
            type: "Access",
            reason: `${u.active ? "Reactivated" : "Deactivated"} ${u.role} account for ${u.name}`
          });
          saveState();
          renderAll();
          showToast(`${u.name} ${u.active ? "reactivated" : "deactivated"}.`);
        }
      }
    });

    // Mobile nav toggle
    document.getElementById("mobileMenuBtn").addEventListener("click", (e) => {
      const mobileNav = document.getElementById("mobileNav");
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      e.currentTarget.setAttribute("aria-expanded", String(open));
    });

    // Backdrop click & Escape key close modals
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop").forEach((m) => {
          m.hidden = true;
        });
      }
    });

    // Active user switcher
    document.getElementById("activeUserSelect").addEventListener("change", (e) => {
      state.activeUserId = e.target.value;
      saveState();
      renderAll();
      const u = getActiveUser();
      showToast(`Switched to ${u.name} (${u.role}).`);
    });

    // Reset sample data
    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      state = window.PharmacySeed.createSeedState();
      reconcileDraft = {};
      saveState();
      renderAll();
      showToast("Sample pharmacy records restored.");
    });

    // FEFO sample select
    document.getElementById("fefoSampleSelect").addEventListener("change", renderFefoShowcase);

    // Quick / header buttons
    document.getElementById("quickIssueBtn").addEventListener("click", () => openIssueModal());
    document.getElementById("inventoryIssueBtn").addEventListener("click", () => openIssueModal());
    document.getElementById("addBatchBtn").addEventListener("click", openAddBatchModal);
    document.getElementById("addUserBtn").addEventListener("click", () => {
      if (!isAdmin()) return;
      document.getElementById("userForm").reset();
      openModal("userModal");
    });

    // Inventory filters
    ["invSearch", "invCategoryFilter", "invStatusFilter", "invSort"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener(id === "invSearch" ? "input" : "change", renderInventory);
    });

    // Near-expiry threshold setting
    document.getElementById("nearExpiryDaysInput").addEventListener("change", (e) => {
      state.nearExpiryDays = Number(e.target.value);
      saveState();
      renderAll();
      showToast(`Near-expiry window set to ${state.nearExpiryDays} days.`);
    });

    // Audit search / filter
    document.getElementById("auditSearch").addEventListener("input", renderAuditHistory);
    document.getElementById("auditTypeFilter").addEventListener("change", renderAuditHistory);

    // Reconcile draft inputs (live diff calculation)
    document.getElementById("reconcileTableBody").addEventListener("input", (e) => {
      const countId = e.target.dataset.reconcileCount;
      const noteId = e.target.dataset.reconcileNote;
      if (countId) {
        if (!reconcileDraft[countId]) reconcileDraft[countId] = { count: "", note: "" };
        reconcileDraft[countId].count = e.target.value;
        const batch = state.batches.find((b) => b.id === countId);
        const diffCell = document.getElementById(`diff-${countId}`);
        if (batch && diffCell) {
          if (e.target.value === "") {
            diffCell.innerHTML = `<span class="diff-zero">—</span>`;
          } else {
            const diff = Number(e.target.value) - batch.quantity;
            diffCell.innerHTML =
              diff === 0
                ? `<span class="diff-zero">0</span>`
                : diff > 0
                ? `<span class="diff-pos">+${diff}</span>`
                : `<span class="diff-neg">${diff}</span>`;
          }
        }
        updateDiscrepancyCounter();
      } else if (noteId) {
        if (!reconcileDraft[noteId]) reconcileDraft[noteId] = { count: "", note: "" };
        reconcileDraft[noteId].note = e.target.value;
      }
    });

    document.getElementById("commitReconcileBtn").addEventListener("click", commitReconciliation);

    // Permissions toggle
    document.getElementById("permissionsList").addEventListener("change", (e) => {
      const key = e.target.dataset.perm;
      if (!key || !isAdmin()) return;
      const perm = state.permissions.find((p) => p.key === key);
      if (perm) {
        perm.enabled = e.target.checked;
        recordAudit({
          type: "Access",
          reason: `${perm.enabled ? "Enabled" : "Disabled"} Pharmacy Staff permission: ${perm.label}`
        });
        saveState();
        renderHeader();
        showToast(`Permission updated: ${perm.label}.`);
      }
    });

    // CSV Exports & Print
    document.getElementById("exportInventoryCsvBtn").addEventListener("click", () => {
      if (!requirePerm("exportReports", "Export CSV & print reports")) return;
      const rows = [["Medicine", "Category", "Batch Number", "Shelf", "Expiry Date", "Quantity", "Unit", "Reorder Level", "Status"]];
      state.batches.forEach((b) => {
        const med = getMedicine(b.medicineId);
        const info = classifyBatch(b);
        rows.push([
          med ? med.name : "",
          med ? med.category : "",
          b.batchNumber,
          b.shelf,
          b.expiryDate,
          b.quantity,
          med ? med.unit : "",
          b.reorderLevel,
          info.active ? info.expiryState : b.status
        ]);
      });
      downloadCsv("pharmacy-inventory-batches.csv", rows);
      showToast("Inventory CSV downloaded.");
    });

    document.getElementById("exportAuditCsvBtn").addEventListener("click", () => {
      if (!requirePerm("exportReports", "Export CSV & print reports")) return;
      const rows = [["Audit ID", "Transaction ID", "Timestamp", "User", "Role", "Type", "Medicine", "Batch", "Before Qty", "After Qty", "Unit", "Reason"]];
      state.auditLogs.forEach((l) => {
        rows.push([
          l.auditId,
          l.transactionId,
          l.timestamp,
          l.user,
          l.role,
          l.type,
          l.medicineName,
          l.batchNumber,
          l.beforeQty ?? "",
          l.afterQty ?? "",
          l.unit,
          l.reason
        ]);
      });
      downloadCsv("pharmacy-audit-log.csv", rows);
      showToast("Audit log CSV downloaded.");
    });

    document.getElementById("printInventoryBtn").addEventListener("click", () => {
      if (!requirePerm("exportReports", "Export CSV & print reports")) return;
      window.print();
    });
    document.getElementById("printAuditBtn").addEventListener("click", () => {
      if (!requirePerm("exportReports", "Export CSV & print reports")) return;
      window.print();
    });

    // Issue modal selects
    document.getElementById("ifMedicine").addEventListener("change", populateIssueBatches);
    document.getElementById("ifBatch").addEventListener("change", checkFefoOverride);

    // Form: Add / Receive Batch
    document.getElementById("batchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!requirePerm("addBatch", "Add & receive new batches")) return;

      const medName = document.getElementById("bfMedicine").value.trim();
      const category = document.getElementById("bfCategory").value;
      const batchNumber = document.getElementById("bfBatchNo").value.trim().toUpperCase();
      const expiryDate = document.getElementById("bfExpiry").value;
      const qty = Math.max(1, Math.floor(Number(document.getElementById("bfQty").value)));
      const unit = document.getElementById("bfUnit").value;
      const reorderLevel = Math.max(1, Math.floor(Number(document.getElementById("bfReorder").value)));
      const shelf = document.getElementById("bfShelf").value.trim();
      const note = document.getElementById("bfNote").value.trim();

      if (state.batches.some((b) => b.batchNumber.toUpperCase() === batchNumber)) {
        showToast(`Batch ${batchNumber} already exists. Use Adjust to add stock to it.`, true);
        return;
      }

      let med = state.medicines.find((m) => m.name.toLowerCase() === medName.toLowerCase());
      if (!med) {
        med = { id: `MED-${state.nextMedSeq++}`, name: medName, category, unit };
        state.medicines.push(med);
      }

      state.batches.push({
        id: `BAT-${String(state.nextBatchSeq++).padStart(2, "0")}`,
        medicineId: med.id,
        batchNumber,
        expiryDate,
        quantity: qty,
        reorderLevel,
        shelf,
        status: "active"
      });

      recordAudit({
        type: "Receipt",
        medicineName: med.name,
        batchNumber,
        beforeQty: 0,
        afterQty: qty,
        unit: med.unit,
        reason: note || `New batch received and stored at ${shelf}`
      });

      saveState();
      closeModal("batchModal");
      renderAll();
      showToast(`Added batch ${batchNumber} (${qty} ${med.unit}) and logged receipt.`);
    });

    // Form: Issue Stock (FEFO)
    document.getElementById("issueForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!requirePerm("issueStock", "Issue / dispense stock")) return;

      const batchId = document.getElementById("ifBatch").value;
      const batch = state.batches.find((b) => b.id === batchId);
      if (!batch) return;
      const info = classifyBatch(batch);
      if (!info.active || info.expiryState === "expired") {
        showToast("Blocked: expired or quarantined stock cannot be dispensed.", true);
        return;
      }

      const qty = Math.floor(Number(document.getElementById("ifQty").value));
      if (qty <= 0 || qty > batch.quantity) {
        showToast(`Enter a quantity between 1 and ${batch.quantity}.`, true);
        return;
      }

      const med = getMedicine(batch.medicineId);
      const reason = document.getElementById("ifReason").value.trim();
      const override = document.getElementById("ifOverrideReason").value.trim();
      const before = batch.quantity;
      batch.quantity = before - qty;

      recordAudit({
        type: "Issue",
        medicineName: med ? med.name : "Unknown",
        batchNumber: batch.batchNumber,
        beforeQty: before,
        afterQty: batch.quantity,
        unit: med ? med.unit : "",
        reason: override ? `${reason} (FEFO override: ${override})` : `${reason} (FEFO)`
      });

      saveState();
      closeModal("issueModal");
      renderAll();
      showToast(`Issued ${qty} ${med ? med.unit : ""} from batch ${batch.batchNumber}.`);
    });

    // Form: Adjust / Receive existing batch
    document.getElementById("adjustForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!requirePerm("adjustStock", "Adjust batch quantities")) return;

      const batchId = document.getElementById("afBatchId").value;
      const batch = state.batches.find((b) => b.id === batchId);
      if (!batch) return;
      const med = getMedicine(batch.medicineId);
      const action = document.getElementById("afAction").value;
      const qty = Math.max(0, Math.floor(Number(document.getElementById("afQty").value)));
      const reason = document.getElementById("afReason").value.trim();

      const before = batch.quantity;
      batch.quantity = action === "Receipt" ? before + qty : qty;

      recordAudit({
        type: action,
        medicineName: med ? med.name : "Unknown",
        batchNumber: batch.batchNumber,
        beforeQty: before,
        afterQty: batch.quantity,
        unit: med ? med.unit : "",
        reason
      });

      saveState();
      closeModal("adjustModal");
      renderAll();
      showToast(`Batch ${batch.batchNumber} updated (${before} → ${batch.quantity}).`);
    });

    // Form: Add User
    document.getElementById("userForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const name = document.getElementById("ufName").value.trim();
      const role = document.getElementById("ufRole").value;
      state.users.push({
        id: `USR-${String(state.nextUserSeq++).padStart(2, "0")}`,
        name,
        role,
        active: true
      });
      recordAudit({
        type: "Access",
        reason: `Created ${role} account for ${name}`
      });
      saveState();
      closeModal("userModal");
      renderAll();
      showToast(`Created account for ${name}.`);
    });
  }

  // ---------- Init ----------
  function init() {
    if (window.CaseStudyDiagrams) {
      window.CaseStudyDiagrams.mount();
    }
    bindEvents();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
