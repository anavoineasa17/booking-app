import { useMemo, useState, ImgHTMLAttributes } from "react";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src?: string | null;
};

const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3f3f46"/>
      <stop offset="1" stop-color="#1f2937"/>
    </linearGradient>
  </defs>
  <rect width="600" height="400" fill="url(#g)"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        fill="#9ca3af" font-size="24" font-family="Inter, system-ui, sans-serif">
    No image
  </text>
</svg>`);

export default function SafeImg({ src, alt = "", ...rest }: Props) {
  // Derive the API origin (strip trailing /api)
  const raw = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
  const apiOrigin = raw.replace(/\/api\/?$/, "");

  // Turn "/uploads/..." into "http://localhost:5000/uploads/..."
  const resolved = useMemo(() => {
    if (!src) return null;
    if (/^https?:\/\//i.test(src)) return src;              // absolute already
    if (src.startsWith("/uploads")) return `${apiOrigin}${src}`;
    return src;                                              // keep as-is
  }, [src, apiOrigin]);

  const [errored, setErrored] = useState(false);

  if (!resolved || errored) {
    return <img src={PLACEHOLDER} alt={alt} {...rest} />;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      onError={() => setErrored(true)}
      {...rest}
    />
  );
}
