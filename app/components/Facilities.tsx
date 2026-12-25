import { FACILITY_CARDS } from "@/lib/media-fallbacks";

export default function Facilities() {
  return (
    <section id="facilities" className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.26em] text-emerald-700">
            Our Facilities
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            World Class Campus Facilities
          </h2>
          <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-emerald-700" />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
          {FACILITY_CARDS.map((item) => (
            <div
              key={item.title}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg"
            >
              <div className="h-28 w-full overflow-hidden bg-slate-100 sm:h-36">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5 sm:p-4">
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
