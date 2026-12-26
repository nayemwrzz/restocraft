import { marquee } from "@/data/content";

export default function Marquee() {
  // The list is repeated so the strip can loop seamlessly.
  return (
    <div className="mq" aria-hidden="true">
      <div>
        {[...marquee, ...marquee].map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
    </div>
  );
}
