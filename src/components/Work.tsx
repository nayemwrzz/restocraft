import { projects, type Project } from "@/data/content";
import RestaurantDemo from "./demos/RestaurantDemo";
import ClinicDemo from "./demos/ClinicDemo";
import DashboardDemo from "./demos/DashboardDemo";

function Demo({ kind }: { kind: Project["demo"] }) {
  if (kind === "restaurant") return <RestaurantDemo />;
  if (kind === "clinic") return <ClinicDemo />;
  if (kind === "dashboard") return <DashboardDemo />;
  return (
    <div className="demo d-you">
      <div className="blob" />
      <b>Your project here</b>
      <span>We take a few new clients each month.</span>
    </div>
  );
}

export default function Work() {
  return (
    <section id="work">
      <div className="w">
        <h2 className="rv">Selected work</h2>
        <p className="lead rv">Each preview below is a working mini version, running right now.</p>
        <div className="wgrid">
          {projects.map((p) => (
            <article className="card rv" key={p.title}>
              <Demo kind={p.demo} />
              <div className="txt">
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <div className="tags">
                  {p.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="note">Project descriptions and preview figures are samples. Replace them with your real case studies.</p>
      </div>
    </section>
  );
}
