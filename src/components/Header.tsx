import { site } from "@/data/content";

export default function Header() {
  return (
    <header>
      <a className="logo" href="#top">{site.name}</a>
      <nav aria-label="Main">
        <a href="#work">Work</a>
        <a href="#process">How we work</a>
        <a className="btn small" href="#contact">Contact</a>
      </nav>
    </header>
  );
}
