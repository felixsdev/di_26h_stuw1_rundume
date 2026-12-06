# Styleguide

Warm, calm, a bit playful, like pen sketches on paper. Only rules that apply across pages or pick a component; how a single screen looks lives in its code. Keep it short. What each token and utility is for is in the comments of `app/assets/css/main.css`.

## Look

- Cards and bars `paper` (never white) on `cream`. Pastel blob colors only for icons and avatars; `green` / `orange` / `red` only for states (`<UiAlert>`) and action buttons
- No blur, no see-through surfaces, no shadows except `shadow-bar` / `shadow-header`
- No borders or dividers. Exceptions: rings on controls (radio, pins, selected tile, avatar stacks), dashed upload/add/nudge tiles, `divide-line` inside one grouped card
- Secondary or disabled look comes from color (`text-muted`, `bg-sand`), never opacity
- Corners only `rounded-small` / `rounded-card` / `rounded-pill` / `rounded-b-edge` / `rounded-t-edge`, never `rounded-full`
- Icons: only our hand-drawn SVGs in `app/assets/icons/`, no icon library. Reuse a `nav:` icon before drawing a new one (24 viewBox, stroke 2)

## Type

Every text uses one of these: `type-title` (header titles, `<UiHero>`), `type-section` (section headings, `<legend>`, dialog titles), `text-intro font-medium` (only profile bio and activity description), `text-lead` (field values), `text-base` (names and row titles `font-bold`), `type-label` (label above a field), `text-sm text-muted` (other secondary lines), `text-xs` (only tags and nav labels, never smaller).

## Sizes

- Touch targets at least 44 px (`size-11`, buttons `min-h-12`); inputs at least 16 px text (iOS zoom)
- Spacing in 4 px steps. Page roots `space-y-4`, sections `space-y-8`, heading to its content `space-y-3`

## Words

- "activity" never "event"; "Sign in" / "Sign out" never "log in". Optional fields say "(optional)". Messages are sentences with a period; errors always in `<UiAlert type="error">`
- German: informal "du", Swiss usage ("ss" never "ß", «quotes», words like "tiefer"); "Anmelden" / "Abmelden", "Aktivität"

## Layout

- `<NavHeader>` with the `title` prop on every page, except profiles, activities and group pages (`<UiHero>`). Back top left; forms get close × instead
- One main action per screen, at the end, in `<UiActionBar>` (inside the `<form>`, error alert above it)
- Activity pages, profiles, group pages and their edit pages: `<UiActionBar fixed>` replaces the bottom nav. Buttons side by side (`flex-1`), each with a `size-5` `nav:` icon, `soft` by default, the main one (Join, Chat, Edit profile) `primary`. Share is icon only and last
- Destructive or irreversible actions (delete, leave, remove friend) ask first in a `<UiDialog>`: Cancel `secondary`, "Yes, …" `danger-solid`
- Pages open before their data: `<UiSkeleton>` in the same shapes, `animate-fade-in` for the content that replaces it

## Components

Use these (`app/components/Ui/`) before building something new:

- **Buttons** `<UiButton variant>`: `primary` main action, `success` saves/creates/accepts/sends, `danger-solid` only the "Yes, …" of a confirmation, `secondary` everything else, `soft` in the fixed action bar. `onPaper` on paper cards
- **Chips** `chip`, selected via `aria-pressed`. Sideways rows go edge to edge (`-mx-4 px-4 overflow-x-auto`)
- **Fields** `<UiInput>` / `<UiTextarea>`; related fields in one `<UiFieldGroup>`; label-less pill inputs (search, composer) use `field`
- **Pickers** `<UiRadioList>` one of a few, `<UiStepper>` a number, `<UiTabs>` switch a list, `<UiCalendar>` / `<UiTimeWheel>` / `<UiDateInput>` dates, `<UiPhotoInput>` photos, `<CategoryPicker>` categories in forms
- **Cards** `rounded-card bg-paper p-4`; `<UiLinkRow>` a link row with chevron; `<UiNudgeCard>` at the end of a list to point somewhere new
- **Overlays** `<UiDialog>` popups and confirmations, `<UiSheet>` bottom sheet, `<UiToast>` short note after an action
- **Other** `<UiTag>`, `<UiAvatar>`, `<UiHero>`, `<UiAlert>`, `<UiShareButton>`

## Interaction

- Hover grows (mouse only), press shrinks; never a shadow or color change. `hover-grow` (buttons, chips, tiles), `hover-grow-card` (cards), only `press` / `press-card` for things that shouldn't grow. Rows with a chevron move the chevron instead
- Text links are underlined; bold names in lists underline on hover. Focus: `outline-ink`
- Motion always behind `motion-safe:` / `motion-reduce:`
