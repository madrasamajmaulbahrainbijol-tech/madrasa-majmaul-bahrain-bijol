"use client";

import { FormEvent, useState } from "react";
import { FiCalendar, FiCheck, FiCheckCircle, FiCopy, FiExternalLink, FiHeart, FiShield, FiSmartphone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { publicSupabase } from "@/app/lib/supabase/public";
import {
  buildWhatsAppShareUrl,
  formatDonationWhatsAppText,
  MADRASA_OFFICE_WHATSAPP,
} from "@/lib/share-helpers";

type DonationDetails = {
  upi_id: string | null;
  account_holder: string | null;
  bank_name: string | null;
  account_number: string | null;
  ifsc_code: string | null;
  qr_code_url: string | null;
};

const OVERALL_CAUSE = "Madrasa Majmaul Bahrain Bijol";
const PAYMENT_MODES = ["UPI / QR", "Bank Transfer", "Cash", "Cheque"] as const;
const PRESET_AMOUNTS = ["500", "1000", "2500", "5000"] as const;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function DonateInteractive({ settings }: { settings: DonationDetails }) {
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
  const hasRealUpi = upiId.includes("@") && !upiId.toLowerCase().includes("coming");
  const numericAmount = amount.replace(/[^0-9.]/g, "");

  const upiPayHref = hasRealUpi
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        settings.account_holder || OVERALL_CAUSE
      )}&tn=${encodeURIComponent("Madrasa Donation")}${numericAmount ? `&am=${encodeURIComponent(numericAmount)}` : ""}&cu=INR`
    : null;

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
      // Clipboard API may be blocked in insecure contexts; silently ignore.
    }
  }

  async function submitDonationRecord(e: FormEvent) {
    e.preventDefault();
    setSubmitError("");
    const cleanName = donorName.trim();
    const parsedAmount = Number(numericAmount);

    if (!cleanName) {
      setSubmitError("Please enter the donor's name.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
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
    <article
      id="donate"
      className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-xl sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">
            <FiShield /> Official Account
          </span>
          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Contribution Details
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200">
          <FiHeart className="text-emerald-600" /> Verified Madrasa Account
        </span>
      </div>

      {/* 1. QUICK AMOUNT */}
      <div className="mt-6">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          1. Contribution Amount (₹)
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {PRESET_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setAmount(amt)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                amount === amt
                  ? "bg-emerald-700 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
              }`}
            >
              ₹{Number(amt).toLocaleString("en-IN")}
            </button>
          ))}
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 7))}
            inputMode="numeric"
            placeholder="Custom ₹"
            aria-label="Donation amount"
            className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* 2. UPI & BANK DETAILS WITH 1-TAP COPY */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:col-span-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">UPI ID</p>
            <p className="mt-1 break-all text-base font-black text-emerald-950 sm:text-lg">
              {upiId || "Not configured yet"}
            </p>
          </div>
          {upiId && !upiId.toLowerCase().includes("coming") && (
            <button
              type="button"
              onClick={() => copyValue("upi", upiId)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-emerald-800 shadow-sm ring-1 ring-emerald-200 hover:bg-emerald-100"
            >
              {copiedField === "upi" ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
              {copiedField === "upi" ? "Copied" : "Copy"}
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Account Holder</p>
          <p className="mt-1 text-sm font-extrabold text-slate-900">
            {settings.account_holder || "Madrasa Majmaul Bahrain Bijol"}
          </p>
        </div>

        {settings.bank_name && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Bank Name</p>
            <p className="mt-1 text-sm font-extrabold text-slate-900">{settings.bank_name}</p>
          </div>
        )}

        {settings.account_number && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Account Number</p>
              <p className="mt-1 break-all text-sm font-extrabold text-slate-900">{settings.account_number}</p>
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
        )}

        {settings.ifsc_code && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">IFSC Code</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900">{settings.ifsc_code}</p>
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
        )}
      </div>

      {/* 3. QR CODE + DIRECT UPI APP PAY */}
      <div className="mt-6 rounded-2xl border border-emerald-100 bg-gradient-to-b from-emerald-50/70 to-white p-5">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-800">Scan to Donate</p>
          <p className="mt-1 text-xs text-slate-600">
            Scan with GPay, PhonePe, Paytm or any UPI app to support Madrasa Majmaul Bahrain Bijol.
          </p>
        </div>

        <div className="mx-auto mt-4 flex aspect-square w-full max-w-[260px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-100 bg-white p-4 shadow-md">
          {settings.qr_code_url ? (
            <img
              src={settings.qr_code_url}
              alt="Donation QR Code"
              className="block h-full w-full object-contain object-center"
            />
          ) : (
            <div className="text-center text-slate-500">
              <FiSmartphone className="mx-auto text-4xl text-emerald-700" />
              <h3 className="mt-2 text-sm font-bold text-emerald-800">QR Code</h3>
              <p className="mt-1 text-xs">QR code will be updated by the madrasa administration.</p>
            </div>
          )}
        </div>

        {upiPayHref && (
          <div className="mt-4 text-center">
            <a
              href={upiPayHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-xs font-extrabold text-white shadow-md hover:bg-emerald-700 sm:text-sm"
            >
              <FiSmartphone /> Open UPI App{numericAmount ? ` (Pay ₹${Number(numericAmount).toLocaleString("en-IN")})` : ""}
              <FiExternalLink />
            </a>
          </div>
        )}
      </div>

      {/* 4. LOG DONATION FORM FOR SUPER ADMIN VERIFICATION + WHATSAPP CONFIRMATION */}
      <form
        onSubmit={submitDonationRecord}
        className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
      >
        <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
          2. Submit Donation Details
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Payment karne ke baad apna naam, mobile aur date bhar kar submit karein — Super Admin approve karne par total collection me add ho jayega.
        </p>

        {submitError && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
            {submitError}
          </div>
        )}

        {submittedReceipt && (
          <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 sm:text-sm">
            <p className="flex items-center gap-1.5 font-black text-emerald-800">
              <FiCheckCircle className="text-base" /> JazakAllahu Khairan! Contribution Submitted
            </p>
            <p className="mt-1 text-xs text-emerald-900">
              Reference ID: <b>{submittedReceipt.receiptNumber}</b> · ₹{Number(submittedReceipt.amount).toLocaleString("en-IN")} · Status: <b>Pending Super Admin Approval</b>
            </p>
          </div>
        )}

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            placeholder="Donor Full Name *"
            required
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
          />
          <input
            value={donorMobile}
            onChange={(e) => setDonorMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            placeholder="Mobile Number (Optional)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
          />
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            aria-label="Payment Mode"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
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
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
            />
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="UTR / Transaction ID or Note (Optional)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:col-span-2 sm:text-sm"
          />
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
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
    </article>
  );
}
