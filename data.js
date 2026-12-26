/* ============================================================
   Seed Data for Pharmacy Stock Ledger
   Dates are generated relative to today so expired, near-expiry,
   and healthy batches stay realistic whenever the demo is opened.
   ============================================================ */

(function () {
  function isoOffsetDays(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function isoTimestampHoursAgo(hoursAgo) {
    const d = new Date(Date.now() - hoursAgo * 3600 * 1000);
    return d.toISOString();
  }

  const DEFAULT_PERMISSIONS = [
    {
      key: "addBatch",
      label: "Add & receive new batches",
      description: "Register incoming medicine stock and supplier receipts.",
      enabled: true
    },
    {
      key: "issueStock",
      label: "Issue / dispense stock",
      description: "Deduct stock quantities following FEFO batch order.",
      enabled: true
    },
    {
      key: "adjustStock",
      label: "Adjust batch quantities",
      description: "Edit existing stock counts with a mandatory audit reason.",
      enabled: true
    },
    {
      key: "performAudit",
      label: "Run physical stock reconciliation",
      description: "Save shelf count audits and commit discrepancy updates.",
      enabled: true
    },
    {
      key: "quarantineDispose",
      label: "Quarantine & dispose expired stock",
      description: "Move expired batches off active shelves and mark disposal.",
      enabled: true
    },
    {
      key: "exportReports",
      label: "Export CSV & print reports",
      description: "Download inventory registers and audit logs for review.",
      enabled: true
    }
  ];

  function createSeedState() {
    const medicines = [
      { id: "MED-101", name: "Paracetamol 500mg", category: "Analgesic", unit: "strips" },
      { id: "MED-102", name: "Amoxicillin 500mg", category: "Antibiotic", unit: "strips" },
      { id: "MED-103", name: "Pantoprazole 40mg", category: "Gastrointestinal", unit: "strips" },
      { id: "MED-104", name: "Metformin 500mg", category: "Antidiabetic", unit: "strips" },
      { id: "MED-105", name: "Cetirizine 10mg", category: "Allergy", unit: "strips" },
      { id: "MED-106", name: "Azithromycin 250mg", category: "Antibiotic", unit: "strips" },
      { id: "MED-107", name: "ORS Powder (WHO Formula)", category: "Hydration", unit: "sachets" },
      { id: "MED-108", name: "Cough Syrup (DX) 100ml", category: "Respiratory", unit: "bottles" },
      { id: "MED-109", name: "Atorvastatin 10mg", category: "Cardiac", unit: "strips" },
      { id: "MED-110", name: "Vitamin D3 60,000 IU", category: "Vitamin / Supplement", unit: "packs" },
      { id: "MED-111", name: "Insulin Glargine 100 IU/ml", category: "Antidiabetic", unit: "vials" }
    ];

    const batches = [
      {
        id: "BAT-01",
        medicineId: "MED-101",
        batchNumber: "PC26-084",
        expiryDate: isoOffsetDays(18),
        quantity: 28,
        reorderLevel: 25,
        shelf: "Rack A1",
        status: "active"
      },
      {
        id: "BAT-02",
        medicineId: "MED-101",
        batchNumber: "PC26-149",
        expiryDate: isoOffsetDays(142),
        quantity: 85,
        reorderLevel: 25,
        shelf: "Rack A1",
        status: "active"
      },
      {
        id: "BAT-03",
        medicineId: "MED-101",
        batchNumber: "PC26-211",
        expiryDate: isoOffsetDays(310),
        quantity: 120,
        reorderLevel: 25,
        shelf: "Rack A2",
        status: "active"
      },
      {
        id: "BAT-04",
        medicineId: "MED-102",
        batchNumber: "AMX-119B",
        expiryDate: isoOffsetDays(-14),
        quantity: 14,
        reorderLevel: 20,
        shelf: "Rack B1",
        status: "active"
      },
      {
        id: "BAT-05",
        medicineId: "MED-102",
        batchNumber: "AMX-204",
        expiryDate: isoOffsetDays(31),
        quantity: 42,
        reorderLevel: 20,
        shelf: "Rack B1",
        status: "active"
      },
      {
        id: "BAT-06",
        medicineId: "MED-102",
        batchNumber: "AMX-289",
        expiryDate: isoOffsetDays(215),
        quantity: 74,
        reorderLevel: 20,
        shelf: "Rack B2",
        status: "active"
      },
      {
        id: "BAT-07",
        medicineId: "MED-103",
        batchNumber: "PAN-077",
        expiryDate: isoOffsetDays(195),
        quantity: 12,
        reorderLevel: 30,
        shelf: "Rack C2",
        status: "active"
      },
      {
        id: "BAT-08",
        medicineId: "MED-104",
        batchNumber: "MET-310",
        expiryDate: isoOffsetDays(240),
        quantity: 64,
        reorderLevel: 25,
        shelf: "Rack D1",
        status: "active"
      },
      {
        id: "BAT-09",
        medicineId: "MED-105",
        batchNumber: "CTZ-092",
        expiryDate: isoOffsetDays(39),
        quantity: 18,
        reorderLevel: 20,
        shelf: "Rack A3",
        status: "active"
      },
      {
        id: "BAT-10",
        medicineId: "MED-106",
        batchNumber: "AZM-415",
        expiryDate: isoOffsetDays(168),
        quantity: 9,
        reorderLevel: 15,
        shelf: "Rack B3",
        status: "active"
      },
      {
        id: "BAT-11",
        medicineId: "MED-107",
        batchNumber: "ORS-062",
        expiryDate: isoOffsetDays(26),
        quantity: 55,
        reorderLevel: 40,
        shelf: "Rack E1",
        status: "active"
      },
      {
        id: "BAT-12",
        medicineId: "MED-108",
        batchNumber: "CSX-021",
        expiryDate: isoOffsetDays(-6),
        quantity: 11,
        reorderLevel: 12,
        shelf: "Rack E3",
        status: "active"
      },
      {
        id: "BAT-13",
        medicineId: "MED-109",
        batchNumber: "ATV-188",
        expiryDate: isoOffsetDays(275),
        quantity: 48,
        reorderLevel: 20,
        shelf: "Rack D2",
        status: "active"
      },
      {
        id: "BAT-14",
        medicineId: "MED-110",
        batchNumber: "VD3-114",
        expiryDate: isoOffsetDays(19),
        quantity: 16,
        reorderLevel: 15,
        shelf: "Rack F1",
        status: "active"
      },
      {
        id: "BAT-15",
        medicineId: "MED-111",
        batchNumber: "INS-098",
        expiryDate: isoOffsetDays(112),
        quantity: 7,
        reorderLevel: 10,
        shelf: "Cold Unit 1",
        status: "active"
      },
      {
        id: "BAT-16",
        medicineId: "MED-108",
        batchNumber: "CSX-009",
        expiryDate: isoOffsetDays(-42),
        quantity: 6,
        reorderLevel: 12,
        shelf: "Quarantine Bin",
        status: "quarantined"
      }
    ];

    const users = [
      { id: "USR-01", name: "S. Patil", role: "Pharmacy Staff", active: true },
      { id: "USR-02", name: "M. Nair", role: "Pharmacy Staff", active: true },
      { id: "USR-03", name: "A. Deshmukh", role: "Admin", active: true }
    ];

    const auditLogs = [
      {
        auditId: "AUD-1046",
        transactionId: "TXN-2046",
        timestamp: isoTimestampHoursAgo(1.5),
        user: "S. Patil",
        role: "Pharmacy Staff",
        type: "Issue",
        medicineName: "Paracetamol 500mg",
        batchNumber: "PC26-084",
        beforeQty: 34,
        afterQty: 28,
        unit: "strips",
        reason: "Counter dispensing (FEFO selected earliest valid expiry)"
      },
      {
        auditId: "AUD-1045",
        transactionId: "TXN-2045",
        timestamp: isoTimestampHoursAgo(5),
        user: "M. Nair",
        role: "Pharmacy Staff",
        type: "Quarantine",
        medicineName: "Cough Syrup (DX) 100ml",
        batchNumber: "CSX-009",
        beforeQty: 6,
        afterQty: 6,
        unit: "bottles",
        reason: "Moved expired batch off Rack E3 into Quarantine Bin for safe disposal"
      },
      {
        auditId: "AUD-1044",
        transactionId: "TXN-2044",
        timestamp: isoTimestampHoursAgo(19),
        user: "S. Patil",
        role: "Pharmacy Staff",
        type: "Receipt",
        medicineName: "Paracetamol 500mg",
        batchNumber: "PC26-211",
        beforeQty: 0,
        afterQty: 120,
        unit: "strips",
        reason: "Supplier delivery from Deccan Pharma, Invoice #DP-2026-412"
      },
      {
        auditId: "AUD-1043",
        transactionId: "TXN-2043",
        timestamp: isoTimestampHoursAgo(26),
        user: "M. Nair",
        role: "Pharmacy Staff",
        type: "Adjustment",
        medicineName: "Azithromycin 250mg",
        batchNumber: "AZM-415",
        beforeQty: 10,
        afterQty: 9,
        unit: "strips",
        reason: "Physical shelf audit — 1 strip damaged in outer carton"
      },
      {
        auditId: "AUD-1042",
        transactionId: "TXN-2042",
        timestamp: isoTimestampHoursAgo(48),
        user: "A. Deshmukh",
        role: "Admin",
        type: "Access",
        medicineName: "—",
        batchNumber: "—",
        beforeQty: null,
        afterQty: null,
        unit: "",
        reason: "Created Pharmacy Staff account for M. Nair"
      },
      {
        auditId: "AUD-1041",
        transactionId: "TXN-2041",
        timestamp: isoTimestampHoursAgo(52),
        user: "S. Patil",
        role: "Pharmacy Staff",
        type: "Receipt",
        medicineName: "Amoxicillin 500mg",
        batchNumber: "AMX-289",
        beforeQty: 0,
        afterQty: 74,
        unit: "strips",
        reason: "Opening stock verification, Rack B2"
      }
    ];

    return {
      nearExpiryDays: 45,
      activeUserId: "USR-01",
      nextAuditSeq: 1047,
      nextTxnSeq: 2047,
      nextMedSeq: 112,
      nextBatchSeq: 17,
      nextUserSeq: 4,
      medicines,
      batches,
      users,
      permissions: DEFAULT_PERMISSIONS.map((p) => ({ ...p })),
      auditLogs
    };
  }

  window.PharmacySeed = {
    createSeedState,
    DEFAULT_PERMISSIONS
  };
})();
