# Styleguide

Warm, calm, a bit playful, like pen sketches on paper. Rules that apply across pages; how a single screen looks lives in its code.

## Tokens

All in the `@theme` block of `app/assets/css/main.css` (Tailwind defaults are off, the comments there say what each token is for).

- Page `cream`, cards and bars `paper` (never white), icon tiles `sand`, text `ink`, secondary text `muted`
- Pastel blob colors (`coral`, `mint`, `sky-blue`, …) only for icons and avatars
- `green` / `orange` / `red` only for states (`<UiAlert>`) and action buttons
- No blur, no see-through surfaces, no shadows except `shadow-bar` / `shadow-header` on the nav, header and fixed action bar

## Type

Every text uses one of these, nothing else:

- **Title** `type-title`: header titles, `<UiHero>`
- **Section** `type-section`: section headings, `<legend>`, dialog titles
- **Intro** `text-intro font-medium`: only profile bio and activity description
- **Lead** `text-lead`: field values
- **Text** `text-base`, names and row titles `font-bold`
- **Label** `type-label`: small label above a field; other secondary lines `text-sm text-muted`
- **Tiny** `text-xs`: only tags and nav labels, never smaller

## Rules

- Touch targets at least 44 px (`size-11`, buttons `min-h-12`); inputs at least 16 px text (iOS zoom)
- Secondary or disabled look comes from color (`text-muted`, `bg-sand`), never opacity
- Spacing in 4 px steps. Page roots `space-y-4`, sections `space-y-8`, heading to its content `space-y-3`
- No borders or dividers: paper on cream is enough. Exceptions: rings on controls (radio, pins, selected tile, avatar stacks), dashed upload/add/nudge tiles, `divide-line` inside one grouped card
- Corners: `rounded-small` (inputs, tiles), `rounded-card` (cards), `rounded-pill` (buttons, chips, circles, never `rounded-full`), `rounded-b-edge` / `rounded-t-edge` for one side
- Icons: only our hand-drawn SVGs (`nav:`, `category:`, `activity:`, `mood:`, `dot:` from `app/assets/icons/`), no icon library. Reuse a `nav:` icon before drawing a new one (24 viewBox, stroke 2)
- Words: "activity" never "event"; "Sign in" / "Sign out" never "log in". Optional fields say "(optional)". Messages are sentences with a period; errors always in `<UiAlert type="error">`
- German: informal "du", "ss" never "ß", no Swiss-only words; "Anmelden" / "Abmelden", "Aktivität"
- Pages open before their data: `<UiSkeleton>` in the same shapes

## Layout

- `<NavHeader>` on every page, title in it (`title` prop), except profiles, activities and group pages (`<UiHero>`). Back top left; forms get close × instead
- One main action per screen, at the end, in `<UiActionBar>` (inside the `<form>`, error alert above it)
- Activity pages, profiles, group pages and their edit pages: `<UiActionBar fixed>` replaces the bottom nav. Buttons side by side (`flex-1`), each with a `size-5` `nav:` icon, `soft` by default, the main one (Join, Chat, Edit profile) `primary`. Share is icon only and last
- Destructive or irreversible actions (delete, leave, remove friend) ask first in a `<UiDialog>`: Cancel `secondary`, "Yes, …" `danger-solid`

## Components

Use these before building something new (`app/components/Ui/`):

- **Buttons** `<UiButton variant>`: `primary` (ink) main action, `success` (green) saves/creates/accepts/sends, `danger-solid` only the "Yes, …" of a confirmation, `secondary` (paper) everything else, `soft` (sand) in the fixed action bar. `onPaper` on paper cards
- **Chips** `chip` utility, selected via `aria-pressed`: filters and choices. Sideways rows go edge to edge (`-mx-4 px-4 overflow-x-auto`)
- **Fields** `<UiInput>` / `<UiTextarea>` (paper card, label on top); related fields in one `<UiFieldGroup>`; label-less pill inputs (search, composer) use `field`
- **Pickers** `<UiRadioList>` one of a few, `<UiStepper>` a number, `<UiTabs>` switch a list, `<UiCalendar>` / `<UiTimeWheel>` / `<UiDateInput>` dates, `<UiPhotoInput>` photos, `<CategoryPicker>` categories in forms
- **Cards** `rounded-card bg-paper p-4`; `<UiLinkRow>` a link row with chevron; `<UiNudgeCard>` at the end of a list to point somewhere new
- **Overlays** `<UiDialog>` popups and confirmations, `<UiSheet>` bottom sheet, `<UiToast>` short note after an action
- **Other** `<UiTag>` status and labels, `<UiAvatar>` people, `<UiHero>` photo header, `<UiAlert>` messages, `<UiShareButton>` sharing

## Interaction

- Hover grows (mouse only), press shrinks; never a shadow or color change. `hover-grow` (buttons, chips, tiles), `hover-grow-card` (cards). Things that shouldn't grow only `press` / `press-card`. Rows with a chevron move the chevron instead
- Text links are underlined; bold names in lists underline on hover
- Focus: `outline-ink`
- Motion: short and soft (opacity, a few px, small scale), always `motion-safe:` / `motion-reduce:`. `animate-fade-in` for content replacing a skeleton, `animate-pop-in` for badges and changed values
