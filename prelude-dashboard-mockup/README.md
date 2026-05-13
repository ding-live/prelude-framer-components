# Prelude Dashboard Mockup

This folder contains the `PreludeDashboardMockup` Framer Code Component. It bakes in static, pixel-oriented snapshots of three Prelude demo dashboard pages and lets a designer pick between them from Framer:

- Verify (default): `https://demo.prelude.so/yafk27kd9pa0c4f8mnf3s0we7t/verify/phone`
- Notify: `https://demo.prelude.so/yafk27kd9pa0c4f8mnf3s0we7t/notify`
- Auth: `https://demo.prelude.so/yafk27kd9pa0c4f8mnf3s0we7t/session/kv6ffxw`

The component is not connected to any backend and should not be treated as application code. It exists so Framer can render a visually faithful dashboard mockup with the real demo dashboard DOM, CSS, public fonts, public icons, chart SVG markup, and hover states.

## Current Structure

- `PreludeDashboardMockup.tsx` is the actual Framer component source.
- The repository root file `PreludeDashboardMockup.tsx` is only a compatibility re-export for existing Framer imports.

## How It Works

The component embeds one sanitized static snapshot per product (`VERIFY_SNAPSHOT_MARKUP`, `NOTIFY_SNAPSHOT_MARKUP`, `AUTH_SNAPSHOT_MARKUP`) and looks the active one up through a `SNAPSHOTS` map keyed by the `product` prop.

At runtime, React creates a Shadow DOM host and writes the active product's snapshot markup into it. The Shadow DOM keeps the production dashboard CSS isolated from the surrounding Framer page. No Prelude app JavaScript is loaded or executed. Switching the `product` prop in Framer re-renders the shadow root with the corresponding snapshot.

The snapshot includes:

- Hydrated `#root.innerHTML` from the live demo dashboard.
- The deployed production CSS from the demo build, with relative public asset URLs rewritten to absolute `https://demo.prelude.so/v2909/...` URLs.
- Sanitized static DOM: no scripts, modulepreloads, router runtime, RPC client, React Query runtime, fetch logic, iframe, or live app mount.
- Neutralized anchors/buttons so the UI is visually inert while CSS `:hover` states still apply.
- `SNAPSHOT_OVERRIDES`, a small CSS patch layer for differences observed after embedding in Framer.

## Framer API

The component exports a default `PreludeDashboardMockup` with:

- `@framerSupportedLayoutWidth any-prefer-fixed`
- `@framerSupportedLayoutHeight any-prefer-fixed`
- `@framerIntrinsicWidth 1000`
- `@framerIntrinsicHeight 700`

Property controls:

- `product`: segmented enum that selects which embedded snapshot to render — `verify` (default), `notify`, or `auth`.
- `fit`: scales the 1000 x 700 snapshot with either fill or contain behavior.
- `backgroundColor`: controls the outer frame color.
- `zoom`: small manual scale adjustment, clamped in the component.

The canonical visual target is a 1000 x 700 frame.

## Editing Guidance For Future Codex Runs

Do not hand-reconstruct this dashboard unless the user explicitly changes the fidelity requirement. The current approach was chosen because manual reconstruction missed logo geometry, icon details, typography, chart rendering, and subtle control spacing.

For small visual mismatches, prefer adding narrow rules to `SNAPSHOT_OVERRIDES` instead of editing the giant `SNAPSHOT_MARKUP` string. Existing overrides currently tune:

- The Verify API button glow.
- The main dashboard content max width.
- Left alignment inside menu-style picker labels.

If the live demo changes materially, regenerate the snapshot from the live page instead of patching many individual differences.

## Regeneration Checklist

Run this for each of the three demo URLs (Verify, Notify, Auth) and paste each result into the matching `*_SNAPSHOT_MARKUP` constant.

1. Render the live URL in Playwright at exactly `1000 x 700`.
2. Wait for hydration, network idle, and `document.fonts.ready`.
3. Extract `#root.innerHTML`.
4. Fetch the current deployed CSS file used by the live page.
5. Rewrite relative `url(...)` references to absolute demo asset URLs.
6. Remove scripts, styles outside the intended CSS snapshot, modulepreloads, event-handler attributes, href navigation, iframe references, app bundle imports, and backend/API coupling.
7. Keep hover-capable CSS classes and static SVG/chart markup intact.
8. Run `npm run build` in `/Users/andreigerasimov/Developer/prelude-framer-components`.
9. Scan the component for forbidden runtime coupling such as `fetch`, `iframe`, router/RPC imports, app bundle imports, `createRoot`, and deployed JS bundle references.
10. Compare screenshots against the live demo at `1000 x 700`, including hover states for visible controls.

## Notes

This is a Framer/static UI mockup project. It is not related to cybersecurity and should not be categorized or reviewed as a security project.

