"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FaArrowUp,
  FaEnvelope,
  FaFacebookF,
  FaInstagram,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaWhatsapp,
} from "react-icons/fa";
import { FiCompass, FiHome, FiPhone, FiUser } from "react-icons/fi";
import { useSecretAdminAccess } from "@/lib/useSecretAdminAccess";
import { useSiteMedia } from "./SiteMediaProvider";

export default function Footer() {
  const pathname = usePathname();
  const { logoUrl } = useSiteMedia();
  const secretCrestProps = useSecretAdminAccess({
    requiredTaps: 5,
    longPressMs: 1500,
  });

  return (
    <>
      <footer className="bg-[#041D15] pb-24 text-emerald-100 md:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* ABOUT */}
            <div>
              <div
                {...secretCrestProps}
                className="flex cursor-default select-none touch-manipulation items-center gap-3"
              >
                <img
                  src={logoUrl}
                  alt="Madrasa Majmaul Bahrain Bijol Logo"
                  draggable={false}
                  className="h-12 w-12 rounded-full bg-white p-0.5 object-contain shadow-md"
                />
                <div>
                  <h2 className="text-lg font-extrabold text-white">
                    Madrasa Majmaul Bahrain
                  </h2>
                  <p className="text-xs font-bold text-amber-300">Bijol • Katihar, Bihar</p>
                </div>
              </div>

              <div className="mt-4 h-1 w-16 rounded-full bg-emerald-500" />

              <p className="mt-4 text-sm leading-7 text-emerald-100/80">
                Madrasa Majmaul Bahrain Bijol is committed to providing authentic Islamic education together with modern academic learning in a peaceful, disciplined, and inspiring environment.
              </p>

              <div className="mt-6 flex gap-3">
                <a
                  href="https://www.facebook.com/profile.php?id=61590298682419"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-base transition hover:bg-blue-600"
                >
                  <FaFacebookF />
                </a>
                <a
                  href="https://www.instagram.com/madrasa_majmaul_bahrain_bijol"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-base transition hover:bg-pink-600"
                >
                  <FaInstagram />
                </a>
                <a
                  href="https://wa.me/917050715178"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-base transition hover:bg-green-600"
                >
                  <FaWhatsapp />
                </a>
              </div>
            </div>

            {/* QUICK LINKS */}
            <div>
              <h3 className="text-lg font-extrabold text-white">Quick Links</h3>
              <div className="mt-3 h-1 w-12 rounded-full bg-emerald-500" />
              <ul className="mt-5 space-y-2.5 text-sm text-emerald-100/80">
                <li><Link href="/" className="hover:text-amber-300">Home</Link></li>
                <li><Link href="/#about" className="hover:text-amber-300">About Madrasa</Link></li>
                <li><Link href="/courses" className="hover:text-amber-300">Courses</Link></li>
                <li><Link href="/results" className="hover:text-amber-300">Results &amp; Honours</Link></li>
                <li><Link href="/#teachers" className="hover:text-amber-300">Asatizah</Link></li>
                <li><Link href="/#gallery" className="hover:text-amber-300">Gallery</Link></li>
                <li><Link href="/admission" className="hover:text-amber-300">Admission Open</Link></li>
                <li><Link href="/login" className="hover:text-amber-300">Student Portal</Link></li>
                <li><Link href="/donate" className="hover:text-amber-300">Donate</Link></li>
              </ul>
            </div>

            {/* PROGRAMMES */}
            <div>
              <h3 className="text-lg font-extrabold text-white">Programmes</h3>
              <div className="mt-3 h-1 w-12 rounded-full bg-emerald-500" />
              <ul className="mt-5 space-y-2.5 text-sm text-emerald-100/80">
                <li>Nazrah &amp; Qirat</li>
                <li>Hifz-ul-Quran</li>
                <li>Darse Nizami</li>
                <li>English &amp; Mathematics</li>
                <li>Basic Science &amp; Computer</li>
                <li>Islamic Tarbiyat &amp; Akhlaq</li>
              </ul>
            </div>

            {/* CONTACT */}
            <div>
              <h3 className="text-lg font-extrabold text-white">Contact Info</h3>
              <div className="mt-3 h-1 w-12 rounded-full bg-emerald-500" />
              <div className="mt-5 space-y-4 text-sm text-emerald-100/85">
                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="mt-1 shrink-0 text-amber-300" />
                  <p className="leading-6">
                    Madrasa Majmaul Bahrain Bijol<br />
                    Village: Bijol, Post: Madhepur<br />
                    P.S.: Telta, District: Katihar<br />
                    Bihar – 854317, India
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <FaPhoneAlt className="shrink-0 text-amber-300" />
                  <a href="tel:+919076699707" className="hover:text-amber-300">+91 9076699707</a>
                </div>
                <div className="flex items-center gap-3">
                  <FaPhoneAlt className="shrink-0 text-amber-300" />
                  <a href="tel:+917050715178" className="hover:text-amber-300">+91 7050715178</a>
                </div>
                <div className="flex items-center gap-3">
                  <FaEnvelope className="shrink-0 text-amber-300" />
                  <a href="mailto:madrasamajmaulbahrainbijol@gmail.com" className="break-all hover:text-amber-300">
                    madrasamajmaulbahrainbijol@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM BAR */}
        <div className="border-t border-white/10 bg-black/20">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
            <div className="text-center sm:text-left">
              <p className="text-xs text-emerald-100/75 sm:text-sm">
                © {new Date().getFullYear()} Madrasa Majmaul Bahrain Bijol.{" "}
                <span className="font-bold text-white">All Rights Reserved.</span>
              </p>
              <p className="mt-1 text-xs text-emerald-200/60">
                Designed, Developed &amp; Maintained by Madrasa Majmaul Bahrain Social Media &amp; Technical Team
              </p>
            </div>
            <a
              href="#"
              aria-label="Back to Top"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-base text-emerald-950 shadow-lg transition hover:-translate-y-1 hover:bg-emerald-400"
            >
              <FaArrowUp />
            </a>
          </div>
        </div>
      </footer>

      {/* MOBILE BOTTOM APP BAR */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border border-white/15 bg-[#041D15]/95 px-2 py-2 text-white shadow-2xl backdrop-blur-xl md:hidden"
      >
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold ${
            pathname === "/" ? "text-amber-300" : "text-emerald-100"
          }`}
        >
          <FiHome className="text-base" /> Home
        </Link>
        <Link
          href="/courses"
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold ${
            pathname === "/courses" ? "text-amber-300" : "text-emerald-100"
          }`}
        >
          <FiCompass className="text-base" /> Courses
        </Link>
        <Link
          href="/admission"
          className="rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-2 text-xs font-black text-emerald-950 shadow-md"
        >
          Apply
        </Link>
        <Link
          href="/login"
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold ${
            pathname === "/login" ? "text-amber-300" : "text-emerald-100"
          }`}
        >
          <FiUser className="text-base" /> Portal
        </Link>
        <Link
          href="/#contact"
          className="flex flex-col items-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold text-emerald-100"
        >
          <FiPhone className="text-base" /> Call
        </Link>
      </nav>
    </>
  );
}
