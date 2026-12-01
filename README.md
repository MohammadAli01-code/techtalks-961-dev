# 961-Dev React/HTML Visual Parity Patch

This patch ONLY replaces the generic React project overview and level roadmap routes. It does not modify the HTML projects, Supabase schema, migrations, enrollment, mission completion, assessment actions, or Mission Workspace.

## Scope
- React overview now follows the existing Personal Portfolio structure: breadcrumb, 2-column hero, gradient title, browser-frame preview, small stat cards, learning outcomes, and expandable levels with mission mini-roadmaps.
- React level pages now follow the **exact Portfolio roadmap markup style**: guided-learning header, progress card, objective/given cards, alternating connected timeline, expandable mission previews, and navigation.
- Existing Supabase data, enrollment status, progress and prior-level guards remain dynamic.
- The existing `MissionImagePreview` client component is reused; do not delete its Portfolio file.

## Install
Extract this ZIP into the repository root (the same folder as package.json). Replace the two TSX files.

## Verify locally
`npm run lint`
`npx tsc --noEmit`
`npm run build`

Check `/projects/counter-app` and `/projects/counter-app/levels/1` in both light and dark themes. Confirm locked missions remain locked.

## Database
No new SQL migrations. No database push is needed for this visual fix.
