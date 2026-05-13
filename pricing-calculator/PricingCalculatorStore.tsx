import { createStore } from "https://framer.com/m/framer/store.js@^1.0.0"

export type ProductId = "verify" | "auth" | "watch" | "intel" | "notify"
export type PlanId = "payg" | "startup" | "enterprise"

export const DEFAULT_PRODUCT_ID: ProductId = "verify"
export const PRODUCT_IDS: ProductId[] = ["verify", "auth", "watch", "intel", "notify"]
export const PLAN_IDS: PlanId[] = ["payg", "startup", "enterprise"]

export const DEFAULT_CTA_MODULE_URL =
    "https://framer.com/m/Buttons-BigButton-ywry.js@1BEKxcYfoyrj83bfEGx7"

export type CtaProps = {
    label: string
    icon: string
    link: string
    color: string
    textColor: string
}

export const DEFAULT_CTA_BY_PLAN: Record<PlanId, CtaProps> = {
    payg: {
        label: "Start For Free",
        icon: "lightning",
        link: "",
        color: "",
        textColor: "",
    },
    startup: {
        label: "Start Free Trial",
        icon: "lightning",
        link: "",
        color: "",
        textColor: "",
    },
    enterprise: {
        label: "Contact Sales",
        icon: "lightning",
        link: "",
        color: "",
        textColor: "",
    },
}

type PricingCalculatorStore = {
    productId: ProductId
    ctaByPlan: Record<PlanId, CtaProps>
    ctaModuleUrl: string
}

export function getValidProduct(value: unknown): ProductId {
    return PRODUCT_IDS.includes(value as ProductId)
        ? (value as ProductId)
        : DEFAULT_PRODUCT_ID
}

export const usePricingCalculatorStore = createStore<PricingCalculatorStore>({
    productId: DEFAULT_PRODUCT_ID,
    ctaByPlan: DEFAULT_CTA_BY_PLAN,
    ctaModuleUrl: DEFAULT_CTA_MODULE_URL,
})
