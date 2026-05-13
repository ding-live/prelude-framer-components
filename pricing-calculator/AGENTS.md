# Pricing Calculator Agent Notes

This folder contains one Framer Code Component: `PricingCalculator.tsx`.
It is intended to be pasted/imported into Framer as a single self-contained pricing calculator.

## Component Shape

- Keep `PricingCalculator.tsx` as the only primary Code Component in this folder.
- Preserve the Framer import: `import { addPropertyControls, ControlType } from "framer"`.
- Preserve the Framer annotations above the exported component:
  - `@framerSupportedLayoutWidth any-prefer-fixed`
  - `@framerSupportedLayoutHeight auto`
  - `@framerIntrinsicWidth 1080`
  - `@framerIntrinsicHeight 970`
- The component accepts and merges incoming `style` on the root. Do not remove this; Framer sizing depends on it.

## Data Model

Most calculator content intentionally lives in code constants, not Framer controls.

- Products are listed in `PRODUCT_IDS`.
- Product copy, units, icons, selected-state colors, and feature lists live in `PRODUCT_SPECS`.
- Volume steps live in `VOLUME_STEPS`.
- Pricing is generated through `makePricingRows` and stored in `PRICING`.
- Plan text lives in `PLAN_COPY`.

Framer controls should stay manageable. Only expose high-level defaults, CTA labels/links, and major visual knobs unless the user explicitly asks for a larger property-control surface.

## Product Picker Styling

The product picker is based on the Figma product button reference.

Selected/pressed state rules:

- Fill uses a top-to-bottom product gradient.
- Border uses a separate top-to-bottom product gradient.
- The border is implemented by making the button background the border gradient and placing the fill gradient on the `::after` inset layer.
- Product outer shadows are applied to `.pc-product-button` via `selectedOuterShadow`.
- Product inner shadows are applied to `.pc-product-button::after` via `selectedInnerShadow`, so they render above the fill gradient.
- The decorative lower rectangle is `.pc-product-lip`; it is a real skeuomorphic lip/reflection layer, not a drop shadow.
- The old blurred glow under selected tabs should stay removed.
- Button state changes are intentionally not animated right now.

If product selected colors change, update these fields together in `PRODUCT_SPECS`:

- `selectedGradientFrom`
- `selectedGradientTo`
- `selectedBorderFrom`
- `selectedBorderTo`
- `selectedText`
- `selectedOuterShadow`
- `selectedInnerShadow`

## Layout And Responsiveness

- The decorative grid uses square cells via `aspect-ratio: 1 / 1`; preserve that behavior.
- Desktop layout is built around the 1080px prototype.
- On mobile, product tabs wrap into multiple rows while pricing cards remain horizontally scrollable.
- Avoid changing text styles in the product buttons unless explicitly requested; recent work only adjusted colors and button surfaces.

## Preview App

The local preview lives in `../pricing-calculator-preview`.

Useful commands:

```bash
cd pricing-calculator-preview
npm run build
npm run dev -- --port 5177
```

The preview imports the real component from `../pricing-calculator/PricingCalculator`.
It uses a local `framer` shim and Vite `server.fs.allow` so the sibling component can be loaded.

## Verification Checklist

After editing `PricingCalculator.tsx`, run:

```bash
cd pricing-calculator-preview
npm run build
```

When changing UI, also inspect the preview around:

- Desktop: about `1080px` wide.
- Mobile: about `390px` wide.

Interaction checks:

- Product picker updates unit labels, features, icons, and prices.
- Selected product button uses the correct fill gradient, border gradient, text/icon color, and shadow.
- Slider snaps through all six volume steps.
- Monthly/yearly switch updates pricing.
- Mobile product wrapping works for the picker, and horizontal scrolling still works for cards.
