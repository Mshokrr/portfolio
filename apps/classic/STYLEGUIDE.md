# Style Guide

![Magazine cover homepage](public/hero.jpeg)

Source of truth: [`src/styles/global.scss`](src/styles/global.scss) (type, layout, components) and [`src/styles/themes.scss`](src/styles/themes.scss) (colors). [`BaseLayout`](src/layouts/BaseLayout.astro) loads both globally.

## Colors

All color comes from CSS custom properties in `themes.scss`. Never hard-code a hex value in a component.

| Token                  | Light     | Dark      | Use                                                                     |
| ---------------------- | --------- | --------- | ----------------------------------------------------------------------- |
| `--color-bg`           | `#e9e6e4` | `#121418` | Page background                                                         |
| `--color-text`         | `#161419` | `#e9e6e4` | Headings, body, menu, icons                                             |
| `--color-border`       | `#94918f` | `#4a4846` | All 1px dividers and outlines                                           |
| `--color-bg-inverse`   | `#121418` | `#e9e6e4` | Inverted blocks: Circle, buttons, live-demo CTA, code blocks, tag hover |
| `--color-text-inverse` | `#e9e6e4` | `#121418` | Text on inverted blocks                                                 |

For a faint fill, tint the text color instead of adding a new one: `color-mix(in srgb, var(--color-text) 8%, transparent)` (used by inline `code`).

No gradients, shadows, or accent colors.

### Light and dark themes

- The theme is a `data-theme="light"` or `"dark"` attribute on `<html>`. An inline script in `BaseLayout` sets it from the saved choice (`localStorage.theme`), falling back to the system setting.
- [`ThemeToggle`](src/components/ThemeToggle.astro) switches and saves it. Until the visitor picks one, the site follows system changes.
- Style through the tokens. If a component needs its own `[data-theme='dark']` rule, that usually means a new token belongs in `themes.scss`.

## Typography

Fonts load from Google Fonts at the top of `global.scss`.

| Sass variable    | Family                  | Role                                                      | Weights    |
| ---------------- | ----------------------- | --------------------------------------------------------- | ---------- |
| `$title-font`    | Space Grotesk           | Display, titles, page numbers, buttons, inline code       | 400 to 700 |
| `$subtitle-font` | Inter                   | Body, UI, nav, form fields                                | 300 to 600 |
| `$italic-font`   | Playfair Display Italic | Emphasis words, eyebrows, meta lines, labels, pull quotes | 400 to 500 |

### Scale

Sizes are in `rem` (1rem = 16px). Use `clamp()` and `vw` for anything that should grow with the screen.

| Element                             | Size                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Home big title (`.blog-big__title`) | `--title-size`, fitted to the column width, `2.5rem` to `7.5rem`; ≤768 `clamp(3rem, 14vw, 6rem)`; ≤560 `clamp(2.75rem, 18vw, 4.5rem)` |
| Page title (`.page-title`)          | `clamp(2.5rem, 7vw, 5.5rem)`                                                                                                          |
| Prose H2 / H3                       | `2rem` / `1.5rem`                                                                                                                     |
| Post card title                     | `1.75rem`                                                                                                                             |
| Home article H2                     | `1.625rem`; `1.375rem` at ≤768                                                                                                        |
| Home menu                           | `clamp(1rem, 1.75vw, 1.375rem)`; `1.5rem` in the mobile drawer                                                                        |
| Page deck, post summary             | `1.25rem`                                                                                                                             |
| Prose body                          | `1.125rem`, line-height `1.65`                                                                                                        |
| Subpage nav                         | `1.0625rem`                                                                                                                           |
| Meta, labels, tags                  | `0.75rem` to `0.875rem`, usually Playfair italic                                                                                      |

**Letter-spacing** is negative and set in `em`, so it scales with the text: about `-0.02em` on UI text, `-0.03em` to `-0.045em` on headings, `-0.06em` on page numbers.

**Italic emphasis:** one word per headline in Playfair italic, through a `<span>` inside the heading (`.blog-article h2`, `.post-card__title`, `.post-headline`, the brand in the nav and footer). In content entries, set `emphasis` in the frontmatter and write `{emphasis}` where it goes in `headline`.

## Layout

Two modes:

1. **Magazine cover** (`/`): the `.blog` grid, columns `15% auto 1fr 30%` (menu, sticky header, featured articles, sidebar), `100dvh`, no `PageLayout`. Featured articles scroll-snap inside their column. The big title's size is solved from the width the sticky header and article columns share (`$title-fit-sticky` and `$title-fit-article` in `global.scss`): update those if a title gets a longer word.
2. **Subpage**: `PageLayout`, with a top nav (brand and theme toggle), optional hero image, `.page-head` (eyebrow, title, deck), `.page-main` (max `57.5rem`, 920px) and footer. Blog posts and career items use `EntryLayout`, which builds on `PageLayout`.

**Breakpoints** (max-width): 1400, 1260, 1030, 768, 560.

- ≤1030: the menu becomes a slide-in drawer behind the hamburger; the grid drops to `auto 1fr 30%`.
- ≤768: single column. The page scrolls normally, the marquee moves to the top, and the sidebar joins the page flow.
- ≤560: the subpage nav stacks; post cards and the work grid go to one column.

**Spacing:** `1.25rem` (20px) is the default gutter. Page padding is fluid with `clamp()`; the home grid uses `$blog-pad-x` (`clamp(1rem, 2vw, 2.5rem)`).

**Dividers:** `1px solid var(--color-border)`. Never thicker.

**Scrollbars** are hidden site-wide.

## Interaction

Reuse the mixins in `global.scss` instead of writing new hover states.

| Mixin          | What it does                                                                                                        | Used on                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `text-button`  | Hover and focus thicken the letters with `-webkit-text-stroke` (nothing shifts); pressing thickens them more. 0.2s. | Every text link and button               |
| `font-swap`    | On hover, swaps to Playfair italic with a short fade. Fixed line-height `1.3`, so neighbours don't move.            | Main menu items, subpage nav, footer nav |
| `solid-button` | Filled inverse button (Space Grotesk 600, `1rem`), plus `text-button`                                               | `.button`, the contact form's Send       |

- Icon links (contact socials) follow the same idea by thickening the SVG `stroke-width`.
- Put hover styles inside `@media (hover: hover)` so they don't stick on touch screens.
- Motion respects `prefers-reduced-motion` (marquee, theme toggle).
- Durations: `0.2s` for hover, `0.25s` for the drawer and hamburger, `0.4s` for the theme toggle icons.

## Components

| File                                                      | Purpose                                                                                |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`Menu`](src/components/Menu.astro)                       | Primary nav (left rail, mobile drawer), theme toggle, resume and socials               |
| [`Footer`](src/components/Footer.astro)                   | Subpage footer                                                                         |
| [`StickyHeader`](src/components/StickyHeader.astro)       | "Self / Pinned Issue / NO. xx"                                                         |
| [`FeaturedArticle`](src/components/FeaturedArticle.astro) | Magazine hero card (scroll-snaps); inverted "live demo" row when the entry has a `url` |
| [`Sidebar`](src/components/Sidebar.astro)                 | Marquee + experience list + Circle                                                     |
| [`Circle`](src/components/Circle.astro)                   | Dark circular CTA                                                                      |
| [`Marquee`](src/components/Marquee.astro)                 | Dark scrolling ticker                                                                  |
| [`ThemeToggle`](src/components/ThemeToggle.astro)         | Sun / moon button; in the home menu and the subpage nav                                |

## Layouts

- [`BaseLayout`](src/layouts/BaseLayout.astro): `<html>` shell, head meta (canonical, OG, RSS alternate), global SCSS, theme script.
- [`PageLayout`](src/layouts/PageLayout.astro): subpage frame. Copy for any new page.
- [`EntryLayout`](src/layouts/EntryLayout.astro): one page for any content entry: meta line, tags, headline, summary, live-demo CTA, `.prose` body.

## Reusable classes

| Class                                                            | Purpose                                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `.prose`                                                         | Long-form body copy (see below)                                                  |
| `.button`                                                        | Filled call-to-action                                                            |
| `.live-cta` (`--end`)                                            | Full-width inverted link to a live demo or repo, above and below an entry's body |
| `.post-list`, `.post-card` (`--no-cover`)                        | Rows on the blog, career and tag pages                                           |
| `.tag-list`                                                      | Bordered `#tag` chips that fill inverse on hover                                 |
| `.post-meta`, `.post-headline`, `.post-summary`, `.post-divider` | Entry page header                                                                |
| `.work-grid`, `.work-item`                                       | Two-column project grid                                                          |
| `.contact-form`, `.contact-social`                               | Underlined fields with italic labels; icon links                                 |
| `.visually-hidden`                                               | Text for screen readers only                                                     |

## Prose

Long-form copy opts in to `.prose`. `PageLayout` doesn't add it for you:

```astro
<PageLayout title="…">
  <div class="prose">
    <p>…</p>
  </div>
</PageLayout>
```

Gives you `1.125rem` / `1.65`, max `65ch`, Space Grotesk H2/H3, Playfair blockquote with a left rule, inverted code blocks, grayscale `<img>`. Do not wrap card grids, forms, or work/tag lists; `.prose a` underlines everything inside.

## Imagery

Every image is `filter: grayscale(1)` and `object-fit: cover`. Editorial / portrait stock.

| Where           | Height                            |
| --------------- | --------------------------------- |
| Home article    | `16.25rem`, max `22vh`            |
| Page hero       | `clamp(13.75rem, 40vh, 26.25rem)` |
| Post card cover | `10rem`                           |
| Work item       | `16.25rem`                        |

## Do / Don't

**Do:** use the color tokens; reuse `--color-border`; use the `text-button`, `font-swap` and `solid-button` mixins; italicise one word per headline via `<span>`; use `clamp()` and `vw` for fluid type and `rem` for fixed sizes; keep hover styles inside `@media (hover: hover)`; respect reduced motion.

**Don't:** hard-code hex colors; add a fourth font; introduce color, gradients, or shadows; make dividers thicker than 1px; wrap structured layouts in `.prose`; nest `<a>` inside `<a>`.

## Adding a subpage

1. Copy [`src/pages/_template.astro.example`](src/pages/_template.astro.example) to `src/pages/<name>.astro`.
2. Set `title`, `description`, `eyebrow` (and `heroImage` if you want one).
3. Wrap long-form text in `<div class="prose">`.
4. Add it to the nav: `items[]` in [`Menu`](src/components/Menu.astro) for the home page, and the `<nav>` in [`PageLayout`](src/layouts/PageLayout.astro) for subpages.

## Adding a post or career entry

Add `src/content/<slug>.md`. The frontmatter fields that change how it looks:

| Field                  | Effect                                                            |
| ---------------------- | ----------------------------------------------------------------- |
| `cover`                | Hero image and card cover (grayscale); no cover = full-width card |
| `bigTitle`             | Page title, and the one-word title on the home page               |
| `headline`, `emphasis` | Headline above the body, with `emphasis` in italic                |
| `summary`              | Italic one-liner above the body                                   |
| `pageNumber`           | Eyebrow above the title (otherwise the entry type)                |
| `url`, `urlLabel`      | Live-demo CTA on the entry page and the home card                 |
| `tags`                 | Tag chips and `/tags/<tag>` pages                                 |
