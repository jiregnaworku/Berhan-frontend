import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx"; // npm i xlsx

/**
 * Bulk Branch Entry (Service Desk Manager)
 * ----------------------------------------
 * Adds many branches to the branch list at once from a JSON or Excel file.
 * Only two fields are used: branch name and branch code.
 *
 * Props
 *  - existingBranches : [{ code, name }]  branches already in the list (to flag duplicates)
 *  - onImport         : async (rows) => any   rows = [{ code, name }] (valid, new rows only)
 *                       Call your API here. Throw an Error to show a message in the modal.
 *  - onDone           : () => void   called after a successful import (e.g. reload the list)
 *  - className        : optional classes for the trigger button
 */

const NAME_KEYS = ["branchname", "name", "branch"];
const CODE_KEYS = ["branchcode", "code"];

const norm = (k) => String(k).toLowerCase().replace(/[^a-z]/g, "");

const cleanName = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

// Codes are text like "001". If Excel gives us 1 or 12, pad to 3 digits.
const cleanCode = (v) => {
  let s = String(v ?? "").trim();
  if (/^\d+$/.test(s) && s.length < 3) s = s.padStart(3, "0");
  return s;
};

const pick = (obj, keys) => {
  for (const k of Object.keys(obj)) if (keys.includes(norm(k))) return obj[k];
  return undefined;
};

/* ---------- parsers: always return [{ code, name }] (raw, not yet validated) ---------- */

function parseJson(text) {
  let data = JSON.parse(text);
  if (data && !Array.isArray(data) && Array.isArray(data.branches)) data = data.branches;

  // { "001": "Head Office", "002": "Bole" }
  if (data && !Array.isArray(data) && typeof data === "object") {
    return Object.entries(data).map(([code, name]) => ({
      code: cleanCode(code),
      name: cleanName(name),
    }));
  }
  if (!Array.isArray(data)) throw new Error("JSON must be a list of branches.");

  return data.map((item) => ({
    code: cleanCode(pick(item ?? {}, CODE_KEYS)),
    name: cleanName(pick(item ?? {}, NAME_KEYS)),
  }));
}

function parseSheet(buffer) {
  const wb = XLSX.read(buffer, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const grid = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
  if (!grid.length) throw new Error("The file is empty.");

  // find a header row in the first 5 rows
  for (let r = 0; r < Math.min(5, grid.length); r++) {
    const heads = grid[r].map(norm);
    const nameCol = heads.findIndex((h) => NAME_KEYS.includes(h));
    const codeCol = heads.findIndex((h) => CODE_KEYS.includes(h));
    if (nameCol !== -1 && codeCol !== -1) {
      return grid.slice(r + 1).map((row) => ({
        code: cleanCode(row[codeCol]),
        name: cleanName(row[nameCol]),
      }));
    }
  }

  // no header: first two columns, the numeric-looking one is the code
  return grid.map((row) => {
    const [a, b] = row;
    const aIsCode = /^\d+$/.test(String(a).trim());
    return aIsCode
      ? { code: cleanCode(a), name: cleanName(b) }
      : { code: cleanCode(b), name: cleanName(a) };
  });
}

/* ---------- validation ---------- */

function validate(rows, existingBranches) {
  const existing = new Set(existingBranches.map((b) => String(b.code).trim().toLowerCase()));
  const seen = new Map(); // code -> first row number

  return rows
    .filter((r) => r.code || r.name) // skip fully empty lines
    .map((r, i) => {
      const line = i + 1;
      const key = r.code.toLowerCase();
      let status = "ok";
      let note = "Ready";

      if (!r.name) [status, note] = ["error", "Branch name is missing"];
      else if (!r.code) [status, note] = ["error", "Branch code is missing"];
      else if (seen.has(key)) [status, note] = ["error", `Same code as row ${seen.get(key)} in this file`];
      else if (existing.has(key)) [status, note] = ["exists", "Already in the branch list, will be skipped"];

      if (r.code && !seen.has(key)) seen.set(key, line);
      return { ...r, line, status, note };
    });
}

/* ---------- templates ---------- */

const SAMPLE = [
  { code: "001", name: "Head Office" },
  { code: "002", name: "Bole Branch" },
];

function downloadExcelTemplate() {
  const ws = XLSX.utils.json_to_sheet(
    SAMPLE.map((s) => ({ "Branch Code": s.code, "Branch Name": s.name }))
  );
  // keep codes as text so 001 stays 001
  SAMPLE.forEach((_, i) => {
    const cell = ws[`A${i + 2}`];
    if (cell) cell.t = "s";
  });
  ws["!cols"] = [{ wch: 14 }, { wch: 32 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Branches");
  XLSX.writeFile(wb, "branch_template.xlsx");
}

function downloadJsonTemplate() {
  const blob = new Blob([JSON.stringify(SAMPLE, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "branch_template.json";
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- component ---------- */

const BADGE = {
  ok: "bg-green-100 text-green-800",
  exists: "bg-amber-100 text-amber-800",
  error: "bg-red-100 text-red-800",
};
const BADGE_LABEL = { ok: "New", exists: "Exists", error: "Error" };

export default function BulkBranchEntry({
  existingBranches = [],
  onImport,
  onDone,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  const counts = useMemo(
    () => ({
      ok: rows.filter((r) => r.status === "ok").length,
      exists: rows.filter((r) => r.status === "exists").length,
      error: rows.filter((r) => r.status === "error").length,
    }),
    [rows]
  );

  const reset = () => {
    setFileName("");
    setRows([]);
    setError("");
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const close = () => {
    if (saving) return;
    setOpen(false);
    reset();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleFile = async (file) => {
    if (!file) return;
    setError("");
    setResult(null);
    setRows([]);
    setFileName(file.name);

    try {
      const ext = file.name.split(".").pop().toLowerCase();
      let raw;
      if (ext === "json") raw = parseJson(await file.text());
      else if (["xlsx", "xls", "csv"].includes(ext)) raw = parseSheet(await file.arrayBuffer());
      else throw new Error("Use a .json, .xlsx, .xls or .csv file.");

      const checked = validate(raw, existingBranches);
      if (!checked.length) throw new Error("No branches found in the file.");
      setRows(checked);
    } catch (e) {
      setError(e instanceof SyntaxError ? "This JSON file is not valid." : e.message);
    }
  };

  const handleImport = async () => {
    const valid = rows.filter((r) => r.status === "ok").map(({ code, name }) => ({ code, name }));
    if (!valid.length || !onImport) return;
    setSaving(true);
    setError("");
    try {
      // onImport may return { added, failed: [{ code, message }] } for partial success
      const res = await onImport(valid);
      const failed = Array.isArray(res?.failed) ? res.failed : [];
      const added = res?.added ?? valid.length - failed.length;
      setResult({ added, skipped: counts.exists, failed: counts.error + failed.length });
      const failedMap = new Map(failed.map((f) => [f.code, f.message]));
      setRows(
        rows
          .filter((r) => failedMap.has(r.code))
          .map((r) => ({ ...r, status: "error", note: failedMap.get(r.code) }))
      );
      if (!failed.length) {
        setFileName("");
        if (inputRef.current) inputRef.current.value = "";
      }
      onDone?.();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "Import failed. Nothing was saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ||
          "inline-flex items-center gap-2 rounded-lg border border-[#dce4ee] px-4 py-2 text-sm font-semibold text-[#52657d] hover:border-[#1d5b9e] hover:text-[#1d5b9e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d5b9e]"
        }
      >
        Bulk entry
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#102d54]/40 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-branch-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-[#e5ebf2] bg-white shadow-[0_8px_24px_rgba(16,45,84,0.12)]"
          >
            {/* header */}
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 id="bulk-branch-title" className="text-lg font-semibold text-[#102d54]">
                  Bulk branch entry
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Upload a JSON or Excel file with two fields: branch name and branch code.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            {/* body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-slate-600">Need the format?</span>
                <button type="button" onClick={downloadExcelTemplate} className="font-medium text-[#1d5b9e] hover:underline">
                  Excel template
                </button>
                <button type="button" onClick={downloadJsonTemplate} className="font-medium text-[#1d5b9e] hover:underline">
                  JSON template
                </button>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#dce4ee] px-4 py-8 text-center hover:border-[#1d5b9e] hover:bg-[#f4f8fa]"
              >
                <span className="text-sm font-medium text-slate-800">
                  {fileName || "Choose a file or drop it here"}
                </span>
                <span className="mt-1 text-xs text-slate-500">.xlsx, .xls, .csv or .json</span>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".json,.xlsx,.xls,.csv"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>

              <details className="text-sm text-slate-600">
                <summary className="cursor-pointer font-medium text-slate-700">Accepted file layout</summary>
                <div className="mt-2 space-y-2">
                  <p>
                    <b>Excel / CSV:</b> a header row with <code>Branch Code</code> and{" "}
                    <code>Branch Name</code> (any order). Codes like 001 are kept; short numeric codes are padded to 3 digits.
                  </p>
                  <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs">{JSON.stringify(SAMPLE, null, 2)}</pre>
                  <p>
                    <code>name</code>/<code>code</code> or <code>branch_name</code>/<code>branch_code</code> keys both work.
                  </p>
                </div>
              </details>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              {result && (
                <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                  {result.added} branch{result.added === 1 ? "" : "es"} added
                  {result.skipped ? `, ${result.skipped} skipped (already in the list)` : ""}
                  {result.failed ? `, ${result.failed} not imported because of errors` : ""}.
                </div>
              )}

              {rows.length > 0 && (
                <div>
                  <p className="mb-2 text-sm text-slate-700">
                    {rows.length} rows read: <b>{counts.ok}</b> new, <b>{counts.exists}</b> already in the list,{" "}
                    <b>{counts.error}</b> with errors.
                    {counts.error > 0 && " Rows with errors will not be imported."}
                  </p>
                  <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-medium">Row</th>
                          <th className="px-3 py-2 font-medium">Branch code</th>
                          <th className="px-3 py-2 font-medium">Branch name</th>
                          <th className="px-3 py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((r) => (
                          <tr key={r.line} className={r.status === "error" ? "bg-red-50/50" : ""}>
                            <td className="px-3 py-2 text-slate-500">{r.line}</td>
                            <td className="px-3 py-2 font-mono">{r.code || "—"}</td>
                            <td className="px-3 py-2">{r.name || "—"}</td>
                            <td className="px-3 py-2">
                              <span className={`rounded px-2 py-0.5 text-xs font-medium ${BADGE[r.status]}`}>
                                {BADGE_LABEL[r.status]}
                              </span>
                              {r.status !== "ok" && <span className="ml-2 text-xs text-slate-500">{r.note}</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* footer */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {result ? "Close" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={saving || counts.ok === 0}
                className="rounded-lg bg-[#102d54] px-4 py-2 text-sm font-bold text-white hover:bg-[#1d5b9e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d5b9e] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Adding…" : counts.ok ? `Add ${counts.ok} branch${counts.ok === 1 ? "" : "es"}` : "Add branches"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}