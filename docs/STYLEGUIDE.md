# Styleguide

Warm, calm, a bit playful, like pen sketches on paper. Only rules that apply across pages or pick a component; how a single screen looks lives in its code. Keep it short. What each token and utility is for is in the comments of `app/assets/css/main.css`.

## Look

- Cards and bars `paper` (never white) on `cream`. Overlays (`<UiDialog>`, `<UiSheet>`, filter panels), the sticky `<UiActionBar>` and the chat composer are `cream`. Pastel blob colors only for icons and avatars; `green` / `orange` / `red` only for states (`<UiAlert>`) and action buttons
- No blur, no see-through surfaces (the dialog backdrop `bg-ink/40` is the one dimmed layer)
- Shadows only `shadow-bar` / `shadow-header`, and for things floating over the map or a photo (pins, map preview, filter panels, × on a photo, header buttons over a hero) `shadow-float` / `drop-shadow-float`; the sheet's edge `drop-shadow-sheet`
- No borders or dividers. Exceptions: rings on controls (radio, pins, selected tile, avatar stacks), dashed upload/add/nudge tiles, `divide-line` inside one grouped card
- Secondary or disabled look comes from color (`text-muted`, `bg-sand`), never opacity
- Corners only `rounded-small` / `rounded-card` / `rounded-pill` / `rounded-b-edge` / `rounded-t-edge` / `rounded-*-tail` (chat bubbles), never `rounded-full`. One exception: the big avatar on the onboarding Done step (`rounded-[50%]`, the pill isn't round at 128 px)
- Icons: only our hand-drawn SVGs in `app/assets/icons/`, no icon library. Reuse a `nav:` icon before drawing a new one (24 viewBox, stroke 2; small accents like dots may be thicker). Inline `<svg>` only where a stroke must be thicker than a mask icon allows (`<UiStepper>`, `<CategoryPicker>`, the sheet's lever)

## Type

Every text uses one of these: `type-title` (header titles, `<UiHero>`), `type-section` (section headings, `<legend>`, dialog titles), `text-intro font-medium` (only profile bio, activity and group description), `text-lead` (field values), `text-base` (names and row titles `font-bold`), `type-label` (label above a field), `text-sm text-muted` (other secondary lines), `text-xs` (only tags and nav labels, never smaller). One exception: big avatar letters (`<UiHero>`, onboarding Done) are sized to their circle. Field cards barely stand out from the page, so every field has a visible label.

## Sizes

- Touch targets at least 44 px (`size-11`, buttons `min-h-12`, inline text links `min-h-11`); inputs at least 16 px text (iOS zoom)
- Zoom is off on purpose (app feel, `nuxt.config.ts` and `app/plugins/no-zoom.client.ts`), so text stays at least 12 px and contrast at least 4.5 : 1
- Spacing in 4 px steps (a like chip's icon sits `pl-1.5`, 6 px like above and below). Page roots `space-y-4` (hero pages and Discover leave it out, it would break the pulled-up hero or the full-screen map), sections `space-y-8`, days in a list `space-y-6`, heading to its content `space-y-3`

## Words

- "activity" never "event"; "Sign in" / "Sign out" never "log in". Optional fields say "(optional)". Messages are sentences with a period; errors always in `<UiAlert type="error">`
- German: informal "du", Swiss usage ("ss" never "ß", «quotes», words like "tiefer"); "Anmelden" / "Abmelden", "Aktivität"

## Layout

- `<NavHeader>` with the `title` prop on every page, except profiles, activities and group pages (`<UiHero>`), Discover (filters, the `<h1>` is `sr-only`), chats (`#title` slot with the cover) and onboarding (`<NavSteps>`). Back top left; forms get close × instead
- One main action per screen, at the end, in `<UiActionBar>` (inside the `<form>`, error alert above it)
- Activity pages, profiles, group pages and their create and edit forms: `<UiActionBar fixed>` replaces the bottom nav. Buttons side by side (`flex-1`), each with a `size-5` `nav:` icon, `soft` by default, the main one (Join, Chat, Edit profile) `primary`. Share is icon only and last (public groups only). Forms put one full-width `success` button in it. The fixed bar and `<ChatComposer>` come last, outside any `space-y` stack (their spacer would take its gaps), so the page ends 24 px above them like above the nav. For the same reason `<UiDialog>`s in a `space-y` stack go right under the header, not after the content (closed, they still count as children)
- Destructive or irreversible actions (delete, leave, withdraw or take back a request, remove friend) ask first in a `<UiDialog>`: Cancel `secondary`, "Yes, …" `danger-solid`
- Pages open before their data: `<UiSkeleton>` in the same shapes, `animate-fade-in` for the content that replaces it. Edit forms wait for their values instead (`lazy: false`): they fill their fields once, at the start
- Every list says something when empty, and every page shows a loading and an error state
- Mobile is the design; desktop (`lg`) only adds `lg:` classes. There the bottom nav is a rail on the left (also in the focus layout, except pages with `definePageMeta({ rail: false })`: onboarding), and the page sits in one centered column (`page-column`). Every fixed bar starts right of the rail (`lg:left-(--side-width)`) and puts its content in a `page-column` wrapper; overlays without a wrapper (sheet, filter panels) center with `lg:mx-auto` and a `max-w` (main.css)

## Components

Use these (`app/components/Ui/`) before building something new:

- **Buttons** `<UiButton variant>`: `primary` main action (also request to join and invite), `success` saves/creates/accepts/sends, `danger-solid` only the "Yes, …" of a confirmation, `secondary` everything else, `soft` in the fixed action bar. `onPaper` on paper cards
- **Chips** `chip`, selected via `aria-pressed`. Sideways rows go edge to edge (`-mx-4 px-4 overflow-x-auto`)
- **Fields** `<UiInput>` / `<UiTextarea>`; related fields in one `<UiFieldGroup>`; label-less pill inputs (search, composer) use `field`, never with their own corners
- **Pickers** `<UiRadioList>` one of a few, `<UiStepper>` a number, `<UiTabs>` switch a list, `<UiCalendar>` / `<UiTimeWheel>` / `<UiDateInput>` dates, `<UiPhotoInput>` photos, `<CategoryPicker>` categories in forms
- **Cards** `rounded-card bg-paper p-4`, list cards (activities, chats, people, groups) `p-2`; `<UiLinkRow>` a link row with chevron; `<UiNudgeCard>` at the end of a list to point somewhere new
- **Overlays** `<UiDialog>` popups and confirmations, `<UiSheet>` bottom sheet, `<UiToast>` short note after an action
- **Other** `<UiTag>`, `<UiAvatar>`, `<UiHero>`, `<UiAlert>`, `<UiShareButton>`

## Interaction

- Hover grows (mouse only), press shrinks; never a shadow or color change. `hover-grow` (buttons, chips, tiles), `hover-grow-card` (cards), only `press` / `press-card` for things that shouldn't grow. Rows with a chevron move the chevron instead
- Text links are underlined; bold names in lists underline on hover. Focus: `outline-ink` on everything you can tab to
- Motion always behind `motion-safe:` / `motion-reduce:`
