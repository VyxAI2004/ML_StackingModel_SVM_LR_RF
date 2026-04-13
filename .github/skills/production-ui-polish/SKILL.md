---
name: production-ui-polish
description: "Use when polishing Next.js or React interfaces for production quality: theme toggles, motion, hover states, page transitions, cards, tabs, dialogs, and other high-fidelity UI interactions."
---

# Production UI Polish

Use this skill when refining a UI so it feels production-ready rather than experimental.

## Goal

Ship interfaces that feel deliberate, stable, and visually coherent. Prefer subtle motion, clear hierarchy, predictable interaction states, and accessibility over flashy effects.

## Default Workflow

1. Inspect the current component structure before changing visuals.
2. Reuse existing design tokens, primitives, and layout patterns first.
3. Keep animations purposeful and short.
4. Preserve layout stability during hover, theme changes, and tab switches.
5. Validate on desktop and mobile before finalizing.
6. Check for build errors after every UI change.

## Motion Standards

- Keep entrance animations subtle and consistent across related surfaces.
- Prefer one clear motion direction per interaction: vertical for page entry, horizontal for lateral reveal, or radial for theme transitions.
- Avoid stacking too many effects on the same element.
- Use easing that feels soft but not sluggish.
- Do not let motion shift content so much that nearby UI gets clipped or obscured.
- If a transition looks heavy, reduce duration before reducing contrast.

## Theme Standards

- Default to the correct theme for the product and repo conventions.
- Use `next-themes` for theme switching when the project already depends on it.
- Keep theme state in the root layout or app shell, not inside isolated components.
- When switching themes, keep the visual transition smooth and avoid hydration mismatch.
- If a ripple or reveal effect is used, make sure it does not block interaction or create layout shift.

## Interaction Standards

- Hover states should add clarity, not visual noise.
- Keep drag and drop usable even when animation is disabled.
- Avoid hover effects that hide important content.
- Make buttons, cards, tabs, and popups feel consistent with one another.
- Keep selected, active, loading, and disabled states clearly distinct.

## Component Rules

- Reuse the project card, button, badge, drawer, dialog, and tab primitives before adding custom wrappers.
- Keep cards compact unless the view is intentionally spacious.
- Separate high-level summary surfaces from dense content surfaces.
- Put long explanations in drawers or dialogs, not in dense grids.
- Avoid adding animation props or state unless the effect is actually visible and useful.

## Production Checklist

- No clipped content on hover, focus, or animation.
- No layout jump when toggling theme or tab state.
- Default theme matches the product direction.
- Motion feels intentional and consistent.
- Accessible labels exist for theme toggles and icon-only actions.
- Errors are checked after changes.
- The UI still works when motion is reduced or effectively ignored.

## Anti-Patterns

- Do not stack multiple entrance animations on the same screen section unless they are coordinated.
- Do not use motion to hide a weak layout problem.
- Do not let theme effects obscure the content they are supposed to enhance.
- Do not add decorative animation to components that already carry drag, scroll, or toggle behavior unless the effect is clearly beneficial.
- Do not make the UI feel delayed just to look fancy.
