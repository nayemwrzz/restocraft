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
- 3D is plain `three` (the owner approved it in December 2026), loaded only in the browser. No React wrapper and no
  model files: every object is built in code. The sample products are hand-drawn 2D canvas.

## Commands

```
npm run dev      # local dev at http://localhost:3000
npm run build    # production build (run before deploying)
npm run lint
npx vercel --prod   # deploy to production (this PC is logged into Vercel)
```

## Where things are

- `src/data/content.ts`: **all page text** plus the six rooms (text, sample client, paint colours).
- `src/app/layout.tsx`: fonts and metadata. Gloock and Shrikhand are only used inside sample product screens.
- `src/components/`
  - `Tour.tsx`: the pinned scroll section and the text over it. Reads scroll, never changes it (except room jumps).
  - `Windows.tsx` + `LiveScreen.tsx`: the wall of live mini windows and the pop-up with a scrubber.
  - `Header`, `Process`, `Contact`, `Footer`, `Effects` (scroll reveal for `.rv`), `CopyButton`.
- `src/tour/` (the 3D walk)
  - `timing.ts`: **scroll length and pacing**. Raise `PER_ROOM` to slow the tour down.
  - `stage.ts`: renderer, camera path, Pip's path, quality scaling, idle-time warm-up.
  - `corridor.ts`: shop front, corridors, rooms, boards with shutters, doors.
  - `film.ts`: the three film sets per room: studio, product, handover.
  - `duck.ts`: Pip and the other ducks, with hats. `kit.ts`: shapes, materials, easing.
  - `screens.ts`: the six sample products (Norrvik, Spice House, Marlow Clinic, Wobble, Tidewater, Swarm), including
    the words inside them. Used by the boards, the corridor frames and the mini windows.
- `public/pip.png`: portrait of Pip rendered from `duck.ts`.

To add a room: add an entry to `rooms`, a screen in `screens.ts`, and its cases in `film.ts` (`prop`, `product`, `CLIENT`).

## Design decisions (keep unless the owner asks otherwise)

- The concept is the owner's: a cute guide walks down a corridor as you scroll. Each room has a big board that plays a
  film (developers at work, the product, delivery), then it closes, a door opens and he walks to the next kind of work.
- Guide: Pip, a yellow rubber duck (developers explain bugs to rubber ducks).
- Palette (replaced the old all-orange theme at the owner's request): pine `#0f4f41`, Pip yellow `#ffd02e`, coral
  `#ff5c4d`, sky `#a5ccff`, pale paper `#f0f5f1`; one paint colour per room. One light theme, no dark mode.
- Avoid generic AI-site tropes: purple gradients, neon on navy, emoji icons, "01/02/03" numbering, filler slogans.
- Respect `prefers-reduced-motion` (globals.css turns animation off; components check it too).
- Mobile matters: the owner often checks from a phone. Test at about 390px wide.

## Gotchas learned so far

- **Live canvas textures** must use `liveTex()` in `kit.ts`. An ordinary CanvasTexture that repaints every frame dropped
  integrated graphics from about 84 to 28 fps. Avoid `shadowBlur` in `screens.ts` for the same reason.
- Test on integrated graphics and a production build; the dev server is much slower.
- Reduced motion or missing WebGL shows a plain hero (`.tour.flat`) and still windows instead of the walk.
- **Hydration**: client demos must render the same first frame on server and browser. Use fixed starting values,
  start any `Math.random()` in `useEffect`, and use `toLocaleString("en-US")` with an explicit locale.
- Don't call `setState` inside another state updater.

## Still to do

- Replace the sample products with real case studies when there are some. The page says they are samples (`Windows.tsx`);
  change that line then.
- Confirm the real contact email.
- Possibly add: team section, real screenshots of client work, a contact form with a backend, and a
  GitHub connection so Vercel deploys on every push.
- Connect the restocraft.com domain.
