"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiArrowUpRight, FiMenu, FiPhone, FiUser, FiX } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useSiteMedia } from "./SiteMediaProvider";

const NAV_LINKS = [
  { label: "About", href: "/#about" },
  { label: "Notices", href: "/#notices" },
  { label: "Courses", href: "/courses" },
  { label: "Asatizah", href: "/#teachers" },
  { label: "Gallery", href: "/#gallery" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { logoUrl, media } = useSiteMedia();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  const setMenuOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prev) => {
      const current = prev === pathname;
      const target = typeof next === "function" ? next(current) : next;
      return target ? pathname : null;
    });
  };
  const [scrolled, setScrolled] = useState(false);
  const logoTaps = useRef(0);
  const tapWindow = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function handleLogoTap(event: React.MouseEvent<HTMLAnchorElement>) {
    logoTaps.current += 1;
    if (tapWindow.current) clearTimeout(tapWindow.current);

    if (logoTaps.current >= 4) {
      event.preventDefault();
      logoTaps.current = 0;
      router.push("/admin");
      return;
    }

    tapWindow.current = setTimeout(() => {
      logoTaps.current = 0;
    }, 2200);
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "border-b border-emerald-950/10 bg-white/95 shadow-sm backdrop-blur-xl"
            : "bg-[#041D15] text-white"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:px-6 lg:px-8">
          <Link
            href="/"
            onClick={handleLogoTap}
            aria-label="Madrasa Majmaul Bahrain Bijol home"
            className="flex min-w-0 items-center gap-2 text-left sm:gap-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-0.5 shadow-md ring-2 ring-emerald-500/30 sm:h-11 sm:w-11">
              <img
                src={logoUrl}
                alt={media.logo.alt_text || "Madrasa Majmaul Bahrain Bijol official logo"}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span
                className={`block truncate text-[13px] font-extrabold tracking-tight sm:text-base lg:text-lg ${
                  scrolled ? "text-slate-900" : "text-white"
                }`}
              >
                Madrasa Majmaul Bahrain
              </span>
              <span
                className={`block truncate text-[10px] font-semibold sm:text-[11px] ${
                  scrolled ? "text-emerald-700" : "text-amber-300"
                }`}
              >
                Bijol • Katihar, Bihar
              </span>
            </span>
          </Link>

          <nav
            className={`hidden items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold lg:flex ${
              scrolled ? "bg-slate-100/90 text-slate-700" : "bg-white/10 text-emerald-50"
            }`}
          >
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    active
                      ? scrolled
                        ? "bg-white text-emerald-800 shadow-sm"
                        : "bg-white/20 text-amber-300"
                      : scrolled
                        ? "hover:bg-white hover:text-emerald-800"
                        : "hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/login"
              className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:inline-flex ${
                scrolled
                  ? "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <FiUser className="text-xs" /> Student Portal
            </Link>
            <Link
              href="/donate"
              className={`hidden rounded-xl px-3.5 py-2 text-xs font-bold transition md:inline-flex ${
                scrolled
                  ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  : "border border-amber-300/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
              }`}
            >
              Donate
            </Link>
            <Link
              href="/admission"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3 py-1.5 text-[11px] font-extrabold text-emerald-950 shadow-lg shadow-emerald-500/25 transition hover:brightness-105 sm:px-4 sm:py-2.5 sm:text-xs"
            >
              Admission <FiArrowUpRight />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg transition sm:h-10 sm:w-10 lg:hidden ${
                scrolled
                  ? "border border-slate-200 bg-white text-slate-900"
                  : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {menuOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {menuOpen && (
        <div className="fixed inset-0 z-[75] lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 right-0 flex w-[84vw] max-w-sm flex-col bg-[#041D15] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt="MMBB Logo"
                  className="h-10 w-10 rounded-xl bg-white p-0.5 object-contain"
                />
                <div>
                  <p className="text-sm font-extrabold text-white">Madrasa Majmaul Bahrain</p>
                  <p className="text-[11px] font-medium text-amber-300">Bijol, Katihar</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg text-white"
              >
                <FiX />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-bold text-emerald-50 hover:bg-white/10 hover:text-amber-300"
              >
                <span>Home</span>
                <FiArrowRight className="text-sm opacity-60" />
              </Link>
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-bold text-emerald-50 hover:bg-white/10 hover:text-amber-300"
                >
                  <span>{item.label}</span>
                  <FiArrowRight className="text-sm opacity-60" />
                </Link>
              ))}

              <div className="my-4 space-y-2.5 border-t border-white/10 pt-4">
                <Link
                  href="/admission"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-2xl bg-amber-400 py-3 text-center text-sm font-black text-emerald-950 shadow-lg"
                >
                  Apply for Admission
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-2xl border border-white/25 py-3 text-center text-sm font-bold text-white"
                >
                  Student Portal
                </Link>
                <Link
                  href="/donate"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-2xl border border-amber-300/40 py-3 text-center text-sm font-bold text-amber-300"
                >
                  Donate / Sadaqah-e-Jariyah
                </Link>
              </div>
            </nav>

            <div className="border-t border-white/10 bg-black/20 p-4">
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="tel:+919076699707"
                  className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white"
                >
                  <FiPhone /> Call Office
                </a>
                <a
                  href="https://wa.me/917050715178"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-3 py-2.5 text-xs font-bold text-white"
                >
                  <FaWhatsapp /> WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
