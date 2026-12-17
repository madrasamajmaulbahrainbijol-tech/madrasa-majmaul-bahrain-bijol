"use client";

import { FormEvent, useState } from "react";
import { FiArrowRight, FiClock, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { supabase } from "../lib/supabase/client";

const PRIMARY_PHONE = "9076699707";
const SECONDARY_PHONE = "7050715178";
const WHATSAPP = "917050715178";

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    email: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");
    if (!formData.name.trim() || !formData.mobile.trim() || !formData.subject.trim() || !formData.message.trim()) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.from("enquiries").insert([
        {
          name: formData.name.trim(),
          mobile: formData.mobile.trim(),
          email: formData.email.trim() || null,
          subject: formData.subject.trim(),
          message: formData.message.trim(),
          status: "new",
        },
      ]);
      if (error) {
        setErrorMessage(error.message || "Your enquiry could not be submitted. Please try again.");
        return;
      }
      setSuccessMessage("Thank you! Your enquiry has been submitted successfully. Our office team will contact you soon.");
      setFormData({ name: "", mobile: "", email: "", subject: "", message: "" });
    } catch {
      setErrorMessage("Something went wrong while submitting your enquiry. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="w-full bg-white py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center sm:mb-12">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            Contact Us
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Get In Touch With Us
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            Have a question about admission, courses, timings, or anything else? Send us an enquiry and our office team will assist you.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {/* OFFICE INFO CARD */}
          <div className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6 text-white shadow-xl sm:p-8 lg:p-10">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-300">
              Madrasa Majmaul Bahrain Bijol
            </p>
            <h3 className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
              We are here to help you.
            </h3>
            <p className="mt-3 text-sm leading-6 text-emerald-100 sm:text-base">
              For admission enquiries, course details, or campus visits, reach out to our administration office.
            </p>

            <div className="mt-6 space-y-3">
              <a
                href={`tel:${PRIMARY_PHONE}`}
                className="flex items-center gap-3.5 rounded-2xl bg-white/10 p-3.5 transition hover:bg-white/15 sm:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
                  <FiPhone />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-200">Primary Phone</p>
                  <p className="text-sm font-extrabold text-white sm:text-base">+91 {PRIMARY_PHONE}</p>
                </div>
              </a>

              <a
                href={`tel:${SECONDARY_PHONE}`}
                className="flex items-center gap-3.5 rounded-2xl bg-white/10 p-3.5 transition hover:bg-white/15 sm:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
                  <FiPhone />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-200">Secondary Phone</p>
                  <p className="text-sm font-extrabold text-white sm:text-base">+91 {SECONDARY_PHONE}</p>
                </div>
              </a>

              <a
                href={`https://wa.me/${WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 rounded-2xl bg-white/10 p-3.5 transition hover:bg-white/15 sm:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-500 text-lg text-white">
                  <FaWhatsapp />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-200">Official WhatsApp</p>
                  <p className="text-sm font-extrabold text-white sm:text-base">+91 {SECONDARY_PHONE}</p>
                </div>
              </a>

              <a
                href="mailto:madrasamajmaulbahrainbijol@gmail.com"
                className="flex items-center gap-3.5 rounded-2xl bg-white/10 p-3.5 transition hover:bg-white/15 sm:p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
                  <FiMail />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-200">Email</p>
                  <p className="break-all text-sm font-bold text-white">madrasamajmaulbahrainbijol@gmail.com</p>
                </div>
              </a>

              <div className="flex items-center gap-3.5 rounded-2xl bg-white/10 p-3.5 sm:p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800">
                  <FiClock />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-200">Office Timing</p>
                  <p className="text-sm font-extrabold text-white">Saturday to Thursday • 07:00 AM – 04:00 PM</p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/15 pt-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-200">Connect With Us</p>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href="https://www.facebook.com/profile.php?id=61590298682419"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold transition hover:bg-white/20"
                >
                  <FaFacebookF /> Facebook
                </a>
                <a
                  href="https://www.instagram.com/madrasa_majmaul_bahrain_bijol"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold transition hover:bg-white/20"
                >
                  <FaInstagram /> Instagram
                </a>
                <a
                  href={`https://wa.me/${WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold transition hover:bg-white/20"
                >
                  <FaWhatsapp /> WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* ENQUIRY FORM */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 lg:p-10">
            <div className="mb-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-emerald-700">Online Enquiry</p>
              <h3 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">Send Us An Enquiry</h3>
              <p className="mt-2 text-sm text-slate-600">Fill in the form below and our office team will get back to you.</p>
            </div>

            {successMessage && (
              <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <strong>Enquiry Submitted:</strong> {successMessage}
              </div>
            )}
            {errorMessage && (
              <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                <strong>Submission Failed:</strong> {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="mb-1.5 block text-sm font-bold text-slate-800">Your Name *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
                <div>
                  <label htmlFor="mobile" className="mb-1.5 block text-sm font-bold text-slate-800">Mobile Number *</label>
                  <input
                    id="mobile"
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="Enter mobile number"
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-bold text-slate-800">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email address (optional)"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label htmlFor="subject" className="mb-1.5 block text-sm font-bold text-slate-800">Subject *</label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="What is your enquiry about?"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label htmlFor="message" className="mb-1.5 block text-sm font-bold text-slate-800">Your Message *</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Write your enquiry here..."
                  required
                  rows={5}
                  className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-6 py-4 text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? "Submitting Enquiry..." : "Submit Enquiry"} <FiArrowRight />
              </button>
            </form>
          </div>
        </div>

        {/* MAP */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm sm:mt-10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:px-7">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                <FiMapPin /> Our Location
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
                Madrasa Majmaul Bahrain Bijol, Katihar, Bihar
              </h3>
            </div>
          </div>
          <div className="h-[300px] w-full sm:h-[400px]">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3592.8979884556347!2d87.82904017370751!3d25.77393280810274!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39e549bbc112b099%3A0x746c4a891e90160a!2sMadrasa%20Majmaul%20bahrain%20bijol!5e0!3m2!1sen!2sin!4v1787115327057!5m2!1sen!2sin"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="Madrasa Majmaul Bahrain Bijol Location"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
