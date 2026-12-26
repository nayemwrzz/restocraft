import { site } from "@/data/content";

export default function Header() {
  return (
    <header>
      <div className="w">
        <a className="logo" href="#top">
          <i />
          {site.name}
        </a>
        <nav className="top">
          <a href="#services">Services</a>
          <a href="#work">Work</a>
          <a href="#process">Process</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  );
}
