export const MADRASA_OFFICE_WHATSAPP = "917050715178";

export type ShareNoticeInput = {
  title: string;
  description?: string | null;
  notice_date?: string | null;
  important?: boolean;
};

export function formatNoticeDateLabel(noticeDate: string | null | undefined): string {
  if (!noticeDate) return "Latest";
  return new Date(`${noticeDate}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Formats a clean, structured circular message ready for parent/community WhatsApp groups. */
export function formatNoticeWhatsAppText(notice: ShareNoticeInput, siteOrigin?: string): string {
  const origin =
    siteOrigin ||
    (typeof window !== "undefined" ? window.location.origin : "https://madrasamajmaulbahrain.in");
  const lines = [
    `*Madrasa Majmaul Bahrain Bijol — Official Notice*`,
    notice.important ? `*IMPORTANT CIRCULAR*` : `*Announcement*`,
    ``,
    `*${notice.title.trim()}*`,
    `Date: ${formatNoticeDateLabel(notice.notice_date)}`,
  ];

  const desc = (notice.description || "").trim();
  if (desc) {
    lines.push(``, desc.length > 420 ? `${desc.slice(0, 417)}...` : desc);
  }

  lines.push(``, `Read online: ${origin}/#notices`);
  return lines.join("\n");
}

export function buildWhatsAppShareUrl(text: string, phoneNumber?: string): string {
  const encoded = encodeURIComponent(text);
  return phoneNumber ? `https://wa.me/${phoneNumber}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function formatDonationWhatsAppText({
  purpose,
  amount,
  donorName,
  note,
}: {
  purpose: string;
  amount: string;
  donorName: string;
  note: string;
}): string {
  const cleanAmount = amount.trim();
  const cleanName = donorName.trim();
  const cleanNote = note.trim();

  const lines = [
    `Assalamu Alaikum Wa Rahmatullahi Wa Barakatuh,`,
    `I have contributed towards *Madrasa Majmaul Bahrain Bijol*.`,
    ``,
    `*Cause:* ${purpose}`,
    cleanAmount ? `*Amount:* ₹${cleanAmount}` : null,
    cleanName ? `*Donor Name:* ${cleanName}` : null,
    cleanNote ? `*Reference / Note:* ${cleanNote}` : null,
    ``,
    `Sharing payment screenshot below for office confirmation.`,
  ].filter(Boolean);

  return lines.join("\n");
}
