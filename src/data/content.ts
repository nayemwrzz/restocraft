// All the text on the site lives here, so you can edit it without touching components.

export const site = {
  name: "RestoCraft",
  domain: "restocraft.com",
  email: "hello@restocraft.com",
  tagline: "Custom websites, apps and systems",
};

export const marquee = [
  "Websites",
  "Booking systems",
  "Restaurant ordering",
  "Clinic software",
  "Dashboards",
  "Online stores",
  "Motion & 3D",
  "Admin panels",
];

export const services: [title: string, text: string][] = [
  ["Websites", "Fast, hand-built sites that look like your brand and load in a blink on any phone."],
  ["Booking & ordering", "Tables, appointments, deliveries. Systems that take bookings while you sleep."],
  ["Web apps & dashboards", "Tools your team uses every day, built around your real workflow."],
  ["Motion & 3D", "Interactive scenes and animation that make people stop scrolling."],
  ["Care after launch", "Hosting, updates and fixes, so your product keeps working as you grow."],
];

export const steps: [title: string, text: string][] = [
  ["Listen", "We learn how your business runs and what is slowing it down."],
  ["Shape", "Sketches and a clickable design you can try before any code."],
  ["Build", "Weekly releases you can open and test yourself."],
  ["Launch", "We go live, train your team and watch closely."],
  ["Look after", "Updates, fixes and new features when you need them."],
];

// [step it unlocks in the preview, line of code typed]
export const buildLines: [step: number, code: string][] = [
  [1, "<nav>RestoCraft</nav>"],
  [2, "<h1>Software made to measure</h1>"],
  [3, ".hero { background: #ff5a1f }"],
  [4, "<button>Start a project</button>"],
  [5, "projects.map(card)   // 3 cases"],
  [6, "animate(cards).stagger(80)"],
  [7, 'deploy("restocraft.com")   // ✓'],
];

export type Project = {
  demo: "restaurant" | "clinic" | "dashboard" | "you";
  title: string;
  text: string;
  tags: string[];
};

export const projects: Project[] = [
  {
    demo: "restaurant",
    title: "Restaurant ordering system",
    text: "Guests order from their phone, and the order shows up on the kitchen screen at once. The owner edits the menu without calling us.",
    tags: ["Web app", "Ordering", "Admin panel"],
  },
  {
    demo: "clinic",
    title: "Clinic booking for doctors",
    text: "Patients pick a free slot online, doctors see their day at a glance, and reminders go out without anyone at the front desk lifting a finger.",
    tags: ["Booking", "Scheduling", "Patient records"],
  },
  {
    demo: "dashboard",
    title: "Business dashboards",
    text: "Sales, bookings and stock in one place, updating as they happen, so owners decide from numbers instead of guesses.",
    tags: ["Dashboard", "Reports", "Integrations"],
  },
  {
    demo: "you",
    title: "What's next?",
    text: "Online stores, portfolios, internal tools, landing pages with motion and 3D. Tell us the problem and we'll shape the solution.",
    tags: ["Anything custom"],
  },
];
