"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiMenu, FiPhone, FiUser, FiX } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { useSiteMedia } from "./SiteMediaProvider";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Notices", href: "/#notices" },
  { label: "Courses", href: "/courses" },
  { label: "Teachers", href: "/#teachers" },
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
    const onScroll = () => setScrolled(window.scrollY > 18);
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
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-emerald-900/15 bg-emerald-950/95 shadow-xl backdrop-blur-xl"
            : "border-b border-white/10 bg-emerald-950/80 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[74px] sm:px-5 lg:px-8">
          {/* BRAND */}
          <Link
            href="/"
            onClick={handleLogoTap}
            aria-label="Madrasa Majmaul Bahrain Bijol home"
            className="flex min-w-0 items-center gap-2.5 sm:gap-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-md ring-2 ring-amber-300/40 sm:h-12 sm:w-12">
              <img
                src={logoUrl}
                alt={media.logo.alt_text || "Madrasa Majmaul Bahrain Bijol official logo"}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-extrabold tracking-tight text-white sm:text-lg lg:text-xl">
                Madrasa Majmaul Bahrain
              </span>
              <span className="block truncate text-[11px] font-semibold tracking-wide text-amber-300 sm:text-xs">
                Bijol • Katihar, Bihar
              </span>
            </span>
          </Link>

          {/* DESKTOP NAV */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-white/15 text-amber-300"
                      : "text-emerald-50/90 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* DESKTOP ACTIONS */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-emerald-950"
            >
              <FiUser className="text-xs" /> Student Login
            </Link>
            <Link
              href="/donate"
              className="rounded-xl border border-amber-300/50 bg-amber-400/10 px-3.5 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-400 hover:text-emerald-950"
            >
              Donate
            </Link>
            <Link
              href="/admission"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-extrabold text-emerald-950 shadow-lg transition hover:bg-emerald-400"
            >
              Admission <FiArrowRight />
            </Link>
          </div>

          {/* MOBILE ACTIONS */}
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <Link
              href="/admission"
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-emerald-950 shadow-sm transition hover:bg-emerald-400 sm:px-3.5 sm:py-2 sm:text-sm"
            >
              Admission
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-xl text-white transition hover:bg-white/20"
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
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 right-0 flex w-[86vw] max-w-sm flex-col bg-emerald-950 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt="MMBB Logo"
                  className="h-10 w-10 rounded-full bg-white p-0.5 object-contain"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-xl text-white"
              >
                <FiX />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold text-emerald-50 transition hover:bg-white/10 hover:text-amber-300"
                >
                  <span>{item.label}</span>
                  <FiArrowRight className="text-sm opacity-60" />
                </Link>
              ))}

              <div className="my-4 border-t border-white/10 pt-4 space-y-2.5">
                <Link
                  href="/admission"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-extrabold text-emerald-950 shadow-lg"
                >
                  Apply for Admission <FiArrowRight />
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-3 text-sm font-bold text-white"
                >
                  <FiUser /> Student Login &amp; Status
                </Link>
                <Link
                  href="/donate"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-sm font-bold text-amber-200"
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
