"use client";

import { useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import {
  buildWhatsAppShareUrl,
  formatNoticeWhatsAppText,
  ShareNoticeInput,
} from "@/lib/share-helpers";

type NoticeShareActionsProps = {
  notice: ShareNoticeInput;
  compact?: boolean;
};

/** One-click WhatsApp share and clipboard copy controls for Madrasa circulars. */
export default function NoticeShareActions({
  notice,
  compact = false,
}: NoticeShareActionsProps) {
  const [copied, setCopied] = useState(false);

  function getFormattedText() {
    return formatNoticeWhatsAppText(notice);
  }

  async function copyNoticeText() {
    try {
      await navigator.clipboard.writeText(getFormattedText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard permission is unavailable.
    }
  }

  function openWhatsAppShare() {
    const url = buildWhatsAppShareUrl(getFormattedText());
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={openWhatsAppShare}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-green-600 font-bold text-white shadow-sm transition hover:bg-green-700 ${
          compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-xs sm:text-sm"
        }`}
      >
        <FaWhatsapp className="text-sm" />
        Share on WhatsApp
      </button>
      <button
        type="button"
        onClick={copyNoticeText}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-700 transition hover:bg-slate-100 ${
          compact ? "px-3 py-2 text-xs" : "px-4 py-2.5 text-xs sm:text-sm"
        }`}
      >
        {copied ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
        {copied ? "Copied!" : "Copy Notice"}
      </button>
    </div>
  );
}
