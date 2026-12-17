import { FiAward, FiBookOpen, FiHeart, FiMonitor, FiShield, FiUsers } from "react-icons/fi";
import { FaMosque } from "react-icons/fa";

const FEATURES = [
  {
    title: "Qualified Asatizah",
    desc: "Experienced Islamic scholars and modern subject teachers guiding every student with personal attention.",
    icon: FiUsers,
  },
  {
    title: "Islamic Environment",
    desc: "A serene atmosphere rooted in Sunnah, daily Salah, adab, discipline, and spiritual growth.",
    icon: FaMosque,
  },
  {
    title: "Balanced Academics",
    desc: "Deeni studies integrated thoughtfully with English, Mathematics, and foundational science.",
    icon: FiBookOpen,
  },
  {
    title: "Character & Akhlaq",
    desc: "Dedicated emphasis on honesty, humility, leadership, and respect for parents and elders.",
    icon: FiAward,
  },
  {
    title: "Practical Skills",
    desc: "Computer literacy and communication skills so students remain confident in the modern world.",
    icon: FiMonitor,
  },
  {
    title: "Safe & Caring Campus",
    desc: "Clean, supervised, and student-friendly environment tailored for focused learning and well-being.",
    icon: FiShield,
  },
];

export default function WhyChooseUs() {
  return (
    <section id="why-us" className="bg-[#f4f7f4] py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            <FiHeart /> Why Choose Us
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Why Parents Trust Our Madrasa
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg">
            We unite authentic Islamic education with modern academic learning to build knowledgeable, disciplined, and principled youth.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group rounded-3xl border border-emerald-100/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-xl sm:p-7"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-600 text-2xl text-white shadow-md transition group-hover:scale-105">
                  <Icon />
                </div>
                <h3 className="mt-5 text-xl font-extrabold text-slate-900">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-600 sm:text-[15px] sm:leading-7">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
