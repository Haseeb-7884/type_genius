# TypeGenius: Home redesign (design handoff)

Figma file: https://www.figma.com/design/mAs2w20DwjMVslaFymNZAT (TypeGenius – Home Redesign)

| Page | Frame | Node id |
|---|---|---|
| Home | Home · Desktop · Light | 6:2 |
| Home | Home · Desktop · Dark | 7:50 |
| Home | Home · Mobile · Light | 7:571 |
| Home | Home · Mobile · Dark | 7:1082 |
| Navigation | Desktop header (signed out / signed in) and 4 open-menu states, Light + Dark | 5:2 to 5:766 |
| Navigation | Mobile menu closed / open, Light + Dark | 5:860, 5:875, 5:984, 5:1007 |
| Foundations | Components: Logo, Button, Nav tab, Menu item, 12 icons | 4:75, 4:138, 4:165, 4:192 |

## What the site is (one line)

"Test your typing speed, practice, play and compete. Free, no account needed."
Primary action on every screen: **Take a typing test** → `/test`. It is the only filled blue button above the fold.

## Navigation: 4 tabs + account

| Tab | Pages (label → route) | Purpose |
|---|---|---|
| Test | Typing test `/test`, Benchmark `/benchmark` | Measure your speed |
| Practice | Smart Practice `/smart-practice` (Recommended), Practice `/practice`, Lessons `/lessons`, Custom text `/custom` | Train what you miss |
| Play & Compete | Games `/games`, Live races `/races`, Leaderboard `/leaderboard` | Race and play |
| Progress | Dashboard `/dashboard`, History `/history`, Certificates `/certificates` | Track and certify |
| Footer + account menu | Guide `/guide`, FAQ `/faq`, Settings `/settings` | Not in the main menu |

- Right side of the header: theme toggle, then **Sign in**. After login it becomes **Dashboard** + avatar.
- Mobile: logo, theme toggle, menu button. The menu is a full-screen drawer with 4 accordion groups and Sign in pinned at the bottom.
- Every page is at most two clicks from Home.

### Change needed in `src/lib/nav.ts`

Current groups are `practice | compete | resources` and `/test` is a standalone link. New groups: `test | practice | play | progress | help`.

- test: `/test`, `/benchmark`
- practice: `/smart-practice`, `/practice`, `/lessons`, `/custom`
- play: `/games`, `/races`, `/leaderboard`
- progress: `/dashboard`, `/history`, `/certificates`
- help (footer + account menu only): `/guide`, `/faq`, `/settings`

Menu descriptions are in the Navigation page frames (one line each).

## Home sections, top to bottom

1. Header: logo, 4 tab menus, theme toggle, Sign in.
2. Hero: badge "Free · No account needed", headline, subline, CTAs ("Take a typing test", "See what's inside"), 3 trust points, typing-test preview card (illustrative numbers).
3. Four things you can do: one card per tab with its pages and a link. Mirrors the menu.
4. Smart Practice: weak keys, letter pairs, words, next drill.
5. Play & Compete: leaderboard preview (example nicknames, replace with real top rows or hide until data exists), live races, leaderboards, games.
6. Progress: speed-over-time chart, certificate preview.
7. Final CTA band: "Ready? It takes 60 seconds."
8. Footer: logo, one line, 5 link columns (the 4 tabs + Help).

## Tokens

Fonts: Inter (UI), JetBrains Mono (typing text, numbers). Both already loaded in `src/app/layout.tsx`.

| Token | Light | Dark |
|---|---|---|
| bg | #F5F8FC | #0B1220 |
| surface | #FFFFFF | #101B30 |
| surface-2 | #F1F5F9 | #0C1527 |
| soft | #EFF6FF | #16233F |
| text | #0F172A | #E6ECF7 |
| muted | #566579 | #93A3BD |
| line | #E2E8F0 | #22314D |
| brand | #2563EB | #2563EB |
| brand-hover | #1D4ED8 | #3B82F6 |
| brand-text | #2563EB | #7DB0FF |
| on-brand | #FFFFFF | #FFFFFF |
| good | #15803D | #4ADE80 |
| bad | #DC2626 | #F87171 |
| gold | #A16F1F | #E3B25E |
| icon | #3B82F6 | #3B82F6 |

Differences from `globals.css`: muted is darker in light mode (better contrast), `brand-text` is lighter in dark mode, `good`/`gold` have text-safe variants. Spacing 4/8/12/16/24/32/48/64/96, radius 8/12/16/24/pill (same scale as `--space-*`).

Type scale: Hero 56/62 (mobile 36/42), H2 36/44 (mobile 28/34), H3 22/30, H4 18/26, Body L 18/28, Body 16/24, Small 14/20, Label 15 and 13, Eyebrow 12 caps, Mono typing 20/32.

## Implemented (Next.js)

- `src/lib/nav.ts`: `NAV_TABS` (test, practice, play, progress) and `HELP_LINKS` added; `NAV_ITEMS` kept for the sitemap.
- `src/components/layout/header.tsx`: 4 tab menus, "Recommended" badge, full-screen mobile menu with accordion, now also shown on Home.
- `src/components/layout/account-menu.tsx`: Sign in, or Dashboard + avatar menu (Guide, FAQ, Settings, Admin panel, Sign out).
- `src/components/layout/theme-toggle.tsx`: round icon button.
- `src/components/layout/footer.tsx`: 5 link columns from the same nav data (server component).
- `src/components/layout/site-chrome.css`: header, menus, drawer, footer, buttons (`tg-` prefix).
- `src/components/home/home-page.tsx` + `home.css`: the 6 Home sections (`hm-` prefix). Cards with numbers are labelled "Example".
- `src/app/globals.css`: new tokens (`--surface-2`, `--brand-hover`, `--brand-text`, `--good-text`, `--gold-text`, `--icon-accent`), light `--muted` is now #566579, old header/footer/`.hp-*` CSS removed.
- `src/components/dashboard/icons.tsx`: Check, ArrowRight, ChevronUp, TrendingUp added.
- Removed: `src/components/home/home-client.tsx`.

## Motion (added after the first build)

- `src/components/home/home-motion.tsx` (client, renders nothing): scroll reveal for below-the-fold items, pauses looping decorations when their section is off screen, hero number count-up. Skipped entirely with `prefers-reduced-motion`.
- Hero: staggered entrance, preview card slides in and floats, sentence types in word by word, drifting glows, decorative keycaps, sweep on the main button. Final band: floating keycaps.
- Chart line draws in when scrolled to. Cards lift on hover (mouse only). Header menus pop in, mobile menu items rise in, thin scroll-progress line under the header (Chromium/Safari).
- Rule for new motion: transform / opacity only, no layout-affecting properties, no JS animation loops.

## Inner pages in the same design language

- Shared buttons: `src/app/buttons.css` (global, imported in `src/app/layout.tsx`). `.tg-btn`, `.tg-btn-primary`, `.tg-btn-secondary`, `.tg-btn-lg`, `.tg-btn-block`. It is global because Certificates and the Games hub are also mounted inside `/dashboard`, which does not load `site-chrome.css`.
- Certificates: `src/components/certificates/certificates-client.tsx` + `certificates.css` (`cr-` prefix). Status strip, step 1 name, step 2 pick a result, sticky certificate preview, issued list.
- Games hub (`/games` and `/dashboard/games`): `src/components/games/games-hub-client.tsx` + `games.css` (`gm-` prefix). Search (title + description), category chips with counts, "Play now" cards (category icon, difficulty badge, unlocked level bar, best score, Play now / Play again) and compact dashed "Coming soon" cards (rows on phones). Counts come from `GAMES_CATALOG`, nothing hardcoded. Personal bests are read only after hydration (`useIsClient`). In-game screens (`game-shell.tsx`) are not restyled yet.
- Live races (`/races` and `/dashboard/races`): `src/components/races/*` + `races.css` (`rc-` prefix). All screens restyled, race logic untouched: hub ("Ready to race?" + example race + stats), lobby, countdown / live race (lanes, mono typing surface), results (standings, rating change, verification note), stats panel. Rating badge text now mixes the tier colour with the page text colour so it reads on both themes. `.tg-btn:disabled` added to `app/buttons.css`.
- Pattern for the next pages: page-level prefix, tokens only, `.wrap` container, eyebrow + H1 + lead, cards with 20px radius, transform/opacity motion only, `prefers-reduced-motion` honoured, import the page CSS from the component.

## Small screens (applies to every redesigned page)

Audited at 320, 360, 375, 390, 414 and 768px (no horizontal overflow, no controls under 44px on touch, no inputs under 16px, no text under 12px except the scaled certificate miniature). Rules to keep for new pages:

- Touch: `.tg-btn`, icon buttons, footer links, chips and list links are at least 44px tall under `@media (pointer: coarse), (max-width: 640px)`.
- Inputs are 16px (smaller makes iOS zoom the page on focus).
- Labels, badges and kickers are 12px minimum.
- No horizontal page scroll. Rows that must scroll (Games category chips) scroll inside their own container with `scroll-padding-inline` so the first item is not snapped to the edge.
- Phones get lighter effects: header blur replaced by a near-opaque bar, Home hero glow drift stopped, decorative keycaps hidden, Games "live" dot animates transform/opacity only.
- Notches: `viewport-fit=cover` in `src/app/layout.tsx`; `.wrap`, header, footer and drawer use `env(safe-area-inset-*)`. Site layout uses `min-h-dvh`.
- Lists of 15+ cards need a compact phone layout (Games "Coming soon" rows).
- Re-run the audit after changing layout: same checks as above in a headless browser at those widths.

## Not done / known gaps

- Sitemap diagram frame was not drawn in Figma (the Figma Starter plan tool-call limit was reached). The table above is the sitemap.
- Mobile open menu: the expanded group (Practice) shows a down chevron; it should point up.
- Hover, focus and pressed states are not drawn. Use brand-hover for primary buttons and a 2px brand outline for focus.
- Figma Starter plan limits: 3 pages and 1 colour mode per variable set. Dark mode is a second variable set ("Colors Dark") with the same names. After upgrading, merge them into one set with Light/Dark modes.
