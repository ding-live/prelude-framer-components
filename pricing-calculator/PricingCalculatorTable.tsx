import * as React from "react"
import { addPropertyControls, ControlType } from "framer"
// @ts-ignore - Framer module URL import, resolved at runtime in Framer
import DefaultCtaButton from "https://framer.com/m/Buttons-BigButton-ywry.js@1BEKxcYfoyrj83bfEGx7"
import {
    DEFAULT_CTA_MODULE_URL,
    PLAN_IDS,
    getValidProduct,
    usePricingCalculatorStore,
    type PlanId,
    type ProductId,
} from "./PricingCalculatorStore.tsx"
import {
    PLATFORM_FEATURES,
    PRODUCT_FEATURES,
    type FeatureGroup,
    type FeatureValue,
} from "./PricingCalculatorFeatures.tsx"

type PricingCalculatorTableProps = {
    navbarOffset: number
    backgroundColor: string
    sectionHeaderColor: string
    gridLineColor: string
    textColor: string
    mutedTextColor: string
    style?: React.CSSProperties
}

type CtaComponent = React.ComponentType<Record<string, unknown>>

function useCtaComponent(url: string): CtaComponent {
    const [Component, setComponent] = React.useState<CtaComponent>(
        () => DefaultCtaButton as CtaComponent
    )

    React.useEffect(() => {
        const trimmed = url?.trim()
        if (!trimmed || trimmed === DEFAULT_CTA_MODULE_URL) {
            setComponent(() => DefaultCtaButton as CtaComponent)
            return
        }

        let cancelled = false
        import(/* @vite-ignore */ trimmed)
            .then((mod) => {
                if (cancelled) return
                const resolved = (mod?.default ?? mod) as CtaComponent | undefined
                setComponent(() => resolved ?? (DefaultCtaButton as CtaComponent))
            })
            .catch(() => {
                if (!cancelled) {
                    setComponent(() => DefaultCtaButton as CtaComponent)
                }
            })

        return () => {
            cancelled = true
        }
    }, [url])

    return Component
}

const PLAN_TITLES: Record<PlanId, string> = {
    payg: "Pay As You Go",
    startup: "Startup",
    enterprise: "Enterprise",
}

const PLAN_SHORT_TITLES: Record<PlanId, string> = {
    payg: "Pay As You Go",
    startup: "Startup",
    enterprise: "Enterprise",
}

const PRODUCT_LABELS: Record<ProductId, string> = {
    verify: "Verify",
    auth: "Auth",
    watch: "Watch",
    intel: "Intel",
    notify: "Notify",
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1080
 * @framerIntrinsicHeight 1400
 */
export default function PricingCalculatorTable(props: PricingCalculatorTableProps) {
    const {
        navbarOffset = 80,
        backgroundColor = "#ffffff",
        sectionHeaderColor = "#f7f7f8",
        gridLineColor = "#e8e8ec",
        textColor = "#1c2024",
        mutedTextColor = "#60646c",
        style,
    } = props

    const [store] = usePricingCalculatorStore()
    const productId = getValidProduct(store.productId)
    const ctaByPlan = store.ctaByPlan
    const CtaComponent = useCtaComponent(store.ctaModuleUrl)
    const [activePlan, setActivePlan] = React.useState<PlanId>("startup")

    const productGroups: FeatureGroup[] = React.useMemo(
        () =>
            PRODUCT_FEATURES[productId].map((group) => ({
                ...group,
                id: `${productId}-${group.id}`,
                label: `${PRODUCT_LABELS[productId]} • ${group.label}`,
            })),
        [productId]
    )

    const allGroups = React.useMemo<FeatureGroup[]>(
        () => [...PLATFORM_FEATURES, ...productGroups],
        [productGroups]
    )

    const rootStyle = {
        "--pft-bg": backgroundColor,
        "--pft-section": sectionHeaderColor,
        "--pft-grid": gridLineColor,
        "--pft-text": textColor,
        "--pft-muted": mutedTextColor,
        "--pft-navbar-offset": `${navbarOffset}px`,
        ...style,
    } as React.CSSProperties

    return (
        <section
            className="pft-root"
            data-active-plan={activePlan}
            style={rootStyle}
        >
            <style>{componentStyles}</style>

            <div className="pft-header">
                {/* Mobile-only switcher */}
                <div className="pft-mobile-switcher" role="tablist" aria-label="Plans">
                    <span className="pft-features-label">Features</span>
                    <div className="pft-segmented">
                        {PLAN_IDS.map((id) => (
                            <button
                                aria-selected={activePlan === id}
                                className="pft-segmented-option"
                                key={id}
                                onClick={() => setActivePlan(id)}
                                role="tab"
                                type="button"
                            >
                                {PLAN_SHORT_TITLES[id]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Desktop plan-name row */}
                <div className="pft-row pft-header-row" role="row">
                    <div className="pft-cell pft-cell-label pft-features-label" role="columnheader">
                        Features
                    </div>
                    {PLAN_IDS.map((id) => (
                        <div
                            className={`pft-cell pft-cell-plan pft-cell-plan-${id}`}
                            key={id}
                            role="columnheader"
                        >
                            {PLAN_TITLES[id]}
                        </div>
                    ))}
                </div>

                {/* CTA row */}
                <div className="pft-row pft-cta-row" role="row">
                    <div className="pft-cell pft-cell-label" aria-hidden="true" />
                    {PLAN_IDS.map((id) => {
                        const cta = ctaByPlan[id]
                        return (
                            <div
                                className={`pft-cell pft-cell-plan pft-cell-plan-${id} pft-cell-cta`}
                                key={id}
                            >
                                <CtaComponent
                                    title={cta.label}
                                    icon={cta.icon}
                                    link={cta.link || "#"}
                                    {...(cta.color ? { color: cta.color } : {})}
                                    {...(cta.textColor ? { textColor: cta.textColor } : {})}
                                />
                            </div>
                        )
                    })}
                </div>
            </div>

            <div className="pft-body" role="rowgroup">
                {allGroups.map((group) => (
                    <React.Fragment key={group.id}>
                        <div className="pft-section-header" role="row">
                            <span className="pft-section-label">{group.label}</span>
                        </div>
                        {group.rows.map((row) => (
                            <div className="pft-row pft-data-row" key={row.id} role="row">
                                <div className="pft-cell pft-cell-label" role="rowheader">
                                    <span className="pft-feature-label">{row.label}</span>
                                    {row.description ? (
                                        <span className="pft-feature-description">
                                            {row.description}
                                        </span>
                                    ) : null}
                                </div>
                                {PLAN_IDS.map((id) => (
                                    <div
                                        className={`pft-cell pft-cell-plan pft-cell-plan-${id} pft-cell-value`}
                                        key={id}
                                        role="cell"
                                    >
                                        <ValueGlyph value={row.values[id]} />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </React.Fragment>
                ))}
            </div>
        </section>
    )
}

function ValueGlyph({ value }: { value: FeatureValue }) {
    if (value === true) return <CheckIcon />
    if (value === false) return <CrossIcon />
    return <span className="pft-value-text">{value}</span>
}

function CheckIcon() {
    return (
        <svg
            aria-label="Included"
            className="pft-glyph"
            fill="none"
            height="20"
            role="img"
            viewBox="0 0 20 20"
            width="20"
        >
            <path
                d="M4.5 10.5l3.5 3.5L15.5 6.5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.6"
            />
        </svg>
    )
}

function CrossIcon() {
    return (
        <svg
            aria-label="Not included"
            className="pft-glyph"
            fill="none"
            height="20"
            role="img"
            viewBox="0 0 20 20"
            width="20"
        >
            <path
                d="M6 6l8 8M14 6L6 14"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.6"
            />
        </svg>
    )
}

addPropertyControls(PricingCalculatorTable, {
    navbarOffset: {
        title: "Navbar offset",
        description: "Top offset for the sticky header. Match your site navbar height.",
        type: ControlType.Number,
        defaultValue: 80,
        min: 0,
        max: 240,
        step: 1,
        unit: "px",
    },
    backgroundColor: {
        title: "Background",
        type: ControlType.Color,
        defaultValue: "#ffffff",
    },
    sectionHeaderColor: {
        title: "Section header",
        type: ControlType.Color,
        defaultValue: "#f7f7f8",
    },
    gridLineColor: {
        title: "Grid line",
        type: ControlType.Color,
        defaultValue: "#e8e8ec",
    },
    textColor: {
        title: "Text",
        type: ControlType.Color,
        defaultValue: "#1c2024",
    },
    mutedTextColor: {
        title: "Muted text",
        type: ControlType.Color,
        defaultValue: "#60646c",
    },
})

const componentStyles = `
.pft-root {
    box-sizing: border-box;
    color: var(--pft-text);
    container-type: inline-size;
    container-name: pft;
    background: var(--pft-bg);
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 15px;
    line-height: 1.4;
    width: 100%;
}

.pft-root *,
.pft-root *::before,
.pft-root *::after {
    box-sizing: border-box;
}

.pft-header {
    background: var(--pft-bg);
    position: sticky;
    top: var(--pft-navbar-offset, 80px);
    z-index: 4;
    border-bottom: 1px solid var(--pft-grid);
}

.pft-row {
    display: grid;
    grid-template-columns: minmax(160px, 1.2fr) repeat(3, 1fr);
    align-items: stretch;
}

.pft-cell {
    align-items: center;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 64px;
    padding: 16px 20px;
    text-align: center;
    color: var(--pft-text);
}

.pft-cell-label {
    align-items: flex-start;
    text-align: left;
}

.pft-header-row {
    border-bottom: 1px solid transparent;
}

.pft-header-row .pft-cell-plan {
    color: var(--pft-text);
    font-size: 17px;
    font-weight: 600;
    min-height: 56px;
}

.pft-features-label {
    color: var(--pft-muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
}

.pft-cta-row {
    border-bottom: 1px solid var(--pft-grid);
    padding-bottom: 8px;
}

.pft-cta-row .pft-cell {
    min-height: 0;
    padding-top: 0;
    padding-bottom: 16px;
}

.pft-section-header {
    background: var(--pft-section);
    border-top: 1px solid var(--pft-grid);
    border-bottom: 1px solid var(--pft-grid);
    padding: 12px 20px;
}

.pft-section-label {
    color: var(--pft-muted);
    display: block;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
}

.pft-data-row {
    border-bottom: 1px solid var(--pft-grid);
}

.pft-data-row:last-child {
    border-bottom: none;
}

.pft-data-row .pft-cell-plan {
    border-left: 1px solid var(--pft-grid);
}

.pft-feature-label {
    color: var(--pft-text);
    font-size: 15px;
}

.pft-feature-description {
    color: var(--pft-muted);
    display: block;
    font-size: 13px;
    margin-top: 4px;
}

.pft-cell-value {
    color: var(--pft-text);
    font-size: 14px;
}

.pft-value-text {
    color: var(--pft-text);
}

.pft-glyph {
    color: var(--pft-muted);
    opacity: 0.7;
}

.pft-mobile-switcher {
    align-items: center;
    display: none;
    gap: 12px;
    padding: 14px 20px;
}

.pft-segmented {
    background: var(--pft-section);
    border: 1px solid var(--pft-grid);
    border-radius: 999px;
    display: flex;
    flex: 1;
    gap: 2px;
    padding: 3px;
}

.pft-segmented-option {
    background: transparent;
    border: none;
    border-radius: 999px;
    color: var(--pft-muted);
    cursor: pointer;
    flex: 1;
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    min-width: 0;
    overflow: hidden;
    padding: 8px 10px;
    text-overflow: ellipsis;
    transition: background 0.15s ease, color 0.15s ease;
    white-space: nowrap;
}

.pft-segmented-option[aria-selected="true"] {
    background: var(--pft-bg);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    color: var(--pft-text);
}

@container pft (max-width: 720px) {
    .pft-row {
        grid-template-columns: minmax(140px, 1.3fr) 1fr;
    }

    .pft-header-row {
        display: none;
    }

    .pft-mobile-switcher {
        display: flex;
    }

    .pft-cta-row .pft-cell-label {
        display: none;
    }

    .pft-cta-row {
        grid-template-columns: 1fr;
        padding: 0 20px 16px;
    }

    .pft-cell-plan {
        display: none;
    }

    .pft-root[data-active-plan="payg"] .pft-cell-plan-payg,
    .pft-root[data-active-plan="startup"] .pft-cell-plan-startup,
    .pft-root[data-active-plan="enterprise"] .pft-cell-plan-enterprise {
        display: flex;
    }

    .pft-cell-value {
        font-size: 13px;
        padding: 16px 12px;
    }

    .pft-cell-label {
        padding: 16px 12px 16px 20px;
    }
}

@container pft (max-width: 480px) {
    .pft-mobile-switcher {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
    }

    .pft-segmented-option {
        font-size: 12px;
    }
}
`
