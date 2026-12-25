"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { FiCheck, FiCopy, FiDownload, FiExternalLink, FiSmartphone } from "react-icons/fi";

type DynamicUpiQrProps = {
  upiId?: string | null;
  payeeName?: string | null;
  amount?: string | number | null;
  note?: string;
  staticQrUrl?: string | null;
  compact?: boolean;
};

export function isValidUpiId(raw: string | null | undefined): boolean {
  const v = (raw || "").trim();
  return v.includes("@") && !v.toLowerCase().includes("coming");
}

export function buildUpiUri({
  upiId,
  payeeName,
  amount,
  note = "Madrasa Donation",
}: {
  upiId: string;
  payeeName?: string | null;
  amount?: string | number | null;
  note?: string;
}): string {
  const cleanUpi = upiId.trim();
  const cleanPayee = (payeeName || "").trim() || "Madrasa Majmaul Bahrain Bijol";
  const num = Number(String(amount ?? "").replace(/[^0-9.]/g, ""));
  const hasAmount = Number.isFinite(num) && num > 0;
  return `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(
    cleanPayee
  )}&tn=${encodeURIComponent(note)}${hasAmount ? `&am=${encodeURIComponent(String(num))}` : ""}&cu=INR`;
}

export default function DynamicUpiQr({
  upiId,
  payeeName,
  amount,
  note = "Madrasa Donation",
  staticQrUrl,
  compact = false,
}: DynamicUpiQrProps) {
  const cleanUpi = (upiId || "").trim();
  const hasValidUpi = isValidUpiId(cleanUpi);
  const cleanPayee = (payeeName || "").trim() || "Madrasa Majmaul Bahrain Bijol";
  const parsedAmount = Number(String(amount ?? "").replace(/[^0-9.]/g, ""));
  const hasAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const [mode, setMode] = useState<"dynamic" | "uploaded">(hasValidUpi ? "dynamic" : "uploaded");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const effectiveMode =
    hasValidUpi && staticQrUrl
      ? mode
      : hasValidUpi
      ? "dynamic"
      : staticQrUrl
      ? "uploaded"
      : "none";

  const upiUri = useMemo(() => {
    if (!hasValidUpi) return "";
    return buildUpiUri({
      upiId: cleanUpi,
      payeeName: cleanPayee,
      amount: hasAmount ? parsedAmount : null,
      note,
    });
  }, [hasValidUpi, cleanUpi, cleanPayee, hasAmount, parsedAmount, note]);

  useEffect(() => {
    let active = true;
    if (!upiUri) return;
    QRCode.toDataURL(upiUri, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#041D15",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  const activeQrDataUrl = upiUri ? qrDataUrl : "";

  async function copyUpi() {
    if (!hasValidUpi) return;
    try {
      await navigator.clipboard.writeText(cleanUpi);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  }

  function downloadBrandedQr() {
    if (effectiveMode === "uploaded" && staticQrUrl) {
      const a = document.createElement("a");
      a.href = staticQrUrl;
      a.download = "madrasa-donation-qr.png";
      a.target = "_blank";
      a.click();
      return;
    }
    if (!activeQrDataUrl) return;

    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 780;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 640, 780);

    // Emerald header
    ctx.fillStyle = "#041D15";
    ctx.fillRect(0, 0, 640, 118);
    ctx.fillStyle = "#FCD34D";
    ctx.font = "bold 18px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("OFFICIAL DONATION QR", 320, 42);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 24px Arial, sans-serif";
    ctx.fillText("Madrasa Majmaul Bahrain Bijol", 320, 82);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 100, 148, 440, 440);
      ctx.fillStyle = "#041D15";
      ctx.font = "bold 22px Arial, sans-serif";
      ctx.fillText(`UPI: ${cleanUpi}`, 320, 636);

      ctx.fillStyle = hasAmount ? "#047857" : "#475569";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText(
        hasAmount
          ? `Amount: ₹${parsedAmount.toLocaleString("en-IN")}`
          : "Scan with any UPI App (Any Amount)",
        320,
        682
      );

      ctx.fillStyle = "#64748B";
      ctx.font = "15px Arial, sans-serif";
      ctx.fillText("GPay · PhonePe · Paytm · BHIM · All UPI Apps", 320, 730);

      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = hasAmount
        ? `madrasa-donate-${parsedAmount}-qr.png`
        : "madrasa-donate-upi-qr.png";
      link.click();
    };
    img.src = activeQrDataUrl;
  }

  return (
    <div className="w-full">
      {hasValidUpi && staticQrUrl && (
        <div className="mb-3 flex justify-center">
          <div className="inline-flex rounded-xl border border-emerald-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setMode("dynamic")}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition ${
                effectiveMode === "dynamic"
                  ? "bg-emerald-800 text-white"
                  : "text-slate-600 hover:text-emerald-900"
              }`}
            >
              Dynamic QR {hasAmount ? `(₹${parsedAmount.toLocaleString("en-IN")})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setMode("uploaded")}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold transition ${
                effectiveMode === "uploaded"
                  ? "bg-emerald-800 text-white"
                  : "text-slate-600 hover:text-emerald-900"
              }`}
            >
              Uploaded QR
            </button>
          </div>
        </div>
      )}

      <div
        className={`mx-auto flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm ${
          compact ? "max-w-[230px] p-3" : "max-w-[260px] p-4"
        }`}
      >
        {effectiveMode === "dynamic" && activeQrDataUrl ? (
          <>
            <img
              src={activeQrDataUrl}
              alt={`Dynamic UPI QR Code for ${cleanUpi}`}
              className="block aspect-square w-full object-contain"
            />
            <div className="mt-2 flex w-full items-center justify-between gap-2 border-t border-emerald-100 pt-2 text-[11px]">
              <span className="truncate font-bold text-slate-600">{cleanUpi}</span>
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 font-black text-emerald-900">
                {hasAmount ? `₹${parsedAmount.toLocaleString("en-IN")}` : "Any ₹"}
              </span>
            </div>
          </>
        ) : effectiveMode === "uploaded" && staticQrUrl ? (
          <img
            src={staticQrUrl}
            alt="Official Donation QR Code"
            className="block aspect-square w-full object-contain"
          />
        ) : (
          <div className="flex aspect-square w-full flex-col items-center justify-center p-4 text-center text-slate-500">
            <FiSmartphone className="text-4xl text-emerald-700" />
            <p className="mt-2 text-sm font-extrabold text-emerald-900">UPI QR Ready Soon</p>
            <p className="mt-1 text-xs">
              Admin Panel se UPI ID add karne par dynamic QR code automatic ban jayega.
            </p>
          </div>
        )}
      </div>

      {!compact && (hasValidUpi || staticQrUrl) && (
        <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
          {upiUri && (
            <a
              href={upiUri}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-700 sm:col-span-2"
            >
              <FiSmartphone />
              Pay via UPI App{hasAmount ? ` (₹${parsedAmount.toLocaleString("en-IN")})` : ""}
              <FiExternalLink />
            </a>
          )}

          {(activeQrDataUrl || staticQrUrl) && (
            <button
              type="button"
              onClick={downloadBrandedQr}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-extrabold text-emerald-900 transition hover:bg-emerald-50"
            >
              <FiDownload /> Download QR
            </button>
          )}

          {hasValidUpi && (
            <button
              type="button"
              onClick={copyUpi}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800 transition hover:bg-slate-50"
            >
              {copiedUpi ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
              {copiedUpi ? "UPI Copied" : "Copy UPI ID"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
