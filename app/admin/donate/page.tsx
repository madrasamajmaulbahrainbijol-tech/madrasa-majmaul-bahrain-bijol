"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiDownload,
  FiImage,
  FiLock,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
  FiSave,
  FiSearch,
  FiShield,
  FiTrash2,
  FiUpload,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { supabase } from "../../lib/supabase/client";
import ImageSizeHint from "@/components/admin/ImageSizeHint";
import DynamicUpiQr, { isValidUpiId } from "@/app/components/DynamicUpiQr";

type DonationSettings = {
  id: string;
  quran_reference: string;
  quran_text: string;
  hadith_reference: string;
  hadith_text: string;
  upi_id: string;
  account_holder: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  qr_code_url: string | null;
};

type DonationStatus = "pending" | "approved" | "rejected";

type DonationRecord = {
  id: string;
  receipt_number: string | null;
  donor_name: string;
  donor_mobile: string | null;
  cause: string;
  amount: number;
  payment_mode: string;
  transaction_ref: string | null;
  donation_date: string;
  note: string | null;
  status: DonationStatus;
  reviewed_by_name: string | null;
  reviewed_by_email: string | null;
  reviewed_at: string | null;
  created_at: string;
};

const OVERALL_CAUSE = "Madrasa Majmaul Bahrain Bijol";
const PAYMENT_MODES = ["UPI / QR", "Bank Transfer", "Cash", "Cheque"] as const;

const emptySettingsForm = {
  quran_reference: "",
  quran_text: "",
  hadith_reference: "",
  hadith_text: "",
  upi_id: "",
  account_holder: "",
  bank_name: "",
  account_number: "",
  ifsc_code: "",
};

const emptyManualDonation = {
  donor_name: "",
  donor_mobile: "",
  amount: "",
  payment_mode: "Cash",
  donation_date: new Date().toISOString().slice(0, 10),
  transaction_ref: "",
  note: "",
  status: "approved" as DonationStatus,
};

const money = (n: number) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const safeHtml = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

function formatDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminDonatePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ledger" | "settings">("ledger");
  const [role, setRole] = useState<string>("admin");
  const isSuperAdmin = role === "super_admin";

  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [ledgerReady, setLedgerReady] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DonationStatus>("all");
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [manualForm, setManualForm] = useState(emptyManualDonation);
  const [addingManual, setAddingManual] = useState(false);

  const [settings, setSettings] = useState<DonationSettings | null>(null);
  const [form, setForm] = useState(emptySettingsForm);
  const [qrUrl, setQrUrl] = useState("");
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [previewAmount, setPreviewAmount] = useState("1000");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/admin");
      return;
    }

    const [{ data: adminRow }, settingsRes, donationsRes] = await Promise.all([
      supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", user.id)
        .eq("active", true)
        .maybeSingle(),
      supabase.from("donation_settings").select("*").limit(1).maybeSingle(),
      supabase
        .from("donations")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    setRole(adminRow?.role || "admin");

    if (settingsRes.error) {
      setError(settingsRes.error.message);
    } else if (settingsRes.data) {
      const d = settingsRes.data as DonationSettings;
      setSettings(d);
      setForm({
        quran_reference: d.quran_reference || "",
        quran_text: d.quran_text || "",
        hadith_reference: d.hadith_reference || "",
        hadith_text: d.hadith_text || "",
        upi_id: d.upi_id || "",
        account_holder: d.account_holder || "",
        bank_name: d.bank_name || "",
        account_number: d.account_number || "",
        ifsc_code: d.ifsc_code || "",
      });
      setQrUrl(d.qr_code_url || "");
    }

    if (donationsRes.error) {
      setLedgerReady(false);
    } else {
      setLedgerReady(true);
      setDonations((donationsRes.data || []) as DonationRecord[]);
    }

    setLoading(false);
  }, [router]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const stats = useMemo(() => {
    let approvedTotal = 0;
    let approvedCount = 0;
    let pendingTotal = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    for (const row of donations) {
      const amt = Number(row.amount || 0);
      if (row.status === "approved") {
        approvedTotal += amt;
        approvedCount += 1;
      } else if (row.status === "pending") {
        pendingTotal += amt;
        pendingCount += 1;
      } else if (row.status === "rejected") {
        rejectedCount += 1;
      }
    }

    return {
      approvedTotal,
      approvedCount,
      pendingTotal,
      pendingCount,
      rejectedCount,
    };
  }, [donations]);

  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        row.donor_name,
        row.donor_mobile,
        row.receipt_number,
        row.payment_mode,
        row.transaction_ref,
        row.note,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [donations, searchQuery, statusFilter]);

  async function updateDonationStatus(row: DonationRecord, nextStatus: DonationStatus) {
    if (!isSuperAdmin) {
      setError("Sirf Super Admin hi donation approve ya reject kar sakta hai.");
      return;
    }
    setBusyRowId(row.id);
    setMessage("");
    setError("");
    try {
      const { error: updateErr } = await supabase
        .from("donations")
        .update({ status: nextStatus })
        .eq("id", row.id);
      if (updateErr) throw updateErr;
      setMessage(
        `${row.donor_name} (${money(row.amount)}) ${
          nextStatus === "approved" ? "approved & Total Collection me add ho gaya." : "rejected mark ho gaya."
        }`
      );
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not update donation status.");
    } finally {
      setBusyRowId(null);
    }
  }

  async function deleteDonation(row: DonationRecord) {
    if (!isSuperAdmin) {
      setError("Sirf Super Admin hi donation record delete kar sakta hai.");
      return;
    }
    if (
      !window.confirm(
        `Delete donation of ${money(row.amount)} by ${row.donor_name}? Delete karne par agar approved tha to Total Collection se bhi automatic kam ho jayega.`
      )
    ) {
      return;
    }
    setBusyRowId(row.id);
    setMessage("");
    setError("");
    try {
      const { error: delErr } = await supabase.from("donations").delete().eq("id", row.id);
      if (delErr) throw delErr;
      setMessage(`Donation entry (${row.donor_name} · ${money(row.amount)}) deleted.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not delete donation.");
    } finally {
      setBusyRowId(null);
    }
  }

  async function saveManualDonation(e: FormEvent) {
    e.preventDefault();
    if (!isSuperAdmin) {
      setError("Sirf Super Admin direct donation entry add kar sakta hai.");
      return;
    }
    const amt = Number(manualForm.amount);
    if (!manualForm.donor_name.trim() || !Number.isFinite(amt) || amt <= 0) {
      setError("Valid donor name aur ₹ amount darj karein.");
      return;
    }
    setAddingManual(true);
    setError("");
    setMessage("");
    try {
      const receipt = `MMBB-DON-${new Date().getFullYear()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      const { error: insErr } = await supabase.from("donations").insert({
        receipt_number: receipt,
        donor_name: manualForm.donor_name.trim(),
        donor_mobile: manualForm.donor_mobile.trim() || null,
        cause: OVERALL_CAUSE,
        amount: amt,
        payment_mode: manualForm.payment_mode,
        donation_date: manualForm.donation_date,
        transaction_ref: manualForm.transaction_ref.trim() || null,
        note: manualForm.note.trim() || null,
        status: manualForm.status,
      });
      if (insErr) throw insErr;
      setManualForm(emptyManualDonation);
      setShowAddModal(false);
      setMessage(`Donation (${money(amt)}) saved.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save donation entry.");
    } finally {
      setAddingManual(false);
    }
  }

  function printDonationReceipt(row: DonationRecord) {
    const html = `<!doctype html><html><head><title>${safeHtml(
      row.receipt_number || "Donation_Receipt"
    )}</title><style>
      @page { size: A5 landscape; margin: 10mm; }
      body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 14px; background: #fff; }
      .box { border: 3px solid #041D15; padding: 18px; border-radius: 12px; }
      .head { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #041D15; padding-bottom: 12px; }
      .head img { width: 54px; height: 54px; object-fit: contain; }
      .head h1 { margin: 0; font-size: 20px; color: #041D15; }
      .head p { margin: 3px 0 0; font-size: 11px; color: #475569; font-weight: bold; }
      .badge { float: right; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: bold; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; font-size: 13px; }
      .cell { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
      .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; }
      .val { margin-top: 3px; font-weight: bold; }
      .amt { font-size: 20px; color: #065f46; }
      .foot { margin-top: 16px; display: flex; justify-content: space-between; font-size: 11px; color: #475569; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
    </style></head><body>
      <div class="box">
        <span class="badge">${safeHtml(row.status.toUpperCase())}</span>
        <div class="head">
          <img src="/mmbb-logo.svg" alt="Logo" />
          <div>
            <h1>Madrasa Majmaul Bahrain Bijol</h1>
            <p>Official Donation Receipt · Bijol, Katihar, Bihar – 854317</p>
          </div>
        </div>
        <div class="grid">
          <div class="cell"><div class="lbl">Receipt Number</div><div class="val">${safeHtml(row.receipt_number || row.id.slice(0, 8))}</div></div>
          <div class="cell"><div class="lbl">Donation Date</div><div class="val">${safeHtml(formatDate(row.donation_date))}</div></div>
          <div class="cell"><div class="lbl">Donor Name</div><div class="val">${safeHtml(row.donor_name)}</div></div>
          <div class="cell"><div class="lbl">Amount Received</div><div class="val amt">${safeHtml(money(row.amount))}</div></div>
          <div class="cell"><div class="lbl">Donation For</div><div class="val">Madrasa Majmaul Bahrain Bijol</div></div>
          <div class="cell"><div class="lbl">Payment Mode &amp; Ref</div><div class="val">${safeHtml(row.payment_mode)}${row.transaction_ref ? ` · ${safeHtml(row.transaction_ref)}` : ""}</div></div>
        </div>
        <div class="foot">
          <span>JazakAllahu Khairan for supporting Islamic &amp; modern education.</span>
          <span>Verified By: ${safeHtml(row.reviewed_by_name || "Super Admin")}</span>
        </div>
      </div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300)</script>
    </body></html>`;
    const w = window.open("", "_blank", "width=860,height=620");
    if (!w) return;
    w.document.write(html);
    w.document.close();
  }

  function exportCsv() {
    const header = ["Receipt No", "Date", "Donor Name", "Mobile", "Cause", "Amount", "Mode", "Reference", "Status", "Reviewed By"];
    const rows = filteredDonations.map((r) => [
      r.receipt_number || "",
      r.donation_date,
      r.donor_name,
      r.donor_mobile || "",
      r.cause,
      String(r.amount),
      r.payment_mode,
      r.transaction_ref || "",
      r.status,
      r.reviewed_by_name || "",
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madrasa-donations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const payload = { ...form, qr_code_url: qrUrl || null, updated_at: new Date().toISOString() };
      const result = settings
        ? await supabase.from("donation_settings").update(payload).eq("id", settings.id).select().single()
        : await supabase.from("donation_settings").insert(payload).select().single();
      if (result.error) throw result.error;
      setSettings(result.data as DonationSettings);
      setMessage("Donation page settings updated successfully.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to save donation settings.");
    } finally {
      setSaving(false);
    }
  };

  const uploadQr = async () => {
    if (!qrFile) return;
    setUploading(true);
    setMessage("");
    setError("");
    try {
      if (!qrFile.type.startsWith("image/")) throw new Error("Please select an image file.");
      const ext = qrFile.name.split(".").pop()?.toLowerCase() || "png";
      const path = `qr-code-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("donation-assets")
        .upload(path, qrFile, { upsert: false, contentType: qrFile.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("donation-assets").getPublicUrl(path);
      const old = qrUrl;
      setQrUrl(data.publicUrl);
      setQrFile(null);
      if (old && old.includes("/storage/v1/object/public/donation-assets/")) {
        const oldPath = old.split("/donation-assets/")[1];
        if (oldPath) await supabase.storage.from("donation-assets").remove([oldPath]);
      }
      setMessage("QR code uploaded. Click Save Changes to publish it.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "QR upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const removeQr = async () => {
    if (!qrUrl) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (qrUrl.includes("/storage/v1/object/public/donation-assets/")) {
        const path = qrUrl.split("/donation-assets/")[1];
        if (path) await supabase.storage.from("donation-assets").remove([path]);
      }
      if (settings) {
        const { error: e } = await supabase
          .from("donation_settings")
          .update({ qr_code_url: null, updated_at: new Date().toISOString() })
          .eq("id", settings.id);
        if (e) throw e;
      }
      setQrUrl("");
      setMessage("QR code removed.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to remove QR code.");
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof typeof form, placeholder = "") => (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-700">{label}</span>
      <input
        value={form[key]}
        onChange={(e) => setForm((x) => ({ ...x, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
      />
    </label>
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <FiRefreshCw className="animate-spin text-3xl text-green-700" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7f5] pb-16 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => router.push("/admin/dashboard")}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
          >
            <FiArrowLeft /> Dashboard
          </button>
          <div className="text-center">
            <p className="text-[10px] font-black uppercase tracking-[.25em] text-green-700">
              Madrasa Majmaul Bahrain Bijol
            </p>
            <h1 className="text-lg font-black sm:text-xl">Donations &amp; Collection</h1>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50"
            title="Refresh"
          >
            <FiRefreshCw />
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {/* TOP HERO & ROLE STATUS */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#041D15] via-emerald-900 to-emerald-800 p-6 text-white shadow-xl sm:flex-row sm:items-center sm:p-7">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-amber-300">
              Donation Management
            </p>
            <h2 className="mt-1 text-2xl font-black sm:text-3xl">
              Collection Ledger &amp; Public Settings
            </h2>
            <p className="mt-1.5 text-xs text-emerald-100/85 sm:text-sm">
              Every submitted donation form appears here. Only <b>Super Admin</b> can approve, reject, or delete entries.
            </p>
          </div>
          <div className="shrink-0">
            {isSuperAdmin ? (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-black text-emerald-200">
                <FiShield /> Super Admin Control Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/15 px-4 py-2.5 text-xs font-black text-amber-200">
                <FiLock /> Read-Only Ledger (Super Admin Required)
              </span>
            )}
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`rounded-2xl px-5 py-2.5 text-sm font-black transition ${
              activeTab === "ledger"
                ? "bg-[#041D15] text-amber-300 shadow"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            Donation Ledger ({donations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`rounded-2xl px-5 py-2.5 text-sm font-black transition ${
              activeTab === "settings"
                ? "bg-[#041D15] text-amber-300 shadow"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            UPI, Bank &amp; QR Settings
          </button>
        </div>

        {message && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-green-200 bg-green-50 px-5 py-3.5 text-sm font-bold text-green-800">
            <FiCheck /> {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {/* TAB 1: DONATION LEDGER */}
        {activeTab === "ledger" && (
          <div className="mt-6 space-y-6">
            {!ledgerReady && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm font-bold text-amber-900">
                Donations ledger table abhi Supabase me run nahi hui hai (`supabase/migrations/20261223_add_donations_ledger.sql` run karein).
              </div>
            )}

            {/* SUMMARY METRICS */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Total Approved Collection
                </p>
                <p className="mt-2 text-3xl font-black text-emerald-950">
                  {money(stats.approvedTotal)}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {stats.approvedCount} approved receipts (updates live on approve/delete)
                </p>
              </div>

              <div className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                  Pending Approval
                </p>
                <p className="mt-2 text-3xl font-black text-amber-700">
                  {money(stats.pendingTotal)}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {stats.pendingCount} submissions awaiting verification
                </p>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Rejected Entries
                </p>
                <p className="mt-2 text-3xl font-black text-slate-800">{stats.rejectedCount}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  Excluded from Total Collection
                </p>
              </div>
            </div>

            {/* FILTER BAR + ACTIONS */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search donor name, receipt, mobile, UTR..."
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as "all" | DonationStatus)}
                  aria-label="Filter by status"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending ({stats.pendingCount})</option>
                  <option value="approved">Approved ({stats.approvedCount})</option>
                  <option value="rejected">Rejected ({stats.rejectedCount})</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={!filteredDonations.length}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                >
                  <FiDownload /> Export CSV
                </button>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-700"
                  >
                    <FiPlus /> Add Direct / Cash Entry
                  </button>
                )}
              </div>
            </div>

            {/* DONATION ENTRIES LIST */}
            {filteredDonations.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No donation entries match your current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDonations.map((row) => {
                  const isBusy = busyRowId === row.id;
                  const waAckText = encodeURIComponent(
                    `Assalamu Alaikum ${row.donor_name}, JazakAllahu Khairan! Madrasa Majmaul Bahrain Bijol has verified your contribution of ${money(
                      row.amount
                    )} (${row.receipt_number || ""}). May Allah accept it.`
                  );
                  return (
                    <article
                      key={row.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                                row.status === "approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : row.status === "rejected"
                                    ? "bg-rose-100 text-rose-700"
                                    : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {row.status}
                            </span>
                            {row.receipt_number && (
                              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                                {row.receipt_number}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                              <FiCalendar /> {formatDate(row.donation_date)}
                            </span>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                            <h3 className="text-base font-black text-slate-900 sm:text-lg">
                              {row.donor_name}
                            </h3>
                            <span className="text-xl font-black text-emerald-800">
                              {money(row.amount)}
                            </span>
                            <span className="text-xs font-bold text-slate-500">
                              via {row.payment_mode}
                            </span>
                          </div>

                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            {row.donor_mobile && <span>Mobile: <b>{row.donor_mobile}</b></span>}
                            {row.transaction_ref && <span>UTR / Ref: <b>{row.transaction_ref}</b></span>}
                            {row.note && row.note !== row.transaction_ref && <span>Note: {row.note}</span>}
                            {row.reviewed_by_name && (
                              <span className="text-slate-500">
                                Reviewed by {row.reviewed_by_name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {row.status === "approved" && (
                            <button
                              type="button"
                              onClick={() => printDonationReceipt(row)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                            >
                              <FiPrinter /> Receipt
                            </button>
                          )}

                          {row.status === "approved" && row.donor_mobile && (
                            <a
                              href={`https://wa.me/91${row.donor_mobile.replace(/\D/g, "").slice(-10)}?text=${waAckText}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700"
                            >
                              <FaWhatsapp /> Thank Donor
                            </a>
                          )}

                          {isSuperAdmin ? (
                            <>
                              {row.status !== "approved" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => updateDonationStatus(row, "approved")}
                                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                                >
                                  <FiCheckCircle /> Approve
                                </button>
                              )}
                              {row.status !== "rejected" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => updateDonationStatus(row, "rejected")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-black text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <FiXCircle /> Reject
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => deleteDonation(row)}
                                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                <FiTrash2 /> Delete
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-bold text-slate-500">
                              <FiLock /> Super Admin Only
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PUBLIC DONATE PAGE SETTINGS */}
        {activeTab === "settings" && (
          <form onSubmit={saveSettings} className="mt-6 space-y-7">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6">
                <p className="text-xs font-black uppercase tracking-[.2em] text-green-700">
                  Islamic Inspiration
                </p>
                <h3 className="mt-1 text-2xl font-black">Quran &amp; Hadith</h3>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                {field("Quran Reference", "quran_reference", "e.g. Quran 2:261")}
                {field("Hadith Reference", "hadith_reference", "e.g. Sahih Muslim")}
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-700">Quran Text</span>
                  <textarea
                    value={form.quran_text}
                    onChange={(e) => setForm((x) => ({ ...x, quran_text: e.target.value }))}
                    rows={5}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-700">Hadith Text</span>
                  <textarea
                    value={form.hadith_text}
                    onChange={(e) => setForm((x) => ({ ...x, hadith_text: e.target.value }))}
                    rows={5}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-green-600 focus:ring-4 focus:ring-green-100"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-[.2em] text-green-700">
                    Digital Donation
                  </p>
                  <h3 className="mt-1 text-2xl font-black">UPI &amp; Bank Account</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Jo UPI ID aur Bank details yahan save hongi, woh `/donate` page par directly visible hongi aur UPI ID se dynamic QR automatic banega.
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black ${
                    isValidUpiId(form.upi_id)
                      ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                  }`}
                >
                  {isValidUpiId(form.upi_id)
                    ? "Dynamic UPI QR Active"
                    : "Enter valid UPI ID (e.g. name@bank)"}
                </span>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                {field("UPI ID", "upi_id", "example@upi")}
                {field("Account Holder", "account_holder", "Madrasa Majmaul Bahrain Bijol")}
                {field("Bank Name", "bank_name")}
                {field("Account Number", "account_number")}
                {field("IFSC Code", "ifsc_code")}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-[.2em] text-green-700">
                    QR Payment
                  </p>
                  <h3 className="mt-1 text-2xl font-black">Live Dynamic UPI QR &amp; Backup Image</h3>
                </div>
                <FiImage className="text-3xl text-green-700" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                {/* LIVE DYNAMIC QR PREVIEW */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
                        Live Dynamic UPI QR Preview
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Test karein: donor jo ₹ amount dalega uska live QR code turant update hoga.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {["500", "1000", "2500"].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPreviewAmount(amt)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                          previewAmount === amt
                            ? "bg-emerald-800 text-white"
                            : "border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPreviewAmount("")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                        !previewAmount
                          ? "bg-emerald-800 text-white"
                          : "border border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      Any ₹
                    </button>
                    <input
                      value={previewAmount}
                      onChange={(e) =>
                        setPreviewAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 7))
                      }
                      placeholder="Custom ₹"
                      className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold outline-none focus:border-emerald-700"
                    />
                  </div>

                  <div className="mt-4">
                    <DynamicUpiQr
                      upiId={form.upi_id}
                      payeeName={form.account_holder}
                      amount={previewAmount}
                      compact
                    />
                  </div>
                </div>

                {/* STATIC UPLOADED QR BACKUP */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Optional Uploaded QR Image (Backup)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Agar aap static QR photo bhi rakhna chahte hain toh yahan upload karein.
                  </p>
                  <div className="mt-3 flex min-h-[210px] items-center justify-center rounded-2xl border-2 border-dashed border-green-200 bg-white p-4">
                    {qrUrl ? (
                      <img
                        src={qrUrl}
                        alt="Donation QR Code"
                        className="h-44 w-44 rounded-xl bg-white object-contain shadow-xs"
                      />
                    ) : (
                      <div className="text-center text-slate-400">
                        <FiImage className="mx-auto text-3xl" />
                        <p className="mt-2 text-xs font-bold">No backup QR uploaded</p>
                      </div>
                    )}
                  </div>
                  <ImageSizeHint specKey="donate" className="mt-3 mb-2" />
                  <label className="block rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-xs font-black text-slate-700">
                      Choose new QR image
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        setQrFile(e.target.files?.[0] || null)
                      }
                      className="mt-2 block w-full text-xs"
                    />
                  </label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={uploadQr}
                      disabled={!qrFile || uploading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2.5 text-xs font-black text-white disabled:opacity-50"
                    >
                      <FiUpload /> {uploading ? "Uploading..." : "Upload / Replace QR"}
                    </button>
                    {qrUrl && (
                      <button
                        type="button"
                        onClick={removeQr}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-xs font-black text-red-700 hover:bg-red-50"
                      >
                        <FiTrash2 /> Delete QR
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => router.push("/donate")}
                className="rounded-xl border border-slate-200 bg-white px-6 py-3 font-black text-slate-700"
              >
                View Public Donate Page
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-7 py-3 font-black text-white shadow-lg hover:bg-green-800 disabled:opacity-60"
              >
                <FiSave /> {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* SUPER ADMIN MANUAL DONATION MODAL */}
      {showAddModal && isSuperAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                  Super Admin Direct Entry
                </p>
                <h3 className="text-xl font-black text-slate-900">Record Cash / Offline Donation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full bg-slate-100 p-2"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={saveManualDonation} className="mt-4 space-y-3">
              <input
                required
                value={manualForm.donor_name}
                onChange={(e) => setManualForm({ ...manualForm, donor_name: e.target.value })}
                placeholder="Donor Full Name *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={manualForm.amount}
                  onChange={(e) => setManualForm({ ...manualForm, amount: e.target.value })}
                  placeholder="Amount (₹) *"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
                />
                <input
                  value={manualForm.donor_mobile}
                  onChange={(e) =>
                    setManualForm({
                      ...manualForm,
                      donor_mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                  placeholder="Mobile (Optional)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={manualForm.payment_mode}
                  onChange={(e) => setManualForm({ ...manualForm, payment_mode: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={manualForm.donation_date}
                  onChange={(e) => setManualForm({ ...manualForm, donation_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
                />
              </div>
              <select
                value={manualForm.status}
                onChange={(e) =>
                  setManualForm({ ...manualForm, status: e.target.value as DonationStatus })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
              >
                <option value="approved">Approved (Add to Total Collection)</option>
                <option value="pending">Pending Review</option>
              </select>
              <input
                value={manualForm.transaction_ref}
                onChange={(e) => setManualForm({ ...manualForm, transaction_ref: e.target.value })}
                placeholder="Receipt / UTR Reference (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-700"
              />
              <button
                type="submit"
                disabled={addingManual}
                className="w-full rounded-xl bg-emerald-800 py-3 text-sm font-black text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                {addingManual ? "Saving..." : "Save Donation Entry"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
