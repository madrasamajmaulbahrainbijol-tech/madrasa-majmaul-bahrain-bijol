import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

const STEPS = [
  {
    no: "01",
    title: "Fill Admission Form",
    desc: "Complete the online admission form accurately with student and guardian details.",
  },
  {
    no: "02",
    title: "Upload Documents",
    desc: "Attach a clear student photograph and Aadhaar Card or Birth Certificate.",
  },
  {
    no: "03",
    title: "Office Assessment",
    desc: "Brief interaction and basic assessment by our madrasa admission committee.",
  },
  {
    no: "04",
    title: "Admission Confirmed",
    desc: "Receive your official Student ID and Student Portal login credentials.",
  },
];

export default function Admission() {
  return (
    <section
      id="admission"
      className="bg-gradient-to-b from-emerald-50/70 to-[#fcfcf9] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            Admission
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Simple 4-Step Admission Process
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            Join Madrasa Majmaul Bahrain Bijol easily online or by visiting our campus office.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div
              key={step.no}
              className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl"
            >
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-800 text-lg font-black text-amber-300 shadow-md">
                {step.no}
              </div>
              <h3 className="mt-5 text-xl font-extrabold text-slate-900">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-6 text-slate-600 sm:text-[15px] sm:leading-7">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:mt-12 sm:flex-row">
          <Link
            href="/admission"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-8 py-4 text-base font-extrabold text-white shadow-xl transition hover:bg-emerald-700 sm:w-auto"
          >
            Apply for Admission <FiArrowRight />
          </Link>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-2xl border border-emerald-200 bg-white px-7 py-4 text-base font-bold text-emerald-900 transition hover:bg-emerald-50 sm:w-auto"
          >
            Check Application Status
          </Link>
        </div>
      </div>
    </section>
  );
}
