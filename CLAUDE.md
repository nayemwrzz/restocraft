@AGENTS.md

# RestoCraft studio website: project context

Read this first. It explains what this project is, what has been decided and what is still open.

## What this is

The showcase and portfolio website for **RestoCraft**, a small group of developers and designers who take on
client projects: custom websites, booking and ordering systems, web apps and dashboards, built around each
client's needs. The site has to show what we do, what we're willing to do and some of our work (a restaurant
project, a doctors' clinic project and others).

The brief from the owner:
- Professional and unique. It must **not** look like an average AI-made or template site.
- Lots of animation, including showpiece interactions that prove we can do complex animation and custom design.
- 3D touches are welcome.

## Status

- Live at **https://restocraft-web.vercel.app** (Vercel project `restocraft-web`).
- Planned domain: **restocraft.com**. Not connected yet; add it under Vercel → Project → Settings → Domains, then set
  the DNS records Vercel gives at the registrar.
- Studio email used on the site: `hello@restocraft.com`. This was a guess; confirm it with the owner.
- Before this project there was a single-file HTML prototype at `../portfolio-site/index.html`. This Next.js app
  replaced it, so make every new change here, not there.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript. Read `AGENTS.md`: this Next.js version differs from
  older ones, and its docs are bundled in `node_modules/next/dist/docs/`.
- Styling is plain global CSS in `src/app/globals.css`, with short class names and no Tailwind or CSS modules.
  Keep it that way unless asked.
- Font: Archivo from `next/font/google` with the `wdth` axis. Headings use `font-stretch:125%` (expanded).
- No animation or 3D libraries. Everything is hand-written canvas, CSS and React state, which is the point:
  it shows our own skill.

## Commands

```
npm run dev      # local dev at http://localhost:3000
npm run build    # production build (run before deploying)
npm run lint
npx vercel --prod   # deploy to production (this PC is logged into Vercel)
```

## Where things are

- `src/data/content.ts`: **all site text** (name, domain, email, marquee words, services, process steps,
  live-build code lines, projects). Edit content here, not in components.
- `src/app/layout.tsx`: font, metadata, and an inline script that adds the `js` class to `<html>`
  (scroll-reveal styles only apply when it's there).
- `src/app/page.tsx`: puts the sections in order.
- `src/components/`
  - `Header.tsx`, `Marquee.tsx`, `Services.tsx`, `Work.tsx`, `Contact.tsx`, `Footer.tsx`: server components.
  - `Hero.tsx` + `KnotCanvas.tsx`: hero headline (words rise in) and the interactive 3D torus-knot made of about
    2,500 dots on a 2D canvas. Drag or hover to rotate; tap to burst the dots and reform.
  - `LiveBuild.tsx`: "Watch a page build itself". Code types out line by line while a mini restocraft.com
    page assembles beside it. Steps come from `buildLines` in `content.ts`; each element shows when `step >= n`.
  - `demos/RestaurantDemo.tsx` (phone ordering + kitchen tickets, restaurant named "Spice House"),
    `demos/ClinicDemo.tsx` (week calendar filling with bookings), `demos/DashboardDemo.tsx` (live bars + total).
  - `Process.tsx`: five steps with a line that fills as you scroll (vertical on phones).
  - `Effects.tsx`: page-wide scroll reveal for every `.rv` element; on desktop (fine pointer) also the custom
    blend-mode cursor and 3D tilt on `.card`s.
  - `CopyButton.tsx`: copy-email button.

## Design decisions (keep unless the owner asks otherwise)

- Palette: orange `#ff5a1f` (dominant, full-bleed hero and contact bands), ink `#141010`, lilac accent `#cfc6ff`
  (marquee stars). Light and dark themes via `light-dark()` CSS variables; the hero and contact stay orange in both.
- The owner asked whether orange suits a developer portfolio. The answer given: yes, it stands out from the usual
  dark-plus-neon dev sites. A dark version was offered as an option but not requested.
- Avoid generic AI-site tropes: purple gradients, neon on navy, emoji icons, "01/02/03" numbering, filler slogans.
- Respect `prefers-reduced-motion` (globals.css turns animation off; components check it too).
- Mobile matters: the owner often checks from a phone. Test at about 390px wide.

## Gotchas learned so far

- **CSS specificity in the live-build preview**: the rule that hides `.pv [data-s]` must have lower specificity than
  `.pv [data-s].on`, or the preview's parts never appear. This bug happened once.
- **Hydration**: client demos must render the same first frame on server and browser. Use fixed starting values,
  start any `Math.random()` in `useEffect`, and use `toLocaleString("en-US")` with an explicit locale.
- Don't call `setState` inside another state updater (see `ClinicDemo.tsx`).

## Still to do

- Replace the sample project descriptions and preview figures with real case studies. The page says they're
  samples; remove that note (`.note` in `Work.tsx`) once they're real.
- Confirm the real contact email.
- Possibly add: team section, real screenshots of client work, a contact form with a backend, and a
  GitHub connection so Vercel deploys on every push.
- Connect the restocraft.com domain.
