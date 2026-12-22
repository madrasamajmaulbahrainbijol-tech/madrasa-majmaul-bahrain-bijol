import { IMAGE_UPLOAD_SPECS, ImageUploadSpecKey } from "@/lib/site-media";

type ImageSizeHintProps = {
  specKey: ImageUploadSpecKey;
  compact?: boolean;
  className?: string;
};

/** Displays recommended dimensions, aspect ratio, format, and framing tip next to admin upload controls. */
export default function ImageSizeHint({
  specKey,
  compact = false,
  className = "",
}: ImageSizeHintProps) {
  const spec = IMAGE_UPLOAD_SPECS[specKey];

  if (compact) {
    return (
      <div
        className={`rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-3 py-2 text-[11px] leading-4 text-emerald-950 ${className}`}
      >
        <p className="font-extrabold">
          Size: <span className="text-emerald-800">{spec.size}</span>{" "}
          <span className="font-semibold text-emerald-700">({spec.ratio})</span>
        </p>
        <p className="mt-0.5 text-[10px] font-medium text-emerald-900/80">{spec.tip}</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-950 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold">
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
          Recommended Size
        </span>
        <span className="font-black text-emerald-900">{spec.size}</span>
        <span className="text-emerald-700">• {spec.ratio}</span>
        <span className="text-[11px] font-semibold text-emerald-800/85">• {spec.formats}</span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-emerald-900/85">{spec.tip}</p>
    </div>
  );
}
