import { site } from "@/data/content";
import CopyButton from "./CopyButton";

export default function Contact() {
  return (
    <section className="contact" id="contact">
      <div className="w">
        <h2 className="rv">Have something in mind? Let&apos;s build it.</h2>
        <p className="lead rv">
          Send us a few lines about your business and what you need. We&apos;ll reply with questions, ideas and an
          honest estimate.
        </p>
        <div className="mail rv">
          <a href={`mailto:${site.email}`} style={{ textDecoration: "none" }}>
            <span>{site.email}</span>
          </a>
          <CopyButton text={site.email} />
        </div>
      </div>
    </section>
  );
}
