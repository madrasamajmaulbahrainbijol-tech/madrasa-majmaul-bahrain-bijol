"use client";

import { FormEvent, useState } from "react";
import {
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiHeart,
  FiLock,
  FiShield,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { publicSupabase } from "@/app/lib/supabase/public";
import {
  buildWhatsAppShareUrl,
  formatDonationWhatsAppText,
  MADRASA_OFFICE_WHATSAPP,
} from "@/lib/share-helpers";
import DynamicUpiQr, { isValidUpiId } from "@/app/components/DynamicUpiQr";

export type DonationDetails = {
  upi_id: string | null;
  account_holder: string | null;
  bank_name: string | null;
  account_number: string | null;
  ifsc_code: string | null;
  qr_code_url: string | null;
};

const OVERALL_CAUSE = "Madrasa Majmaul Bahrain Bijol";
const PAYMENT_MODES = ["UPI / QR", "Bank Transfer", "Cash", "Cheque"] as const;
const PRESET_AMOUNTS = ["100", "500", "1000", "2500", "5000", "10000"] as const;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function DonateInteractive({
  settings,
  approvedTotal = 0,
  approvedCount = 0,
}: {
  settings: DonationDetails;
  approvedTotal?: number;
  approvedCount?: number;
}) {
  const [amount, setAmount] = useState("1000");
  const [donorName, setDonorName] = useState("");
  const [donorMobile, setDonorMobile] = useState("");
  const [paymentMode, setPaymentMode] = useState<string>(PAYMENT_MODES[0]);
  const [donationDate, setDonationDate] = useState<string>(todayIso);
  const [note, setNote] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    receiptNumber: string;
    donorName: string;
    amount: string;
    date: string;
  } | null>(null);

  const upiId = (settings.upi_id || "").trim();
  const hasRealUpi = isValidUpiId(upiId);
  const numericAmount = amount.replace(/[^0-9]/g, "");
  const parsedAmount = Number(numericAmount);
  const hasAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const whatsappConfirmHref = buildWhatsAppShareUrl(
    formatDonationWhatsAppText({
      amount: submittedReceipt?.amount || numericAmount,
      donorName: submittedReceipt?.donorName || donorName,
      note: submittedReceipt
        ? `Receipt: ${submittedReceipt.receiptNumber}${note.trim() ? ` · ${note.trim()}` : ""}`
        : note,
    }),
    MADRASA_OFFICE_WHATSAPP
  );

  async function copyValue(key: string, value: string | null | undefined) {
    if (!value || !value.trim()) return;
    try {
      await navigator.clipboard.writeText(value.trim());
      setCopiedField(key);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard API may be blocked in insecure contexts.
    }
  }

  async function submitDonationRecord(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");
    const cleanName = donorName.trim();

    if (!cleanName) {
      setSubmitError("Please enter the donor's full name.");
      return;
    }
    if (!hasAmount) {
      setSubmitError("Please enter a valid donation amount greater than ₹0.");
      return;
    }

    setSubmitting(true);
    try {
      const generatedReceipt = `MMBB-DON-${new Date().getFullYear()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;

      const { error } = await publicSupabase.from("donations").insert({
        receipt_number: generatedReceipt,
        donor_name: cleanName,
        donor_mobile: donorMobile.trim() || null,
        cause: OVERALL_CAUSE,
        amount: parsedAmount,
        payment_mode: paymentMode,
        transaction_ref: note.trim() || null,
        donation_date: donationDate || todayIso(),
        note: note.trim() || null,
        status: "pending",
      });

      if (error) throw error;

      setSubmittedReceipt({
        receiptNumber: generatedReceipt,
        donorName: cleanName,
        amount: String(parsedAmount),
        date: donationDate || todayIso(),
      });
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not submit your donation record. You can still confirm via WhatsApp below."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="donate" className="grid items-start gap-5 lg:grid-cols-12">
      {/* 1. AMOUNT + DIRECT UPI & BANK DETAILS (FIRST ON DESKTOP & MOBILE) */}
      <article className="order-1 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-lg sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-emerald-700">
                <FiShield /> Direct Payment Details
              </span>
              <h2 className="mt-1 text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                Official UPI &amp; Bank Account
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 ring-1 ring-emerald-200">
              <FiHeart className="text-emerald-600" /> Verified Madrasa Account
            </span>
          </div>

          {/* 1. AMOUNT SELECTOR (DRIVES DYNAMIC QR LIVE) */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                1. Enter Amount (QR Updates Live)
              </p>
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount("")}
                  className="text-[11px] font-bold text-emerald-700 hover:underline"
                >
                  Open Amount (Any ₹)
                </button>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmount(amt)}
                  className={`rounded-xl px-2.5 py-2 text-xs font-extrabold transition ${
                    amount === amt
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  ₹{Number(amt).toLocaleString("en-IN")}
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-emerald-800">
                  ₹
                </span>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 7))}
                  inputMode="numeric"
                  placeholder="Enter custom ₹ amount (or leave blank for open QR)"
                  aria-label="Donation amount"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-8 pr-4 text-sm font-black text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
              {hasAmount && (
                <span className="shrink-0 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-black text-amber-900 ring-1 ring-amber-200">
                  ₹{parsedAmount.toLocaleString("en-IN")} QR Ready
                </span>
              )}
            </div>
          </div>

          {/* 2. ALL ADMIN-CONFIGURED UPI & BANK ACCOUNT DETAILS */}
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3.5 sm:col-span-2">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  Official UPI ID
                </p>
                <p className="mt-0.5 break-all text-base font-black text-emerald-950 sm:text-lg">
                  {upiId || "Not configured yet"}
                </p>
              </div>
              {hasRealUpi && (
                <button
                  type="button"
                  onClick={() => copyValue("upi", upiId)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-emerald-900 shadow-xs ring-1 ring-emerald-200 hover:bg-emerald-100"
                >
                  {copiedField === "upi" ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
                  {copiedField === "upi" ? "Copied" : "Copy UPI"}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Account Holder
                </p>
                <p className="mt-0.5 break-words text-sm font-extrabold text-slate-900">
                  {settings.account_holder || OVERALL_CAUSE}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyValue("holder", settings.account_holder || OVERALL_CAUSE)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                {copiedField === "holder" ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
              </button>
            </div>

            {settings.bank_name ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Bank Name
                </p>
                <p className="mt-0.5 break-words text-sm font-extrabold text-slate-900">
                  {settings.bank_name}
                </p>
              </div>
            ) : null}

            {settings.account_number ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Account Number
                  </p>
                  <p className="mt-0.5 break-all text-sm font-extrabold text-slate-900">
                    {settings.account_number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue("acc", settings.account_number)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  {copiedField === "acc" ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
                  {copiedField === "acc" ? "Copied" : "Copy"}
                </button>
              </div>
            ) : null}

            {settings.ifsc_code ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    IFSC Code
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                    {settings.ifsc_code}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue("ifsc", settings.ifsc_code)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  {copiedField === "ifsc" ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
                  {copiedField === "ifsc" ? "Copied" : "Copy"}
                </button>
              </div>
            ) : null}
          </div>
        </article>

        {/* 2. SUBMIT DONATION RECORD FOR VERIFICATION (3RD ON MOBILE AFTER QR, 2ND IN LEFT COL ON DESKTOP) */}
        <form
          onSubmit={submitDonationRecord}
          className="order-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg sm:p-6 lg:col-span-7 lg:col-start-1 lg:row-start-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
                2. Confirm Your Donation
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Payment karne ke baad apna naam aur details submit karein taaki Super Admin approve karke official record me add karein.
              </p>
            </div>
          </div>

          {submitError && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
              {submitError}
            </div>
          )}

          {submittedReceipt && (
            <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <p className="flex items-center gap-1.5 font-black text-emerald-800">
                <FiCheckCircle className="text-base" /> JazakAllahu Khairan! Contribution Submitted
              </p>
              <p className="mt-1 text-emerald-900">
                Ref: <b>{submittedReceipt.receiptNumber}</b> · ₹
                {Number(submittedReceipt.amount).toLocaleString("en-IN")} · Status:{" "}
                <b>Pending Super Admin Approval</b>
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <input
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Donor Full Name *"
              required
              className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white sm:text-sm"
            />
            <input
              value={donorMobile}
              onChange={(e) => setDonorMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              placeholder="Mobile Number (Optional)"
              className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white sm:text-sm"
            />
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              aria-label="Payment Mode"
              className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white sm:text-sm"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  Mode: {m}
                </option>
              ))}
            </select>
            <div className="relative">
              <FiCalendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={donationDate}
                onChange={(e) => setDonationDate(e.target.value)}
                aria-label="Donation Date"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white sm:text-sm"
              />
            </div>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="UTR / Transaction ID or Note (Optional)"
              className="rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 focus:bg-white sm:col-span-2 sm:text-sm"
            />
          </div>

          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#041D15] px-5 py-3 text-xs font-extrabold text-amber-300 shadow-sm transition hover:opacity-95 disabled:opacity-60 sm:text-sm"
            >
              <FiCheckCircle />
              {submitting ? "Submitting..." : "Submit Donation Form"}
            </button>

            <a
              href={whatsappConfirmHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-green-700 sm:text-sm"
            >
              <FaWhatsapp className="text-base" /> Send Screenshot on WhatsApp
            </a>
          </div>
        </form>

      {/* RIGHT STICKY COLUMN (2ND ON MOBILE RIGHT BELOW UPI/ACCOUNT): LIVE DYNAMIC UPI QR CODE + VERIFICATION INFO */}
      <aside className="order-2 space-y-4 lg:sticky lg:top-20 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
        <div className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-white shadow-xl">
          <div className="bg-gradient-to-r from-[#041D15] via-[#062B1F] to-[#083526] px-5 py-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
                  Instant Scan &amp; Pay
                </p>
                <h3 className="mt-0.5 text-lg font-black">
                  {hasRealUpi ? "Dynamic UPI QR Code" : "Official Donation QR"}
                </h3>
              </div>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-900/60 px-3 py-1 text-xs font-black text-amber-200">
                {hasAmount ? `₹${parsedAmount.toLocaleString("en-IN")}` : "Any ₹"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-emerald-100/80">
              {hasRealUpi
                ? "Upar amount badalte hi yeh QR code live update hota hai — GPay, PhonePe ya Paytm se scan karein."
                : "Scan with GPay, PhonePe, Paytm or any UPI app."}
            </p>
          </div>

          <div className="bg-gradient-to-b from-emerald-50/60 to-white p-5">
            <DynamicUpiQr
              upiId={settings.upi_id}
              payeeName={settings.account_holder}
              amount={hasAmount ? parsedAmount : null}
              staticQrUrl={settings.qr_code_url}
            />
          </div>
        </div>

        {/* TRANSPARENCY & VERIFICATION SUMMARY */}
        <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-md">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-800">
              <FiLock className="text-emerald-600" /> Verified Ledger
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              {approvedCount} Approved
            </span>
          </div>

          {approvedTotal > 0 && (
            <div className="mt-3 rounded-2xl bg-gradient-to-r from-emerald-950 to-emerald-800 px-4 py-3 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                Total Verified Collection
              </p>
              <p className="mt-0.5 text-2xl font-black text-amber-300">
                ₹{approvedTotal.toLocaleString("en-IN")}
              </p>
            </div>
          )}

          <ol className="mt-3 space-y-2 text-xs text-slate-600">
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                1
              </span>
              <span>Amount chunein aur Dynamic QR scan karein ya Bank / UPI copy karke pay karein.</span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                2
              </span>
              <span>Payment ke baad confirmation form submit karein ya WhatsApp par screenshot bhejein.</span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-800">
                3
              </span>
              <span>Super Admin verification ke baad collection total update aur official receipt issue hoti hai.</span>
            </li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
