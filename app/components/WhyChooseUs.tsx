import { FiHeart } from "react-icons/fi";
import { WHY_CHOOSE_US_ITEMS } from "@/lib/media-fallbacks";

export default function WhyChooseUs() {
  return (
    <section id="why-us" className="bg-[#f4f7f4] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700 sm:text-sm">
            <FiHeart /> Why Choose Us
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Why Parents Trust Our Madrasa
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-emerald-700 to-amber-500" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            We unite authentic Islamic education with modern academic learning to build knowledgeable, disciplined, and principled youth.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
          {WHY_CHOOSE_US_ITEMS.map((item) => (
            <div
              key={item.title}
              className="group overflow-hidden rounded-2xl border border-emerald-100/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
            >
              <div className="relative h-28 w-full overflow-hidden bg-slate-100 sm:h-36">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-emerald-950 shadow">
                  {item.badge}
                </span>
              </div>
              <div className="p-3.5 sm:p-4">
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
