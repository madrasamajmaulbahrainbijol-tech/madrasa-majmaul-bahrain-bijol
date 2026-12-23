"use client";

import { useState } from "react";
import { FiCheck, FiCopy, FiExternalLink, FiHeart, FiShield, FiSmartphone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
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

const CAUSES = [
  "Sadaqah-e-Jariyah (General)",
  "Talaba Khana & Hostel",
  "Masjid & Campus Tameer",
  "Deeni Kitabein & Scholarships",
  "Zakat / Lillah",
] as const;

const PRESET_AMOUNTS = ["500", "1000", "2500", "5000"] as const;

export default function DonateInteractive({ settings }: { settings: DonationDetails }) {
  const [purpose, setPurpose] = useState<string>(CAUSES[0]);
  const [amount, setAmount] = useState("1000");
  const [donorName, setDonorName] = useState("");
  const [note, setNote] = useState("");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const upiId = (settings.upi_id || "").trim();
  const hasRealUpi = upiId.includes("@") && !upiId.toLowerCase().includes("coming");
  const numericAmount = amount.replace(/[^0-9.]/g, "");

  const upiPayHref = hasRealUpi
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
        settings.account_holder || "Madrasa Majmaul Bahrain Bijol"
      )}&tn=${encodeURIComponent(purpose)}${numericAmount ? `&am=${encodeURIComponent(numericAmount)}` : ""}&cu=INR`
    : null;

  const whatsappConfirmHref = buildWhatsAppShareUrl(
    formatDonationWhatsAppText({
      purpose,
      amount: numericAmount,
      donorName,
      note,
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

      {/* 1. PURPOSE SELECTOR */}
      <div className="mt-6">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          1. Select Donation Cause
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {CAUSES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPurpose(item)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                purpose === item
                  ? "bg-[#041D15] text-amber-300 shadow-sm"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* 2. QUICK AMOUNT */}
      <div className="mt-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          2. Amount (Optional · ₹)
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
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
            placeholder="Other ₹"
            aria-label="Custom donation amount"
            className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* 3. UPI & BANK DETAILS WITH 1-TAP COPY */}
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

      {/* 4. QR CODE + DIRECT UPI APP PAY */}
      <div className="mt-6 rounded-2xl border border-emerald-100 bg-gradient-to-b from-emerald-50/70 to-white p-5">
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-800">Scan to Donate</p>
          <p className="mt-1 text-xs text-slate-600">
            Scan with GPay, PhonePe, Paytm or any UPI app · Cause: <b>{purpose}</b>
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

      {/* 5. SEND SCREENSHOT / CONFIRMATION ON WHATSAPP */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
          Send Confirmation / Request Receipt
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Payment karne ke baad apna naam bhar kar seedhe Madrasa office ke WhatsApp par screenshot bhejein.
        </p>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            placeholder="Your Name (Optional)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="UTR / Reference or Dua Request (Optional)"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-700 sm:text-sm"
          />
        </div>

        <a
          href={whatsappConfirmHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-green-700 sm:text-sm"
        >
          <FaWhatsapp className="text-base" /> Send Screenshot &amp; Confirmation on WhatsApp
        </a>
      </div>
    </article>
  );
}
