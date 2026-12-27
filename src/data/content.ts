// All the text on the site lives here, so you can edit it without touching components.
// (The words inside the sample product screens are drawn in src/tour/screens.ts.)

export const site = {
  name: "RestoCraft",
  domain: "restocraft.com",
  email: "hello@restocraft.com",
  tagline: "Custom websites, apps and systems",
};

export const hero = {
  title: "Come in. We’ll show you what we build.",
  text: "RestoCraft is a small team of developers and designers. We make websites, ordering and booking systems, shops and dashboards around how your business runs.",
  hint: "Scroll to follow Pip inside",
};

export type RoomId = "web" | "food" | "clinic" | "store" | "data" | "motion";

export type Room = {
  id: RoomId;
  /** Short name for the room bar and the door signs. */
  nav: string;
  title: string;
  /** Name of the sample client whose product plays on the board. */
  client: string;
  /** One line for the window wall under the tour. */
  summary: string;
  tags: string[];
  /** The three parts of each film: in the studio, the product, handed over. */
  acts: [studio: string, product: string, delivered: string];
  /** Paint: wall, darker trim, light accent, floor. White text sits on `wall`. */
  wall: string;
  trim: string;
  pop: string;
  floor: string;
};

export const actNames = ["In the studio", "The product", "Handed over"] as const;

export const rooms: Room[] = [
  {
    id: "web",
    nav: "Websites",
    title: "Websites people remember",
    client: "Norrvik",
    summary: "A cabin hotel site where the sky runs from dawn to northern lights as guests scroll.",
    tags: ["Website", "Room booking"],
    acts: [
      "Layout, type and motion get worked out together, piece by piece.",
      "Norrvik, a cabin hotel. The sky runs from dawn to northern lights as guests scroll.",
      "Live on the client’s own domain, quick on any phone and easy to edit.",
    ],
    wall: "#2453c4",
    trim: "#183a92",
    pop: "#a9c8ff",
    floor: "#dfe7f5",
  },
  {
    id: "food",
    nav: "Restaurants",
    title: "Ordering for busy restaurants",
    client: "Spice House",
    summary: "Guests order at the table and the ticket lands in the kitchen straight away.",
    tags: ["Ordering", "Kitchen screen"],
    acts: [
      "We map the rush first: who orders, who cooks, who carries.",
      "Spice House. Guests order at the table and the ticket lands in the kitchen straight away.",
      "Set up before service, staff trained, and the owner edits the menu without calling us.",
    ],
    wall: "#c93a22",
    trim: "#8f2413",
    pop: "#ffc79a",
    floor: "#f6e3d2",
  },
  {
    id: "clinic",
    nav: "Clinics",
    title: "Booking for doctors and clinics",
    client: "Marlow Clinic",
    summary: "One calm calendar for every doctor. Move a visit and the patient hears about it.",
    tags: ["Booking", "Reminders"],
    acts: [
      "Doctors’ hours, rooms and reminders become one clear week.",
      "Marlow Clinic. Drag a visit to a new time and the patient hears about it.",
      "Front desk and doctors share the same calendar from the first morning.",
    ],
    wall: "#0c7569",
    trim: "#075047",
    pop: "#a4ecd9",
    floor: "#dcefe9",
  },
  {
    id: "store",
    nav: "Shops",
    title: "Online shops with character",
    client: "Wobble",
    summary: "Pick a glaze and the whole shop changes colour with the vase.",
    tags: ["Online store", "Checkout"],
    acts: [
      "The shop is designed around the thing you sell, not around a theme.",
      "Wobble sells crooked vases. Pick a glaze and the whole shop changes colour with it.",
      "Payments, stock and shipping connected and tested before opening day.",
    ],
    wall: "#c22f66",
    trim: "#8a1c45",
    pop: "#ffc2d6",
    floor: "#f8dfe7",
  },
  {
    id: "data",
    nav: "Dashboards",
    title: "Dashboards your team opens daily",
    client: "Tidewater",
    summary: "A freight line’s ships, loads and delays on one live map.",
    tags: ["Web app", "Live data"],
    acts: [
      "We sit with the people who will use it and cut what they never look at.",
      "Tidewater, a freight line. Ships, loads and delays on one live map.",
      "Connected to the tools the team already has, with a login for each role.",
    ],
    wall: "#9a5410",
    trim: "#683606",
    pop: "#ffd9a0",
    floor: "#f3e6d3",
  },
  {
    id: "motion",
    nav: "Motion & 3D",
    title: "Motion and 3D that stops the scroll",
    client: "Swarm",
    summary: "Two thousand dots that turn from one shape into the next.",
    tags: ["3D", "Animation"],
    acts: [
      "We sketch in movement, then make it run smoothly on real phones.",
      "Swarm. Two thousand dots that turn from one shape into the next.",
      "Dropped into a launch page, a shop or a lobby screen. This corridor is one too.",
    ],
    wall: "#23242e",
    trim: "#12131a",
    pop: "#ffd02e",
    floor: "#3a3c49",
  },
];

export const steps: [title: string, text: string][] = [
  ["Listen", "We learn how your business runs and what is slowing it down."],
  ["Shape", "Sketches and a clickable design you can try before any code."],
  ["Build", "Weekly releases you can open and test yourself."],
  ["Launch", "We go live, train your team and watch closely."],
  ["Look after", "Updates, fixes and new features when you need them."],
];
