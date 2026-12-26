import { services } from "@/data/content";

export default function Services() {
  return (
    <section id="services">
      <div className="w">
        <h2 className="rv">What we build</h2>
        <p className="lead rv">Every client gets something shaped to their business. These are the things we&apos;re asked for most.</p>
        <ul className="svc">
          {services.map(([title, text]) => (
            <li className="rv" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
