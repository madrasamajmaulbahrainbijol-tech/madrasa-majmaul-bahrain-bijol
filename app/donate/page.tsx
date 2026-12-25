import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import DonateInteractive from "../components/DonateInteractive";
import Link from "next/link";
import { publicSupabase } from "../lib/supabase/public";

export const dynamic = "force-dynamic";

export default async function DonatePage() {
  const [{ data }, statsRes] = await Promise.all([
    publicSupabase.from("donation_settings").select("*").limit(1).maybeSingle(),
    publicSupabase.rpc("get_donation_public_stats"),
  ]);

  const s = data || {
    quran_reference: "Quran 2:261",
    quran_text:
      "The example of those who spend their wealth in the way of Allah is like a seed that grows seven ears; in every ear are one hundred grains.",
    hadith_reference: "Sahih Muslim",
    hadith_text:
      "When a person dies, all his deeds end except three: Sadaqah Jariyah, beneficial knowledge, or a righteous child who prays for him.",
    upi_id: "Coming Soon",
    account_holder: "Madrasa Majmaul Bahrain Bijol",
    bank_name: "",
    account_number: "",
    ifsc_code: "",
    qr_code_url: null,
  };

  const statRow = Array.isArray(statsRes.data) ? statsRes.data[0] : statsRes.data;
  const approvedTotal = Number(statRow?.approved_total || 0);
  const approvedCount = Number(statRow?.approved_count || 0);

  return (
    <>
      <Navbar />
      <main className="overflow-hidden bg-[#F6F8F6]">
        {/* COMPACT EXECUTIVE HEADER — PAYMENT DETAILS APPEAR IMMEDIATELY BELOW */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#041D15] via-[#062B1F] to-[#083526] px-4 py-7 text-white sm:px-6 sm:py-9">
          <div className="d2-geo-grid pointer-events-none absolute inset-0" />
          <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-900/60 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300 backdrop-blur-md">
                Support Our Mission · Sadaqah-e-Jariyah
              </span>
              <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-4xl">
                Donate to{" "}
                <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
                  Madrasa Majmaul Bahrain Bijol
                </span>
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs leading-6 text-emerald-100/85 sm:text-sm">
                Scan the live dynamic UPI QR code or transfer directly to the verified Madrasa account below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {approvedTotal > 0 && (
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/60 px-4 py-2.5 backdrop-blur-md">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                    Verified Collection
                  </p>
                  <p className="text-lg font-black text-amber-300">
                    ₹{approvedTotal.toLocaleString("en-IN")}
                    <span className="ml-1.5 text-[11px] font-bold text-emerald-200">
                      ({approvedCount} verified)
                    </span>
                  </p>
                </div>
              )}
              <Link
                href="/#contact"
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white hover:text-emerald-950 sm:text-sm"
              >
                Contact Office
              </Link>
            </div>
          </div>
        </section>

        {/* PRIMARY WORKSPACE: DIRECT UPI / BANK DETAILS + DYNAMIC QR + CONFIRMATION FORM */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          <DonateInteractive
            settings={s}
            approvedTotal={approvedTotal}
            approvedCount={approvedCount}
          />
        </section>

        {/* BALANCED QURAN, HADITH & IMPACT SECTION (NO WASTED WHITESPACE) */}
        <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10">
          <div className="grid gap-4 lg:grid-cols-2">
            <blockquote className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-700">
                  Quranic Guidance
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                  {s.quran_reference || "Quran"}
                </span>
              </div>
              <p className="mt-3 border-l-4 border-emerald-700 pl-3.5 text-sm leading-7 text-slate-700">
                “{s.quran_text || ""}”
              </p>
            </blockquote>

            <blockquote className="rounded-2xl border border-amber-900/10 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-700">
                  Prophetic Wisdom
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                  {s.hadith_reference || "Hadith"}
                </span>
              </div>
              <p className="mt-3 border-l-4 border-amber-500 pl-3.5 text-sm leading-7 text-slate-700">
                “{s.hadith_text || ""}”
              </p>
            </blockquote>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              [
                "/students.jpg",
                "Student Support",
                "Deserving students ke liye taleem, kitabein aur zaroori suvidhaon me madad.",
              ],
              [
                "/images/hostel-campus.jpg",
                "Madrasa Development",
                "Classrooms, library aur madrasa campus ki behtari ke liye direct yogdaan.",
              ],
              [
                "/prayer-hall.jpg",
                "Sadaqah-e-Jariyah",
                "Deeni aur asri taleem ko aage badhaane wala ek jaari sawab ka zariya.",
              ],
            ].map(([imgSrc, title, text]) => (
              <article
                key={title}
                className="group overflow-hidden rounded-2xl border border-emerald-900/10 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow-md"
              >
                <div className="h-28 w-full overflow-hidden bg-slate-100">
                  <img
                    src={imgSrc}
                    alt={title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 sm:p-5">
                  <h2 className="text-base font-black text-emerald-950">{title}</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{text}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#041D15] via-[#062B1F] to-[#0B4631] p-5 text-white shadow-lg sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.22em] text-amber-300">
                Together For Education
              </p>
              <h2 className="mt-1 text-xl font-black sm:text-2xl">
                Be a Part of This Noble Mission
              </h2>
              <p className="mt-1 text-xs text-emerald-100/85 sm:text-sm">
                Har ek contribution hamare talaba aur madrasa ke mustaqbil ko mazboot banata hai.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/admission"
                className="rounded-xl bg-white px-4 py-2.5 text-xs font-black text-emerald-950 shadow-sm hover:bg-emerald-50 sm:text-sm"
              >
                Apply for Admission
              </Link>
              <Link
                href="/results"
                className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 sm:text-sm"
              >
                Published Results
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
