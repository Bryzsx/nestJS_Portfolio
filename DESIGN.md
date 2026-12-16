# Bryce Corvera Portfolio — Design System

A bespoke developer-portfolio system informed by the surface hierarchy and product-first imagery in `design-md/linear.app/DESIGN.md` from VoltAgent's awesome-design-md collection. This is an original adaptation, not a Linear replica.

## Product goal

Help recruiters and prospective clients understand Bryce's value, inspect credible project work, and make contact with minimal friction.

## Direction

- **Archetype:** Soft structuralism + editorial split, with an asymmetric project grid.
- **Character:** Precise, calm, capable, and personal. Real portraits and project captures carry the visual story.
- **Accent:** One warm bronze accent, used for action, focus, status, and small moments of emphasis.
- **Themes:** Equivalent light and dark systems driven by semantic CSS tokens; never mix section-level themes.

## Typography

- **Display:** Syne, 600–800. Tight tracking and short, declarative headlines.
- **Body/UI:** Manrope, 400–800. Comfortable reading measure of 60–68 characters.
- **Metadata:** JetBrains Mono, 400–500. Used sparingly for indexes, dates, and technical labels.
- Fonts are self-hosted with `font-display: swap`.

## Core tokens

- Light canvas: `#f3f0ea`; light surface: `#faf8f4`; light ink: `#241f18`.
- Dark canvas: `#171310`; dark surface: `#1e1a16`; dark ink: `#f1ece4`.
- Light accent: `#75573a`; dark accent: `#c9a97e`; on-accent values are selected per theme for WCAG AA contrast.
- Content width: 1240px with fluid gutters.
- Section spacing: 128–160px desktop, 88–104px mobile.
- Radius rule: 28–36px for media shells, 18–24px for content panels, pills for compact controls.
- Depth: nested surface shells, inner highlights, and broad hue-tinted shadows; no harsh drop shadows.

## Components

- **Floating navigation:** detached pill, compact desktop links, full-screen staggered mobile menu, visible keyboard focus.
- **Hero:** two-column editorial split, concise value proposition, two actions, layered portrait frame. Collapses to one column below 900px.
- **Project case study:** nested shell, prominent real imagery, title, concise description, technology tags, and external actions. Live web projects use locally hosted captures of their actual deployed interfaces; no decorative fake dashboards or repeated code blocks.
- **Expertise explorer:** category tabs with a single visible skill panel to reduce cognitive load.
- **Experience timeline:** editorial date/content split, achievement callouts, and expandable image lightbox.
- **Credentials:** asymmetric certification and education composition using real credential imagery.
- **Contact:** direct details beside a labelled, validated form with loading, error, and success states.
- **Buttons:** compact pill controls; arrow icons sit inside nested circular islands.

## Motion

- One expressive entrance per major region using `IntersectionObserver`; project cards add a small per-card stagger.
- Hero headline lines use masked vertical entrances; supporting hero regions use staged fade-up reveals.
- Ambient hero texture combines a radial accent wash, masked dot field, and slow orbital drift.
- Section headings reveal their index, title, and supporting copy in sequence.
- A transform-only capability marquee provides continuous ambient motion and pauses on hover.
- Primary buttons include a transform-only sheen; the portrait uses subtle fine-pointer tilt.
- Transform/opacity are preferred; custom `cubic-bezier(0.16, 1, 0.3, 1)` easing.
- CSS scroll-timeline progress where supported; no continuous JavaScript scroll handlers.
- All non-essential motion is removed under `prefers-reduced-motion: reduce`, including the marquee and pointer tilt.

## Accessibility and responsive requirements

- Semantic landmarks, a skip link, labelled controls, visible focus, and descriptive image alternatives.
- Body text and controls meet WCAG AA contrast in both themes.
- Mobile menu and dialogs support Escape and communicate state with ARIA.
- All multi-column layouts explicitly collapse below 768px; touch targets remain at least 44px where practical.
- Hero uses `min-height: 100dvh`; imagery reserves aspect ratio to avoid layout shift.

## Verification target

The redesign is complete when all API-backed sections render, project filtering works, both themes remain legible, the mobile menu and lightbox work, invalid/valid contact states work, there is no horizontal overflow at 375/768/1440px, and the existing NestJS build/tests remain operational.
