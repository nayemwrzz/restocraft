import { site } from "@/data/content";

export default function Footer() {
  return (
    <footer>
      <div className="w">
        <span>
          {site.name} · {site.domain}
        </span>
        <span>{site.tagline}</span>
      </div>
    </footer>
  );
}
