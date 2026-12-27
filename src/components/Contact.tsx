import Image from "next/image";
import { site } from "@/data/content";
import CopyButton from "./CopyButton";

export default function Contact() {
  return (
    <section className="contact" id="contact">
      <div className="w">
        <div>
          <h2>The next room is empty. Let’s fill it with yours.</h2>
          <p>Send us a few lines about your business and what you need. We’ll reply with questions, ideas and an honest estimate.</p>
          <a className="mail" href={`mailto:${site.email}`}>{site.email}</a>
          <div className="ctas">
            <a className="btn" href={`mailto:${site.email}?subject=New%20project`}>Write to us</a>
            <CopyButton text={site.email} />
          </div>
        </div>
        <Image src="/pip.png" alt="Pip, our yellow duck, waving" width={900} height={1000} sizes="(max-width: 800px) 60vw, 460px" />
      </div>
    </section>
  );
}
