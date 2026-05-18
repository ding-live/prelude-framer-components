import * as React from "react"
import { addPropertyControls, ControlType } from "framer"
// @ts-ignore - Framer module URL import, resolved at runtime in Framer
import DefaultCtaButton from "https://framer.com/m/Buttons-BigButton-ywry.js@1BEKxcYfoyrj83bfEGx7"
import {
    DEFAULT_CTA_MODULE_URL,
    DEFAULT_PRODUCT_ID,
    PRODUCT_IDS,
    getValidProduct,
    usePricingCalculatorStore,
    type PlanId,
    type ProductId,
} from "./PricingCalculatorStore.tsx"

type BillingCycle = "monthly" | "yearly"
type VolumeStepKey = "2500" | "5000" | "10000" | "20000" | "50000" | "100000+"

type ProductSpec = {
    label: string
    unitSingular: string
    unitPlural: string
    iconColor: string
    selectedGradientFrom: string
    selectedGradientTo: string
    selectedBorderFrom: string
    selectedBorderTo: string
    selectedText: string
    selectedOuterShadow: string
    selectedInnerShadow: string
    iconViewBox: string
    iconPath: string
    features: Record<PlanId, string[]>
}

type PriceRow = {
    planPrice: number | "custom"
    unitPrice?: number
    averageUnitPrice?: number
    baseFee?: number
    displayLabel?: string
    detailLabel?: string
    unitDecimals?: number
}

type UsageProductId = Extract<ProductId, "verify" | "watch" | "notify">
type PricingByPlan = Record<PlanId, PriceRow>
type PricingByVolume = Record<VolumeStepKey, PricingByPlan>
type ProductPricing = Record<BillingCycle, PricingByVolume>
type PricingMatrix = Record<UsageProductId, ProductPricing>
type PricingCardKind = PlanId | "default" | "no-price"
type PricingCardPrice =
    | {
          type: "unit"
          unitPrice: number
          unitDecimals?: number
          unitLabel: string
          detail?: string
      }
    | {
          type: "plan"
          planPrice: number
          billing: BillingCycle
          unitPrice?: number
          unitDecimals?: number
          baseFee?: number
          unitLabel: string
          averageUnitPrice?: number
      }
    | {
          type: "custom"
          label: string
          detail?: string
      }
type PricingCardConfig = {
    kind: PricingCardKind
    title: string
    description: string
    price: PricingCardPrice
    features: string[]
    ctaLabel: string
    ctaIcon: string
    ctaLink: string
    ctaColor: string
    ctaTextColor: string
    highlighted?: boolean
    message?: {
        text: string
        linkText?: string
        link?: string
    }
}
type AnimatedNumberDirection = "up" | "down"

type PricingCalculatorProps = {
    defaultProduct: ProductId
    defaultBilling: BillingCycle
    defaultVolumeStep: VolumeStepKey
    yearlyDiscountLabel: string
    paygCtaLabel: string
    paygCtaIcon: string
    paygCtaLink: string
    paygCtaColor: string
    paygCtaTextColor: string
    startupCtaLabel: string
    startupCtaIcon: string
    startupCtaLink: string
    startupCtaColor: string
    startupCtaTextColor: string
    enterpriseCtaLabel: string
    enterpriseCtaIcon: string
    enterpriseCtaLink: string
    enterpriseCtaColor: string
    enterpriseCtaTextColor: string
    ctaButtonModuleUrl: string
    backgroundColor: string
    gridLineColor: string
    accentColor: string
    textColor: string
    mutedTextColor: string
    style?: React.CSSProperties
}

const BILLING_CYCLES: BillingCycle[] = ["monthly", "yearly"]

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

const VOLUME_STEPS: Array<{ key: VolumeStepKey; label: string; value: number }> = [
    { key: "2500", label: "2,500", value: 2500 },
    { key: "5000", label: "5,000", value: 5000 },
    { key: "10000", label: "10,000", value: 10000 },
    { key: "20000", label: "20,000", value: 20000 },
    { key: "50000", label: "50,000", value: 50000 },
    { key: "100000+", label: "100,000+", value: 100000 },
]

const VERIFY_PATH =
    "M12.9073 8.31757C15.4088 7.93268 18.2237 8.16278 20.0411 9.97773C21.7727 11.7072 22.2544 13.883 22.1339 15.9055C22.0143 17.9104 21.304 19.8307 20.5616 21.2209C19.7845 22.6761 18.508 24.0603 17.1143 25.2102C15.7156 26.3642 14.1388 27.332 12.7012 27.925C12.1974 28.1328 11.62 27.8927 11.4122 27.3889C11.2047 26.8853 11.4448 26.3086 11.9483 26.1008C13.1788 25.5932 14.5891 24.7359 15.8585 23.6887C17.1331 22.6371 18.2063 21.4429 18.8214 20.2912C19.4709 19.0747 20.066 17.4327 20.1641 15.7883C20.2611 14.1612 19.8731 12.5992 18.6466 11.3742C17.5057 10.2348 15.5054 9.91507 13.2071 10.2687C10.9473 10.6165 8.71367 11.5742 7.4112 12.5627C6.97711 12.8922 6.35789 12.8073 6.02839 12.3732C5.6991 11.9392 5.78394 11.3209 6.21784 10.9914C7.81564 9.77863 10.3674 8.70843 12.9073 8.31757ZM15.2686 18.1271C15.569 17.6724 16.1811 17.5475 16.6358 17.8478C17.0903 18.1483 17.2154 18.7604 16.9151 19.215C15.0607 22.0225 10.8483 24.3498 6.11823 24.3498C5.57336 24.3498 5.13204 23.9083 5.1319 23.3635C5.1319 22.8185 5.57328 22.3762 6.11823 22.3762C10.2837 22.3762 13.8306 20.3045 15.2686 18.1271ZM11.2237 4.26289C14.9869 3.38617 19.3944 3.6282 22.9073 6.81757C25.5818 9.246 26.3107 12.6617 26.2716 15.5988C26.2325 18.5201 25.4332 21.1844 24.7872 22.3391C24.521 22.8145 23.9199 22.9839 23.4444 22.718C22.9689 22.4519 22.7986 21.8508 23.0645 21.3752C23.5206 20.5601 24.2624 18.2317 24.2979 15.5725C24.3332 12.9294 23.6701 10.176 21.5801 8.27851C18.7125 5.675 15.0569 5.39595 11.671 6.18476C8.25693 6.98024 5.32542 8.81982 4.11725 10.1291C2.85916 11.4926 3.10781 13.0511 3.6612 13.6652C4.5266 14.6256 6.84721 15.3923 9.85944 13.6555C10.1837 13.4685 10.5278 13.2934 10.8829 13.1369C11.3814 12.9173 11.9637 13.1435 12.1837 13.6418C12.4034 14.1405 12.1775 14.7238 11.6788 14.9436C11.3894 15.0711 11.1091 15.2136 10.8458 15.3654C7.24554 17.4414 3.83787 16.8103 2.1944 14.9865C0.86882 13.5152 0.812377 10.8002 2.66706 8.79023C4.18523 7.14515 7.48906 5.13296 11.2237 4.26289ZM11.8126 16.801C12.275 16.5128 12.8836 16.6541 13.1719 17.1164C13.4602 17.5789 13.319 18.1875 12.8565 18.4758C9.69238 20.448 6.3249 21.0863 2.75495 19.8264C2.24123 19.6449 1.97204 19.0804 2.15339 18.5666C2.33495 18.053 2.89844 17.7837 3.41218 17.965C6.31782 18.9905 9.0618 18.5156 11.8126 16.801ZM0.801825 16.5061C1.24446 16.5061 1.60332 16.8652 1.60358 17.3078C1.60358 17.7506 1.24462 18.1105 0.801825 18.1105C0.359023 18.1105 6.68739e-05 17.7506 6.68739e-05 17.3078C0.000328748 16.8652 0.359184 16.5061 0.801825 16.5061ZM15.7579 11.5725C16.1666 11.5725 16.498 11.904 16.4981 12.3127V13.3H17.4844C17.8932 13.3 18.2247 13.6315 18.2247 14.0402C18.2244 14.4488 17.893 14.7795 17.4844 14.7795H16.4981V15.7668C16.498 16.1755 16.1666 16.507 15.7579 16.507C15.3493 16.5069 15.0177 16.1754 15.0176 15.7668V14.7795H14.0313C13.6227 14.7795 13.2913 14.4488 13.2911 14.0402C13.2911 13.6315 13.6226 13.3 14.0313 13.3H15.0176V12.3127C15.0177 11.9041 15.3493 11.5725 15.7579 11.5725ZM28.7706 14.7795C29.2133 14.7795 29.5722 15.1385 29.5723 15.5812C29.5723 16.024 29.2134 16.383 28.7706 16.383C28.328 16.3827 27.9688 16.0239 27.9688 15.5812C27.9689 15.1387 28.3281 14.7797 28.7706 14.7795ZM12.2589 0.195504C16.716 -0.421819 21.3678 0.369708 24.9171 3.33125C27.9201 5.83714 29.5329 9.28168 29.8458 12.6125C29.8966 13.1549 29.4985 13.6356 28.9561 13.6867C28.4136 13.7377 27.932 13.3395 27.8809 12.7971C27.6142 9.95725 26.2347 7.00162 23.6524 4.84687C20.6451 2.33752 16.6041 1.58619 12.5294 2.15058C8.45233 2.71531 4.45531 4.58621 1.65436 7.15742C1.25293 7.5259 0.628384 7.4992 0.259832 7.09785C-0.108684 6.6964 -0.0819789 6.07187 0.319403 5.70332C3.42991 2.84794 7.80385 0.812569 12.2589 0.195504Z"
const AUTH_PATH =
    "M25.6373 0.0631173C27.1834 -0.265429 28.7032 0.721132 29.0319 2.26722L29.8532 6.13441C29.908 6.39258 29.8582 6.66207 29.7145 6.88343C29.5707 7.10472 29.3447 7.2602 29.0866 7.31507C28.5395 7.43143 28.077 7.72304 27.7916 8.14613C27.5153 8.55581 27.3399 9.18495 27.5368 10.111C27.7212 10.9784 28.1586 11.4367 28.6071 11.6784C29.0904 11.9387 29.6444 11.9761 30.0397 11.8844C30.2998 11.8242 30.5732 11.8711 30.7985 12.0143C31.0238 12.1577 31.1823 12.3859 31.2379 12.6471L32.1364 16.8737C32.4648 18.4196 31.4781 19.9394 29.9323 20.2682L29.0231 20.4606L28.9762 21.361C28.8971 22.8709 27.6082 24.0309 26.0983 23.9518L15.2702 23.3834L6.56215 25.235C5.01603 25.5636 3.49628 24.577 3.16762 23.0309L2.26918 18.8053C2.15488 18.2676 2.49805 17.739 3.03578 17.6246C3.74936 17.473 4.31716 17.1069 4.66273 16.6315C4.9979 16.1703 5.16758 15.5487 5.0016 14.7672C4.83627 13.9895 4.43904 13.5239 3.96449 13.2643C3.46784 12.9927 2.80041 12.9019 2.06508 13.0582C1.52735 13.1724 0.998709 12.8294 0.884412 12.2916L0.0631232 8.42445C-0.265441 6.87835 0.721128 5.35855 2.26722 5.02991L8.47035 3.71058C8.47159 3.71031 8.47301 3.71084 8.47426 3.71058L8.47719 3.7096L25.6373 0.0631173ZM2.68129 6.97718C2.21081 7.07718 1.91054 7.53991 2.01039 8.01038L2.64418 10.9928C3.43642 10.9731 4.22258 11.136 4.91957 11.5172C5.93057 12.0702 6.66944 13.0386 6.94887 14.3532C7.22733 15.6637 6.95356 16.865 6.27308 17.8014C5.79772 18.4555 5.14567 18.9514 4.40297 19.2701L5.11488 22.6168C5.2149 23.0874 5.67752 23.3877 6.14808 23.2877L11.3815 22.1744L7.91371 5.86488L2.68129 6.97718ZM22.7955 21.7848L26.2028 21.9635C26.6146 21.9851 26.9663 21.6683 26.9879 21.2565L27.0065 20.8893L22.7955 21.7848ZM27.0846 2.68128C26.9846 2.21082 26.5219 1.91055 26.0514 2.01038L9.86195 5.45081L13.3287 21.7604L27.7067 18.7047C27.8063 18.6656 27.9134 18.6422 28.025 18.6373L29.5182 18.32C29.9884 18.2198 30.2888 17.758 30.1891 17.2877L29.4723 13.9176C28.8781 13.8962 28.2477 13.7464 27.6627 13.4313C26.6909 12.9076 25.8935 11.9547 25.5895 10.525C25.298 9.15356 25.5186 7.95599 26.1412 7.03284C26.5514 6.42478 27.1075 5.97838 27.7233 5.68714L27.0846 2.68128ZM15.7575 17.3776C16.307 17.3777 16.7524 17.8231 16.7526 18.3727C16.7526 18.9224 16.3072 19.3687 15.7575 19.3688C15.2077 19.3688 14.7614 18.9225 14.7614 18.3727C14.7615 17.823 15.2078 17.3776 15.7575 17.3776ZM19.2418 16.653C19.7914 16.6531 20.2368 17.0985 20.237 17.6481C20.237 18.1978 19.7915 18.644 19.2418 18.6442C18.692 18.6442 18.2457 18.1979 18.2457 17.6481C18.2459 17.0984 18.6921 16.653 19.2418 16.653ZM21.4616 12.2975C21.9993 12.1832 22.5278 12.5264 22.6422 13.0641C22.7565 13.6018 22.4133 14.1304 21.8756 14.2448L14.9371 15.7194C14.3995 15.8335 13.8708 15.4904 13.7565 14.9528C13.6423 14.4151 13.9864 13.8864 14.5241 13.7721L21.4616 12.2975ZM14.8034 7.06898C15.2067 6.98324 15.6034 7.24083 15.6891 7.64417L15.8952 8.61683L16.8698 8.41077C17.2731 8.32506 17.6698 8.58264 17.7555 8.98597C17.8411 9.3892 17.5835 9.78598 17.1803 9.87171L16.2057 10.0778L16.4137 11.0524C16.4991 11.4555 16.2416 11.8513 15.8385 11.9371C15.4353 12.0228 15.0387 11.766 14.9528 11.3629L14.7448 10.3883L13.8942 10.57C13.4909 10.6557 13.0942 10.3981 13.0084 9.99476C12.9227 9.59142 13.1803 9.19475 13.5836 9.10902L14.4342 8.92738L14.2282 7.95472C14.1424 7.55143 14.4001 7.15477 14.8034 7.06898ZM22.8561 6.82288C23.3933 6.70609 23.9239 7.04735 24.0407 7.5846C24.1574 8.12182 23.8162 8.65238 23.2789 8.76917L20.4176 9.39124C19.8804 9.50804 19.3498 9.16678 19.233 8.62952C19.1163 8.09231 19.4575 7.56174 19.9948 7.44495L22.8561 6.82288Z"
const WATCH_PATH =
    "M11.2686 0.268944C13.5266 -0.180203 15.8613 -0.0653859 18.0645 0.602928C20.2674 1.27125 22.2716 2.47222 23.8994 4.1C24.1831 4.38366 24.2581 4.79615 24.126 5.14883C24.085 5.30324 24.0062 5.45033 23.8887 5.57461L15.3399 14.6186C14.9638 15.0163 14.3363 15.0336 13.9385 14.6576C13.5411 14.2816 13.5237 13.6549 13.8994 13.2572L16.4404 10.5678C16.0706 10.3048 15.6599 10.1008 15.2227 9.96816C14.56 9.76722 13.8579 9.7335 13.1787 9.86855C12.4993 10.0037 11.8636 10.3041 11.3281 10.7436C10.7927 11.183 10.3735 11.7481 10.1084 12.3881C9.84346 13.0279 9.73977 13.7233 9.80763 14.4125C9.87554 15.1019 10.1132 15.7643 10.4981 16.3402C10.8829 16.916 11.4039 17.3878 12.0147 17.7143C12.3767 17.9078 12.5129 18.359 12.3194 18.7211C12.1257 19.0828 11.6754 19.2192 11.3135 19.0258C10.4871 18.5841 9.78238 17.9454 9.26174 17.1664C8.74104 16.3871 8.42001 15.4907 8.32814 14.558C8.23633 13.6254 8.37674 12.6846 8.73537 11.8187C9.09403 10.9529 9.66033 10.1887 10.3848 9.59414C11.1092 8.99961 11.9695 8.59241 12.8887 8.40957C13.8077 8.22685 14.7576 8.27431 15.6543 8.54629C16.3123 8.7459 16.9264 9.06279 17.4688 9.4789L19.1778 7.67226C18.7511 7.32316 18.2916 7.01704 17.8047 6.76113C17.4415 6.57005 17.3012 6.12055 17.4922 5.75722C17.6833 5.39408 18.1328 5.25492 18.4961 5.4457C19.1027 5.76457 19.6742 6.1483 20.2012 6.58926L21.8203 4.87637C20.5588 3.79506 19.0846 2.98366 17.4883 2.49941C15.5972 1.92583 13.5935 1.82775 11.6553 2.21328C9.71713 2.59888 7.90358 3.45572 6.37599 4.70937C4.84828 5.96314 3.65378 7.5749 2.89748 9.40078C2.14125 11.2265 1.84643 13.2105 2.04006 15.1771C2.23377 17.1439 2.9099 19.033 4.00783 20.6762C5.10577 22.3193 6.59212 23.6664 8.33498 24.598C10.0779 25.5296 12.0238 26.017 14 26.017C14.5473 26.017 14.9911 26.4609 14.9912 27.0082C14.9912 27.5556 14.5474 27.9994 14 27.9994C11.6978 27.9994 9.4308 27.4314 7.40041 26.3461C5.37012 25.2608 3.6384 23.6919 2.35939 21.7777C1.08031 19.8634 0.293069 17.6627 0.0674 15.3715C-0.158183 13.0804 0.184483 10.7689 1.06545 8.64199C1.9465 6.51493 3.33945 4.63772 5.11916 3.17715C6.89866 1.71686 9.01085 0.718116 11.2686 0.268944ZM17.0977 25.6674C17.645 25.6675 18.0889 26.1113 18.0889 26.6586C18.0889 27.2059 17.645 27.6497 17.0977 27.6498C16.5503 27.6498 16.1065 27.206 16.1065 26.6586C16.1065 26.1112 16.5503 25.6674 17.0977 25.6674ZM14.1856 22.1986C14.6302 22.1986 14.991 22.5587 14.9912 23.0033C14.9912 23.4481 14.6303 23.809 14.1856 23.809C13.741 23.8088 13.3809 23.4479 13.3809 23.0033C13.3811 22.5589 13.7411 22.1989 14.1856 22.1986ZM6.42873 18.7748C6.7566 18.5277 7.22266 18.5934 7.46974 18.9213C8.18354 19.8684 9.09633 20.6505 10.1455 21.2113C10.5985 21.4534 11.0719 21.6508 11.5586 21.8031C11.9503 21.9257 12.1684 22.343 12.0459 22.7348C11.9233 23.1266 11.5061 23.3447 11.1143 23.2221C10.5391 23.0421 9.97962 22.808 9.44435 22.5219C8.2045 21.8591 7.12574 20.9351 6.28224 19.8158C6.03528 19.488 6.10105 19.0219 6.42873 18.7748ZM22.0528 15.8578C22.4632 15.8578 22.7967 16.1906 22.7969 16.601V17.5922H23.7881C24.1984 17.5924 24.5313 17.9259 24.5313 18.3363C24.531 18.7465 24.1983 19.0792 23.7881 19.0795H22.7969V20.0707C22.7967 20.4811 22.4632 20.8139 22.0528 20.8139C21.6425 20.8137 21.3097 20.481 21.3096 20.0707V19.0795H20.4424C20.032 19.0794 19.6995 18.7466 19.6992 18.3363C19.6992 17.9258 20.0319 17.5922 20.4424 17.5922H21.3096V16.601C21.3098 16.1908 21.6425 15.858 22.0528 15.8578ZM14.5576 18.2338C15.0024 18.2338 15.3633 18.5947 15.3633 19.0395C15.3631 19.4841 15.0023 19.8441 14.5576 19.8441C14.113 19.8441 13.7521 19.4841 13.752 19.0395C13.752 18.5947 14.1129 18.2338 14.5576 18.2338ZM5.0801 12.6371C5.49053 12.6372 5.82326 12.9698 5.82326 13.3803V14.3715H6.81447C7.225 14.3715 7.55763 14.7041 7.55763 15.1146C7.55762 15.5252 7.22499 15.8578 6.81447 15.8578H5.82326V16.849C5.82326 17.2595 5.49053 17.5921 5.0801 17.5922C4.66955 17.5922 4.33693 17.2596 4.33693 16.849V15.8578H3.46974C3.05921 15.8578 2.72562 15.5252 2.7256 15.1146C2.7256 14.7041 3.0592 14.3715 3.46974 14.3715H4.33693V13.3803C4.33693 12.9697 4.66955 12.6371 5.0801 12.6371ZM9.37013 5.51797C9.73042 5.32142 10.1812 5.45366 10.3779 5.81387C10.5747 6.1742 10.4424 6.62592 10.082 6.82265C9.63474 7.06686 9.20928 7.35348 8.81252 7.6791C7.77321 8.53213 6.95987 9.6283 6.44533 10.8705C6.28819 11.2496 5.85379 11.4297 5.47463 11.2728C5.09533 11.1157 4.91518 10.6805 5.07228 10.3012C5.68039 8.83322 6.64096 7.53775 7.86916 6.52969C8.3381 6.14484 8.84144 5.80659 9.37013 5.51797ZM13.876 2.60195C14.2865 2.60195 14.6201 2.93457 14.6201 3.34512V4.33633H15.6113C16.0217 4.33659 16.3545 4.6691 16.3545 5.07949C16.3545 5.48987 16.0217 5.82239 15.6113 5.82265H14.6201V6.81387C14.6201 7.22441 14.2865 7.55703 13.876 7.55703C13.4656 7.55683 13.1328 7.22429 13.1328 6.81387V5.82265H12.2656C11.8551 5.82261 11.5225 5.49 11.5225 5.07949C11.5225 4.66897 11.8551 4.33637 12.2656 4.33633H13.1328V3.34512C13.1328 2.93469 13.4656 2.60215 13.876 2.60195Z"
const INTEL_PATH =
    "M19.1367 8.60254C21.4215 7.35928 24.2788 8.40187 25.2266 10.8242C26.0758 12.9956 25.0497 15.4492 22.9072 16.3691L15.7764 19.4297C15.6649 19.4775 15.5511 19.519 15.4365 19.5576V20.543C15.4365 21.3812 14.9669 22.1104 14.2764 22.4805L20.6387 30.5127C20.9733 30.9352 20.902 31.5491 20.4795 31.8838C20.057 32.2182 19.443 32.147 19.1084 31.7246L13.4395 24.5674V30.248H14.04C14.579 30.2481 15.0155 30.6847 15.0156 31.2236C15.0156 31.7626 14.579 32.2001 14.04 32.2002H10.8867C10.3477 32.2002 9.91017 31.7626 9.91016 31.2236C9.91026 30.6847 10.3478 30.248 10.8867 30.248H11.4873V24.4775L5.48926 31.7402C5.14604 32.1555 4.53174 32.214 4.11621 31.8711C3.70062 31.5279 3.64122 30.9127 3.98438 30.4971L10.5322 22.5693C10.1282 22.4183 9.76115 22.1708 9.46777 21.8418L8.43262 20.6807L4.88965 22.3477C3.62485 22.9423 2.11545 22.4454 1.45117 21.2158C0.761391 19.9388 1.23499 18.3443 2.50977 17.6504L19.1367 8.60254ZM10.8887 19.7959C10.6957 19.7959 10.5034 19.8175 10.3164 19.8604L10.9248 20.543C11.0637 20.6986 11.2631 20.7871 11.4717 20.7871H13.2402C13.375 20.7871 13.4844 20.6777 13.4844 20.543V19.7959H10.8887ZM3.44336 19.3643C3.11329 19.5439 2.99036 19.9574 3.16895 20.2881C3.34101 20.6063 3.73216 20.735 4.05957 20.5811L8.96777 18.2734C9.56863 17.9909 10.2247 17.8438 10.8887 17.8438H13.9961C14.3435 17.8437 14.6876 17.7738 15.0068 17.6367L21.2734 14.9453L19.0283 11.0566C19.0024 11.0117 18.982 10.9649 18.9639 10.918L3.44336 19.3643ZM2.31738 10.0254C2.72165 10.0254 3.0498 10.3535 3.0498 10.7578V11.7334H4.02539C4.42966 11.7334 4.75781 12.0615 4.75781 12.4658C4.75759 12.8699 4.42953 13.1973 4.02539 13.1973H3.0498V14.1738C3.04957 14.5779 2.72151 14.9053 2.31738 14.9053C1.91336 14.9052 1.58618 14.5778 1.58594 14.1738V13.1973H0.731445C0.327383 13.1972 0.000217667 12.8699 0 12.4658C0 12.0616 0.327248 11.7335 0.731445 11.7334H1.58594V10.7578C1.58594 10.3536 1.91321 10.0255 2.31738 10.0254ZM23.4092 11.5352C22.9765 10.4291 21.8177 9.84988 20.7188 10.0801L22.9668 13.9746C23.5432 13.3286 23.7446 12.3929 23.4092 11.5352ZM10.248 5.6123C10.6522 5.61235 10.9794 5.93955 10.9795 6.34375V7.32031H11.9561C12.3603 7.32035 12.6874 7.64757 12.6875 8.05176C12.6875 8.456 12.3603 8.78414 11.9561 8.78418H10.9795V9.75977C10.9795 10.164 10.6523 10.4921 10.248 10.4922C9.84377 10.4922 9.51562 10.164 9.51562 9.75977V8.78418H8.66211C8.25784 8.78418 7.92969 8.45603 7.92969 8.05176C7.92975 7.64754 8.25788 7.32031 8.66211 7.32031H9.51562V6.34375C9.51568 5.93953 9.84381 5.6123 10.248 5.6123ZM18.0557 1.95215C18.4599 1.95215 18.7881 2.2803 18.7881 2.68457V3.66016H19.7637C20.1679 3.66016 20.4961 3.98831 20.4961 4.39258C20.4958 4.79664 20.1678 5.12402 19.7637 5.12402H18.7881V6.09961C18.7881 6.50388 18.4599 6.83203 18.0557 6.83203C17.6514 6.83199 17.3242 6.50385 17.3242 6.09961V5.12402H16.4697C16.0656 5.12401 15.7376 4.79663 15.7373 4.39258C15.7373 3.98832 16.0655 3.66017 16.4697 3.66016H17.3242V2.68457C17.3242 2.28033 17.6514 1.95219 18.0557 1.95215ZM3.90332 1.60742C4.30746 1.60742 4.63553 1.93478 4.63574 2.33887V3.31543H5.61133C6.01546 3.31543 6.34352 3.64279 6.34375 4.04688C6.34375 4.45115 6.0156 4.7793 5.61133 4.7793H4.63574V5.75488C4.63574 6.15916 4.30759 6.4873 3.90332 6.4873C3.49921 6.48711 3.17188 6.15904 3.17188 5.75488V4.7793H2.31738C1.91325 4.77913 1.58594 4.45105 1.58594 4.04688C1.58616 3.64289 1.91339 3.31559 2.31738 3.31543H3.17188V2.33887C3.17209 1.9349 3.49934 1.60761 3.90332 1.60742ZM10.3086 0C10.7466 0 11.1016 0.355007 11.1016 0.792969C11.1015 1.23085 10.7465 1.58594 10.3086 1.58594C9.87077 1.58584 9.51571 1.2308 9.51562 0.792969C9.51562 0.355066 9.87071 9.60379e-05 10.3086 0Z"
const NOTIFY_PATH =
    "M14.4248 0C18.796 5.93654e-05 22.182 0.98023 24.498 2.75684C26.8433 4.55597 28 7.10528 28 10V11.6406C27.9999 14.4061 26.9547 16.9608 24.7402 18.8066C22.543 20.6379 19.2917 21.6924 15.0078 21.6924H13.3105C11.5405 21.6924 9.87256 21.5201 8.35352 21.165C8.29765 21.181 8.20927 21.2135 8.07715 21.2734C7.76113 21.4168 7.42823 21.6037 6.91895 21.8594C5.97817 22.3316 4.68545 22.9033 3.18164 22.9541C2.38347 22.9808 1.85179 22.1597 2.17969 21.4463L2.40918 20.9512C2.64391 20.4454 2.88585 19.9129 3.0498 19.4277C3.14984 19.1316 3.19905 18.912 3.21191 18.7676C1.16875 17.0837 8.87503e-05 14.6859 0 11.6406V10C3.35413e-06 7.18418 1.0438 4.63633 3.28125 2.81348C5.49513 1.01 8.77228 7.20661e-05 13.0977 0H14.4248ZM13.0977 1.89844C9.04149 1.89851 6.24438 2.8473 4.47949 4.28516C2.7381 5.70392 1.89844 7.68218 1.89844 10V11.6406C1.89853 14.2066 2.87978 16.0905 4.5459 17.4053C5.06764 17.8173 5.12845 18.4307 5.11133 18.8125C5.09301 19.2206 4.97721 19.6528 4.84766 20.0361C4.76367 20.2846 4.66242 20.543 4.55566 20.7979C5.08696 20.6307 5.59186 20.4008 6.06738 20.1621C6.47161 19.9592 6.9397 19.7052 7.29297 19.5449C7.48097 19.4596 7.69009 19.3743 7.90234 19.3203C8.09385 19.2716 8.3586 19.2294 8.64551 19.2852L8.7041 19.2979L8.83301 19.3281C10.1754 19.6374 11.6795 19.7939 13.3105 19.7939H15.0078C18.9997 19.7939 21.7702 18.8116 23.5254 17.3486C25.2632 15.9001 26.1015 13.9027 26.1016 11.6406V10C26.1016 7.65522 25.1886 5.67872 23.3428 4.2627C21.4678 2.82447 18.5412 1.8985 14.4248 1.89844H13.0977ZM7 8.42383C7.39304 8.42383 7.71173 8.74275 7.71191 9.13574V10.085H8.66113C9.0542 10.085 9.37294 10.4038 9.37305 10.7969C9.37305 11.19 9.05427 11.5088 8.66113 11.5088H7.71191V12.458C7.71191 12.8512 7.39315 13.1699 7 13.1699C6.60689 13.1699 6.28809 12.8511 6.28809 12.458V11.5088H5.45801C5.06486 11.5088 4.74609 11.19 4.74609 10.7969C4.7462 10.4038 5.06492 10.085 5.45801 10.085H6.28809V9.13574C6.28827 8.74278 6.607 8.42388 7 8.42383ZM14.3564 8.42383C14.7493 8.42409 15.0672 8.74291 15.0674 9.13574V10.085H16.0166C16.4097 10.085 16.7284 10.4038 16.7285 10.7969C16.7285 11.19 16.4098 11.5088 16.0166 11.5088H15.0674V12.458C15.0674 12.851 14.7494 13.1697 14.3564 13.1699C13.9633 13.1699 13.6445 12.8512 13.6445 12.458V11.5088H12.8135C12.4204 11.5087 12.1016 11.19 12.1016 10.7969C12.1017 10.4039 12.4205 10.0851 12.8135 10.085H13.6445V9.13574C13.6447 8.74275 13.9634 8.42383 14.3564 8.42383ZM21.2373 8.42383C21.6303 8.42383 21.949 8.74275 21.9492 9.13574V10.085H22.8984C23.2915 10.085 23.6102 10.4038 23.6104 10.7969C23.6104 11.19 23.2915 11.5087 22.8984 11.5088H21.9492V12.458C21.9492 12.8512 21.6305 13.1699 21.2373 13.1699C20.8442 13.1699 20.5254 12.8511 20.5254 12.458V11.5088H19.6953C19.3022 11.5088 18.9834 11.19 18.9834 10.7969C18.9835 10.4038 19.3022 10.085 19.6953 10.085H20.5254V9.13574C20.5256 8.74276 20.8443 8.42384 21.2373 8.42383Z"

const PRODUCT_SPECS: Record<ProductId, ProductSpec> = {
    verify: {
        label: "Verify",
        unitSingular: "verification",
        unitPlural: "verifications",
        iconColor: "#003400",
        selectedGradientFrom: "color(display-p3 0.7781 1 0.416)",
        selectedGradientTo: "color(display-p3 0.5137 0.8667 0.0196)",
        selectedBorderFrom: "#64B100",
        selectedBorderTo: "#83DD05",
        selectedText: "#202f0a",
        selectedOuterShadow:
            "0 2.8px 15.4px 0 color(display-p3 0.2833 1 0 / 0.30)",
        selectedInnerShadow:
            "0 8.4px 11.2px 0 color(display-p3 0.941 1 0.4096 / 0.75) inset",
        iconViewBox: "0 0 29.8501 27.9998",
        iconPath: VERIFY_PATH,
        features: {
            payg: ["Code generation", "Basic fraud protection", "Observability", "Multichannel"],
            startup: ["Custom Sender ID", "Slack Support", "Advanced antifraud", "6 months data history"],
            enterprise: ["99.95 SLA", "Dedicated support", "Post-payment", "Unlimited data history"],
        },
    },
    auth: {
        label: "Auth",
        unitSingular: "authentication",
        unitPlural: "authentications",
        iconColor: "#452800",
        selectedGradientFrom: "color(display-p3 0.9668 0.7895 0.2575)",
        selectedGradientTo: "color(display-p3 1 0.9449 0.3387)",
        selectedBorderFrom: "#FFBF49",
        selectedBorderTo: "#FFC272",
        selectedText: "#322c0f",
        selectedOuterShadow:
            "0 5.6px 28px 0 color(display-p3 1 0.8945 0.0955 / 0.40)",
        selectedInnerShadow:
            "0 11.2px 11.2px 0 color(display-p3 0.9962 1 0.7722 / 0.82) inset",
        iconViewBox: "0 0 32.1994 25.2981",
        iconPath: AUTH_PATH,
        features: {
            payg: ["Hosted login", "OTP routing", "Basic templates", "Usage insights"],
            startup: ["Custom templates", "Priority routing", "Slack Support", "Device history"],
            enterprise: ["SAML support", "Dedicated deliverability", "Post-payment", "Unlimited auth logs"],
        },
    },
    watch: {
        label: "Watch",
        unitSingular: "signal",
        unitPlural: "signals",
        iconColor: "#000000",
        selectedGradientFrom: "color(display-p3 0.5096 0.3995 1)",
        selectedGradientTo: "color(display-p3 0.7022 0.517 1)",
        selectedBorderFrom: "#B995FF",
        selectedBorderTo: "#7667FF",
        selectedText: "#10044d",
        selectedOuterShadow:
            "0 5.6px 28px 0 color(display-p3 0.9894 0.3644 1 / 0.40)",
        selectedInnerShadow:
            "0 11.2px 11.2px 0 color(display-p3 1 0.5784 0.8735 / 0.50) inset",
        iconViewBox: "0 0 24.5313 27.9994",
        iconPath: WATCH_PATH,
        features: {
            payg: ["Realtime scoring", "Basic risk rules", "Dashboard insights", "CSV export"],
            startup: ["Custom risk rules", "Slack alerts", "Advanced antifraud", "6 months event history"],
            enterprise: ["99.95 SLA", "Dedicated analyst", "Post-payment", "Unlimited event history"],
        },
    },
    intel: {
        label: "Intel",
        unitSingular: "lookup",
        unitPlural: "lookups",
        iconColor: "#50041b",
        selectedGradientFrom: "color(display-p3 1 0.1765 0.4235)",
        selectedGradientTo: "color(display-p3 1 0.3581 0.4116)",
        selectedBorderFrom: "#D70041",
        selectedBorderTo: "#E60000",
        selectedText: "#50041b",
        selectedOuterShadow:
            "0 5.6px 28px 0 color(display-p3 1 0.2822 0.4975 / 0.40)",
        selectedInnerShadow:
            "0 11.2px 11.2px 0 color(display-p3 1 0.7206 0.8044 / 0.66) inset",
        iconViewBox: "0 0 25.5245 32.2002",
        iconPath: INTEL_PATH,
        features: {
            payg: ["Number intelligence", "Carrier checks", "Fraud labels", "Basic enrichment"],
            startup: ["Batch lookup", "Custom thresholds", "Slack Support", "6 months lookup history"],
            enterprise: ["Premium datasets", "Dedicated support", "Post-payment", "Unlimited lookup history"],
        },
    },
    notify: {
        label: "Notify",
        unitSingular: "notification",
        unitPlural: "notifications",
        iconColor: "#001848",
        selectedGradientFrom: "color(display-p3 0.0971 0.6539 1)",
        selectedGradientTo: "color(display-p3 0.2621 0.9631 1)",
        selectedBorderFrom: "#0DC3FF",
        selectedBorderTo: "#1CACFF",
        selectedText: "#04234a",
        selectedOuterShadow:
            "0 2.8px 25.2px 0 color(display-p3 0.2523 0.8629 1 / 0.71)",
        selectedInnerShadow:
            "0 11.2px 11.2px 0 color(display-p3 0.1596 1 0.902 / 0.66) inset",
        iconViewBox: "0 0 28 22.9547",
        iconPath: NOTIFY_PATH,
        features: {
            payg: ["Transactional messages", "Basic templates", "Delivery tracking", "Multichannel"],
            startup: ["Custom Sender ID", "Template review", "Slack Support", "6 months message history"],
            enterprise: ["99.95 SLA", "Dedicated support", "Post-payment", "Unlimited message history"],
        },
    },
}

const PLAN_COPY: Record<PlanId, { title: string; description: string }> = {
    payg: {
        title: "Pay As You Go",
        description: "Try prelude with no commitments.",
    },
    startup: {
        title: "Startup",
        description: "For scaling organizations.",
    },
    enterprise: {
        title: "Enterprise",
        description: "Tailored to your needs.",
    },
}

type WorkbookPricingRow = {
    paygUnit: number
    paygMonthly: number
    startupBaseRate: number
    startupPlanFee: number
    startupAvgUnit: number
    startupMonthly: number
    startupYearlyMonthly: number
}

type WorkbookPricingRows = Record<VolumeStepKey, WorkbookPricingRow>

const VERIFY_NOTIFY_WORKBOOK_ROWS: WorkbookPricingRows = {
    "2500": {
        paygUnit: 0.032,
        paygMonthly: 80,
        startupBaseRate: 0.03168872265,
        startupPlanFee: 50,
        startupAvgUnit: 0.052,
        startupMonthly: 130,
        startupYearlyMonthly: 115,
    },
    "5000": {
        paygUnit: 0.032,
        paygMonthly: 160,
        startupBaseRate: 0.03205527744,
        startupPlanFee: 50,
        startupAvgUnit: 0.042,
        startupMonthly: 210,
        startupYearlyMonthly: 190,
    },
    "10000": {
        paygUnit: 0.032,
        paygMonthly: 320,
        startupBaseRate: 0.03146472958,
        startupPlanFee: 50,
        startupAvgUnit: 0.036,
        startupMonthly: 360,
        startupYearlyMonthly: 320,
    },
    "20000": {
        paygUnit: 0.032,
        paygMonthly: 640,
        startupBaseRate: 0.02996940525,
        startupPlanFee: 50,
        startupAvgUnit: 0.0325,
        startupMonthly: 650,
        startupYearlyMonthly: 590,
    },
    "50000": {
        paygUnit: 0.032,
        paygMonthly: 1600,
        startupBaseRate: 0.02683277527,
        startupPlanFee: 50,
        startupAvgUnit: 0.0278,
        startupMonthly: 1390,
        startupYearlyMonthly: 1250,
    },
    "100000+": {
        paygUnit: 0.032,
        paygMonthly: 3200,
        startupBaseRate: 0.02683277527,
        startupPlanFee: 50,
        startupAvgUnit: 0.0245,
        startupMonthly: 2450,
        startupYearlyMonthly: 2200,
    },
}

const WATCH_WORKBOOK_ROWS: WorkbookPricingRows = {
    "2500": {
        paygUnit: 0.016,
        paygMonthly: 20,
        startupBaseRate: 0.03168872265,
        startupPlanFee: 50,
        startupAvgUnit: 0.026,
        startupMonthly: 65,
        startupYearlyMonthly: 60,
    },
    "5000": {
        paygUnit: 0.016,
        paygMonthly: 40,
        startupBaseRate: 0.03205527744,
        startupPlanFee: 50,
        startupAvgUnit: 0.021,
        startupMonthly: 105,
        startupYearlyMonthly: 95,
    },
    "10000": {
        paygUnit: 0.016,
        paygMonthly: 80,
        startupBaseRate: 0.03146472958,
        startupPlanFee: 50,
        startupAvgUnit: 0.018,
        startupMonthly: 180,
        startupYearlyMonthly: 160,
    },
    "20000": {
        paygUnit: 0.016,
        paygMonthly: 160,
        startupBaseRate: 0.02996940525,
        startupPlanFee: 50,
        startupAvgUnit: 0.016,
        startupMonthly: 320,
        startupYearlyMonthly: 290,
    },
    "50000": {
        paygUnit: 0.016,
        paygMonthly: 400,
        startupBaseRate: 0.02683277527,
        startupPlanFee: 50,
        startupAvgUnit: 0.014,
        startupMonthly: 700,
        startupYearlyMonthly: 630,
    },
    "100000+": {
        paygUnit: 0.016,
        paygMonthly: 800,
        startupBaseRate: 0.02383259416,
        startupPlanFee: 50,
        startupAvgUnit: 0.0122,
        startupMonthly: 1220,
        startupYearlyMonthly: 1100,
    },
}

function makePricingRows(rows: WorkbookPricingRows): ProductPricing {
    const makeBillingRows = (billing: BillingCycle): PricingByVolume =>
        VOLUME_STEPS.reduce((pricingRows, step) => {
            const row = rows[step.key]
            const startupTotal =
                billing === "yearly" ? row.startupYearlyMonthly : row.startupMonthly

            pricingRows[step.key] = {
                payg: {
                    planPrice: 0,
                    unitPrice: row.paygUnit,
                    averageUnitPrice: row.paygUnit,
                    detailLabel: `${formatPlanPrice(row.paygMonthly)}€/month at this volume`,
                    unitDecimals: 3,
                },
                startup: {
                    planPrice: startupTotal,
                    unitPrice: row.startupBaseRate,
                    averageUnitPrice:
                        billing === "yearly" ? startupTotal / step.value : row.startupAvgUnit,
                    baseFee: row.startupPlanFee,
                    unitDecimals: 4,
                },
                enterprise: {
                    planPrice: "custom",
                    displayLabel: "Custom",
                    detailLabel: "Talk to sales for committed volume pricing.",
                },
            }

            return pricingRows
        }, {} as PricingByVolume)

    return {
        monthly: makeBillingRows("monthly"),
        yearly: makeBillingRows("yearly"),
    }
}

const PRICING: PricingMatrix = {
    verify: makePricingRows(VERIFY_NOTIFY_WORKBOOK_ROWS),
    watch: makePricingRows(WATCH_WORKBOOK_ROWS),
    notify: makePricingRows(VERIFY_NOTIFY_WORKBOOK_ROWS),
}

function isUsagePricedProduct(productId: ProductId): productId is UsageProductId {
    return productId === "verify" || productId === "watch" || productId === "notify"
}

function getValidBilling(value: unknown): BillingCycle {
    return BILLING_CYCLES.includes(value as BillingCycle) ? (value as BillingCycle) : "monthly"
}

function getValidVolume(value: unknown): VolumeStepKey {
    const fallback = "10000"

    return VOLUME_STEPS.some((step) => step.key === value) ? (value as VolumeStepKey) : fallback
}

function getVolumeIndex(volumeKey: VolumeStepKey) {
    return Math.max(
        0,
        VOLUME_STEPS.findIndex((step) => step.key === volumeKey)
    )
}

function formatUnitPrice(value: number, decimals = 4) {
    return value.toFixed(decimals)
}

function formatPlanPrice(value: number) {
    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 0,
    }).format(value)
}

function formatBillingSuffix(_billing: BillingCycle) {
    return "/month"
}

type AnimatedNumberProps = {
    value: string
    numericValue: number
    className?: string
}

const NUMBER_ANIMATION_MS = 260

function getCommonPrefixLength(a: string, b: string) {
    const max = Math.min(a.length, b.length)
    let i = 0
    while (i < max && a[i] === b[i]) i++
    return i
}

function AnimatedNumber({ value, numericValue, className = "" }: AnimatedNumberProps) {
    const valueRef = React.useRef(value)
    const numericValueRef = React.useRef(numericValue)
    const revisionRef = React.useRef(0)
    const [display, setDisplay] = React.useState<{
        prefix: string
        currentSuffix: string
        previousSuffix: string | null
        direction: AnimatedNumberDirection
        revision: number
    }>(() => ({
        prefix: value,
        currentSuffix: "",
        previousSuffix: null,
        direction: "up",
        revision: 0,
    }))

    React.useEffect(() => {
        const previousValue = valueRef.current
        const previousNumericValue = numericValueRef.current

        if (value === previousValue) {
            numericValueRef.current = numericValue
            return
        }

        valueRef.current = value
        numericValueRef.current = numericValue

        if (numericValue === previousNumericValue) {
            setDisplay((currentDisplay) => ({
                ...currentDisplay,
                prefix: value,
                currentSuffix: "",
                previousSuffix: null,
            }))
            return
        }

        const commonLength = getCommonPrefixLength(previousValue, value)
        const prefix = value.slice(0, commonLength)
        const currentSuffix = value.slice(commonLength)
        const previousSuffix = previousValue.slice(commonLength)

        const nextRevision = revisionRef.current + 1
        const direction: AnimatedNumberDirection =
            numericValue > previousNumericValue ? "up" : "down"

        revisionRef.current = nextRevision
        setDisplay({
            prefix,
            currentSuffix,
            previousSuffix,
            direction,
            revision: nextRevision,
        })

        const timeout = window.setTimeout(() => {
            setDisplay((currentDisplay) =>
                currentDisplay.revision === nextRevision
                    ? {
                          ...currentDisplay,
                          prefix: value,
                          currentSuffix: "",
                          previousSuffix: null,
                      }
                    : currentDisplay
            )
        }, NUMBER_ANIMATION_MS)

        return () => window.clearTimeout(timeout)
    }, [numericValue, value])

    const isAnimating = display.previousSuffix !== null

    return (
        <span
            className={`pc-animated-number${className ? ` ${className}` : ""}`}
            data-direction={display.direction}
        >
            {display.prefix ? (
                <span className="pc-animated-number-prefix">{display.prefix}</span>
            ) : null}
            <span className="pc-animated-number-suffix">
                {isAnimating ? (
                    <span
                        aria-hidden="true"
                        className="pc-animated-number-value is-leaving"
                        key={`previous-${display.revision}`}
                    >
                        {display.previousSuffix}
                    </span>
                ) : null}
                <span
                    className={`pc-animated-number-value${
                        isAnimating ? " is-entering" : ""
                    }`}
                    key={`current-${display.revision}`}
                >
                    {display.currentSuffix}
                </span>
            </span>
        </span>
    )
}

function ProductIcon({
    product,
    active,
}: {
    product: ProductId
    active: boolean
}) {
    const spec = PRODUCT_SPECS[product]
    const color = active ? spec.selectedText : "#000000"

    return (
        <svg
            aria-hidden="true"
            className="pc-product-icon"
            viewBox={spec.iconViewBox}
            focusable="false"
        >
            <path d={spec.iconPath} fill={color} />
        </svg>
    )
}

function CheckIcon() {
    return (
        <svg
            aria-hidden="true"
            className="pc-check-icon"
            viewBox="0 0 13.0039 9.50189"
            focusable="false"
        >
            <path
                d="M12.7826 1.2813L4.78255 9.2813C4.71287 9.35122 4.63008 9.4067 4.53891 9.44455C4.44775 9.48241 4.35001 9.50189 4.2513 9.50189C4.15259 9.50189 4.05485 9.48241 3.96369 9.44455C3.87252 9.4067 3.78973 9.35122 3.72005 9.2813L0.220051 5.7813C0.150286 5.71154 0.0949458 5.62871 0.0571893 5.53756C0.0194329 5.44641 1.03958e-09 5.34871 0 5.25005C-1.03958e-09 5.15139 0.0194329 5.05369 0.0571893 4.96254C0.0949458 4.87139 0.150286 4.78857 0.220051 4.7188C0.289816 4.64904 0.372638 4.5937 0.46379 4.55594C0.554942 4.51818 0.652639 4.49875 0.751301 4.49875C0.849963 4.49875 0.947659 4.51818 1.03881 4.55594C1.12996 4.5937 1.21279 4.64904 1.28255 4.7188L4.25193 7.68818L11.7213 0.220051C11.8622 0.0791546 12.0533 0 12.2526 0C12.4518 0 12.6429 0.0791546 12.7838 0.220051C12.9247 0.360947 13.0039 0.552044 13.0039 0.751301C13.0039 0.950558 12.9247 1.14165 12.7838 1.28255L12.7826 1.2813Z"
                fill="currentColor"
            />
        </svg>
    )
}

function DecorativeRow({ className = "" }: { className?: string }) {
    return (
        <div className={`pc-deco-row ${className}`} aria-hidden="true">
            {Array.from({ length: 24 }, (_, index) => (
                <div className="pc-grid-cell" key={index} />
            ))}
        </div>
    )
}

function PickerEdge() {
    return (
        <div className="pc-picker-edge" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
                <div className="pc-grid-cell" key={index} />
            ))}
        </div>
    )
}

function SideStack() {
    return (
        <div className="pc-side-stack" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
                <div className="pc-grid-cell" key={index} />
            ))}
        </div>
    )
}

type PlanCardProps = {
    card: PricingCardConfig
    CtaComponent: CtaComponent
}

function PlanCard({ card, CtaComponent }: PlanCardProps) {
    const link = card.ctaLink || "#"

    return (
        <article className={`pc-card pc-card-${card.kind}`}>
            {card.highlighted ? <div className="pc-popular-badge">Popular</div> : null}
            <div className="pc-card-main">
                <header className="pc-card-header">
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                </header>

                <div className="pc-price-block">
                    {card.price.type === "custom" ? (
                        <>
                            <div className="pc-price-line">
                                <strong>{card.price.label}</strong>
                            </div>
                            {card.price.detail ? (
                                <div className="pc-unit-line">
                                    <em>{card.price.detail}</em>
                                </div>
                            ) : null}
                        </>
                    ) : card.price.type === "unit" ? (
                        <>
                            <div className="pc-price-line">
                                <strong>
                                    <AnimatedNumber
                                        numericValue={card.price.unitPrice}
                                        value={formatUnitPrice(
                                            card.price.unitPrice,
                                            card.price.unitDecimals
                                        )}
                                    />
                                    €
                                </strong>
                                <em>/{card.price.unitLabel}</em>
                            </div>
                            {card.price.detail ? (
                                <div className="pc-unit-line">
                                    <span>{card.price.detail}</span>
                                </div>
                            ) : null}
                        </>
                    ) : (
                        <>
                            <div className="pc-price-line">
                                <strong>
                                    <AnimatedNumber
                                        numericValue={card.price.planPrice}
                                        value={formatPlanPrice(card.price.planPrice)}
                                    />
                                    €
                                </strong>
                                <em>{formatBillingSuffix(card.price.billing)}</em>
                            </div>
                            {typeof card.price.averageUnitPrice === "number" ? (
                                <div className="pc-unit-line">
                                    <span>
                                        <AnimatedNumber
                                            numericValue={card.price.averageUnitPrice}
                                            value={formatUnitPrice(card.price.averageUnitPrice, 4)}
                                        />
                                        €
                                    </span>
                                    <em>avg /{card.price.unitLabel}</em>
                                </div>
                            ) : typeof card.price.unitPrice === "number" ? (
                                <div className="pc-unit-line">
                                    <span>
                                        <AnimatedNumber
                                            numericValue={card.price.unitPrice}
                                            value={formatUnitPrice(
                                                card.price.unitPrice,
                                                card.price.unitDecimals
                                            )}
                                        />
                                        €
                                    </span>
                                    <em>/{card.price.unitLabel}</em>
                                    {typeof card.price.baseFee === "number" ? (
                                        <>
                                            <span className="pc-plus">+</span>
                                            <span>
                                                <AnimatedNumber
                                                    numericValue={card.price.baseFee}
                                                    value={formatPlanPrice(card.price.baseFee)}
                                                />
                                                €
                                            </span>
                                            <em>{formatBillingSuffix(card.price.billing)}</em>
                                        </>
                                    ) : null}
                                </div>
                            ) : null}
                            {typeof card.price.unitPrice === "number" &&
                            typeof card.price.baseFee === "number" ? (
                                <div className="pc-average-line">
                                    <span>
                                        Base{" "}
                                        <AnimatedNumber
                                            numericValue={card.price.unitPrice}
                                            value={formatUnitPrice(
                                                card.price.unitPrice,
                                                card.price.unitDecimals
                                            )}
                                        />
                                        €/{card.price.unitLabel} +{" "}
                                        <AnimatedNumber
                                            numericValue={card.price.baseFee}
                                            value={formatPlanPrice(card.price.baseFee)}
                                        />
                                        € plan fee
                                    </span>
                                </div>
                            ) : null}
                        </>
                    )}

                    {card.message ? (
                        <div className="pc-message-copy">
                            <p>{card.message.text}</p>
                            {card.message.linkText ? (
                                <a href={card.message.link || link}>{card.message.linkText}</a>
                            ) : null}
                        </div>
                    ) : null}
                </div>

                <ul className="pc-feature-list" aria-label={`${card.title} features`}>
                    {card.features.map((feature) => (
                        <li key={feature}>
                            <CheckIcon />
                            <span>{feature}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <footer className="pc-card-footer">
                <div className="pc-native-cta">
                    <CtaComponent
                        title={card.ctaLabel}
                        icon={card.ctaIcon}
                        link={link}
                        {...(card.ctaColor ? { color: card.ctaColor } : {})}
                        {...(card.ctaTextColor ? { textColor: card.ctaTextColor } : {})}
                    />
                </div>
            </footer>
        </article>
    )
}

function buildUsagePricingCards({
    billing,
    product,
    pricing,
    paygCtaLabel,
    paygCtaIcon,
    paygCtaLink,
    paygCtaColor,
    paygCtaTextColor,
    startupCtaLabel,
    startupCtaIcon,
    startupCtaLink,
    startupCtaColor,
    startupCtaTextColor,
    enterpriseCtaLabel,
    enterpriseCtaIcon,
    enterpriseCtaLink,
    enterpriseCtaColor,
    enterpriseCtaTextColor,
    volumeKey,
}: {
    billing: BillingCycle
    product: ProductSpec
    pricing: PricingByPlan
    paygCtaLabel: string
    paygCtaIcon: string
    paygCtaLink: string
    paygCtaColor: string
    paygCtaTextColor: string
    startupCtaLabel: string
    startupCtaIcon: string
    startupCtaLink: string
    startupCtaColor: string
    startupCtaTextColor: string
    enterpriseCtaLabel: string
    enterpriseCtaIcon: string
    enterpriseCtaLink: string
    enterpriseCtaColor: string
    enterpriseCtaTextColor: string
    volumeKey: VolumeStepKey
}): PricingCardConfig[] {
    const enterpriseRow = pricing.enterprise
    const enterpriseCard: PricingCardConfig = {
        kind: "enterprise",
        title: PLAN_COPY.enterprise.title,
        description: PLAN_COPY.enterprise.description,
        price: {
            type: "custom",
            label: enterpriseRow.displayLabel || "Custom",
            detail: enterpriseRow.detailLabel,
        },
        features: product.features.enterprise,
        ctaLabel: enterpriseCtaLabel,
        ctaIcon: enterpriseCtaIcon,
        ctaLink: enterpriseCtaLink,
        ctaColor: enterpriseCtaColor,
        ctaTextColor: enterpriseCtaTextColor,
        message: {
            text: "Messages sold separately at cost",
            linkText: "See message costs →",
        },
    }

    if (volumeKey === "100000+") return [enterpriseCard]

    const paygRow = pricing.payg
    const startupRow = pricing.startup

    return [
        {
            kind: "payg",
            title: PLAN_COPY.payg.title,
            description: PLAN_COPY.payg.description,
            price: {
                type: "unit",
                unitPrice: paygRow.unitPrice || 0,
                unitDecimals: paygRow.unitDecimals,
                unitLabel: product.unitSingular,
                detail: paygRow.detailLabel,
            },
            features: product.features.payg,
            ctaLabel: paygCtaLabel,
            ctaIcon: paygCtaIcon,
            ctaLink: paygCtaLink,
            ctaColor: paygCtaColor,
            ctaTextColor: paygCtaTextColor,
            message: {
                text: "Messages sold separately at cost",
                linkText: "See message costs →",
            },
        },
        {
            kind: "startup",
            title: PLAN_COPY.startup.title,
            description: PLAN_COPY.startup.description,
            price: {
                type: "plan",
                planPrice:
                    typeof startupRow.planPrice === "number" ? startupRow.planPrice : 0,
                billing,
                unitPrice: startupRow.unitPrice,
                averageUnitPrice: startupRow.averageUnitPrice,
                unitDecimals: startupRow.unitDecimals,
                baseFee: startupRow.baseFee,
                unitLabel: product.unitSingular,
            },
            features: product.features.startup,
            ctaLabel: startupCtaLabel,
            ctaIcon: startupCtaIcon,
            ctaLink: startupCtaLink,
            ctaColor: startupCtaColor,
            ctaTextColor: startupCtaTextColor,
            highlighted: true,
            message: {
                text: "Messages sold separately at cost",
                linkText: "See message costs →",
            },
        },
        enterpriseCard,
    ]
}

function buildSpecialPricingCards({
    productId,
    product,
    startupCtaLabel,
    startupCtaIcon,
    startupCtaLink,
    startupCtaColor,
    startupCtaTextColor,
    enterpriseCtaLabel,
    enterpriseCtaIcon,
    enterpriseCtaLink,
    enterpriseCtaColor,
    enterpriseCtaTextColor,
}: {
    productId: ProductId
    product: ProductSpec
    startupCtaLabel: string
    startupCtaIcon: string
    startupCtaLink: string
    startupCtaColor: string
    startupCtaTextColor: string
    enterpriseCtaLabel: string
    enterpriseCtaIcon: string
    enterpriseCtaLink: string
    enterpriseCtaColor: string
    enterpriseCtaTextColor: string
}): PricingCardConfig[] {
    if (productId === "auth") {
        return [
            {
                kind: "default",
                title: "Default",
                description: "Self-serve Auth for teams starting with a fixed MAU bundle.",
                price: {
                    type: "plan",
                    planPrice: 100,
                    billing: "monthly",
                    unitLabel: "MAU",
                },
                features: [
                    "50k MAU included",
                    "Hosted login",
                    "OTP routing",
                    "Higher volumes through sales",
                ],
                ctaLabel: startupCtaLabel,
                ctaIcon: startupCtaIcon,
                ctaLink: startupCtaLink,
                ctaColor: startupCtaColor,
                ctaTextColor: startupCtaTextColor,
                message: {
                    text: "One default self-serve plan. Larger Auth packages are handled by sales.",
                },
            },
        ]
    }

    return [
        {
            kind: "no-price",
            title: "Custom",
            description: "Intel self-serve pricing is not published yet.",
            price: {
                type: "custom",
                label: "Contact us",
                detail: "Talk to sales for Intel pricing.",
            },
            features: product.features.enterprise,
            ctaLabel: enterpriseCtaLabel,
            ctaIcon: enterpriseCtaIcon,
            ctaLink: enterpriseCtaLink,
            ctaColor: enterpriseCtaColor,
            ctaTextColor: enterpriseCtaTextColor,
            message: {
                text: "We do not show Intel prices in the calculator.",
            },
        },
    ]
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1080
 * @framerIntrinsicHeight 970
 */
export default function PricingCalculator(props: PricingCalculatorProps) {
    const {
        defaultProduct = DEFAULT_PRODUCT_ID,
        defaultBilling = "monthly",
        defaultVolumeStep = "10000",
        yearlyDiscountLabel = "-10%",
        paygCtaLabel = "Start For Free",
        paygCtaIcon = "lightning",
        paygCtaLink = "",
        paygCtaColor = "",
        paygCtaTextColor = "",
        startupCtaLabel = "Start Free Trial",
        startupCtaIcon = "lightning",
        startupCtaLink = "",
        startupCtaColor = "",
        startupCtaTextColor = "",
        enterpriseCtaLabel = "Contact Sales",
        enterpriseCtaIcon = "lightning",
        enterpriseCtaLink = "",
        enterpriseCtaColor = "",
        enterpriseCtaTextColor = "",
        ctaButtonModuleUrl = DEFAULT_CTA_MODULE_URL,
        backgroundColor = "#ffffff",
        gridLineColor = "#e8e8ec",
        accentColor = "#baf300",
        textColor = "#1c2024",
        mutedTextColor = "#60646c",
        style,
    } = props
    const [store, setStore] = usePricingCalculatorStore()
    const [billing, setBilling] = React.useState<BillingCycle>(() =>
        getValidBilling(defaultBilling)
    )
    const [volumeKey, setVolumeKey] = React.useState<VolumeStepKey>(() =>
        getValidVolume(defaultVolumeStep)
    )

    React.useEffect(() => {
        setStore({ productId: getValidProduct(defaultProduct) })
    }, [defaultProduct])

    React.useEffect(() => {
        setStore({
            ctaByPlan: {
                payg: {
                    label: paygCtaLabel,
                    icon: paygCtaIcon,
                    link: paygCtaLink,
                    color: paygCtaColor,
                    textColor: paygCtaTextColor,
                },
                startup: {
                    label: startupCtaLabel,
                    icon: startupCtaIcon,
                    link: startupCtaLink,
                    color: startupCtaColor,
                    textColor: startupCtaTextColor,
                },
                enterprise: {
                    label: enterpriseCtaLabel,
                    icon: enterpriseCtaIcon,
                    link: enterpriseCtaLink,
                    color: enterpriseCtaColor,
                    textColor: enterpriseCtaTextColor,
                },
            },
            ctaModuleUrl: ctaButtonModuleUrl,
        })
    }, [
        paygCtaLabel,
        paygCtaIcon,
        paygCtaLink,
        paygCtaColor,
        paygCtaTextColor,
        startupCtaLabel,
        startupCtaIcon,
        startupCtaLink,
        startupCtaColor,
        startupCtaTextColor,
        enterpriseCtaLabel,
        enterpriseCtaIcon,
        enterpriseCtaLink,
        enterpriseCtaColor,
        enterpriseCtaTextColor,
        ctaButtonModuleUrl,
    ])

    React.useEffect(() => {
        setBilling(getValidBilling(defaultBilling))
    }, [defaultBilling])

    React.useEffect(() => {
        setVolumeKey(getValidVolume(defaultVolumeStep))
    }, [defaultVolumeStep])

    const productId = getValidProduct(store.productId)
    const product = PRODUCT_SPECS[productId]
    const volumeIndex = getVolumeIndex(volumeKey)
    const volume = VOLUME_STEPS[volumeIndex]
    const hasUsagePricing = isUsagePricedProduct(productId)
    const pricing = hasUsagePricing ? PRICING[productId][billing][volume.key] : null
    const progress = VOLUME_STEPS.length > 1 ? volumeIndex / (VOLUME_STEPS.length - 1) : 0
    const CtaComponent = useCtaComponent(ctaButtonModuleUrl)
    const pricingCards = pricing
        ? buildUsagePricingCards({
              billing,
              product,
              pricing,
              paygCtaLabel,
              paygCtaIcon,
              paygCtaLink,
              paygCtaColor,
              paygCtaTextColor,
              startupCtaLabel,
              startupCtaIcon,
              startupCtaLink,
              startupCtaColor,
              startupCtaTextColor,
              enterpriseCtaLabel,
              enterpriseCtaIcon,
              enterpriseCtaLink,
              enterpriseCtaColor,
              enterpriseCtaTextColor,
              volumeKey: volume.key,
          })
        : buildSpecialPricingCards({
              productId,
              product,
              startupCtaLabel,
              startupCtaIcon,
              startupCtaLink,
              startupCtaColor,
              startupCtaTextColor,
              enterpriseCtaLabel,
              enterpriseCtaIcon,
              enterpriseCtaLink,
              enterpriseCtaColor,
              enterpriseCtaTextColor,
          })
    const rootStyle = {
        "--pc-bg": backgroundColor,
        "--pc-grid": gridLineColor,
        "--pc-accent": accentColor,
        "--pc-text": textColor,
        "--pc-muted": mutedTextColor,
        ...style,
    } as React.CSSProperties

    return (
        <section className="pc-root" style={rootStyle}>
            <style>{componentStyles}</style>
            <div className="pc-shell">
                <div className="pc-picker-row">
                    <PickerEdge />
                    <div className="pc-product-strip" role="tablist" aria-label="Products">
                        {PRODUCT_IDS.map((id) => {
                            const spec = PRODUCT_SPECS[id]
                            const active = id === productId

                            return (
                                <div
                                    className={`pc-product-item ${active ? "is-active" : ""}`}
                                    key={id}
                                    style={
                                        {
                                            "--pc-product-from": spec.selectedGradientFrom,
                                            "--pc-product-to": spec.selectedGradientTo,
                                            "--pc-product-border-from": spec.selectedBorderFrom,
                                            "--pc-product-border-to": spec.selectedBorderTo,
                                            "--pc-product-text": spec.selectedText,
                                            "--pc-product-outer-shadow": spec.selectedOuterShadow,
                                            "--pc-product-inner-shadow": spec.selectedInnerShadow,
                                        } as React.CSSProperties
                                    }
                                >
                                    <button
                                        aria-selected={active}
                                        className="pc-product-button"
                                        onClick={() => setStore({ productId: id })}
                                        role="tab"
                                        type="button"
                                    >
                                        <ProductIcon active={active} product={id} />
                                        <span>{spec.label}</span>
                                    </button>
                                    <div
                                        aria-hidden="true"
                                        className="pc-product-lip"
                                    />
                                </div>
                            )
                        })}
                    </div>
                    <PickerEdge />
                </div>

                <DecorativeRow className="pc-under-picker" />

                {hasUsagePricing ? (
                    <div className="pc-slider-row">
                        <SideStack />
                        <div className="pc-slider-panel">
                            <div className="pc-slider-head">
                                <div className="pc-volume-label">
                                    <strong>{volume.label}</strong>
                                    <span>{product.unitPlural}</span>
                                </div>
                                <div className="pc-billing-toggle" role="group" aria-label="Billing cycle">
                                    {BILLING_CYCLES.map((cycle) => (
                                        <button
                                            className={billing === cycle ? "is-active" : ""}
                                            key={cycle}
                                            onClick={() => setBilling(cycle)}
                                            type="button"
                                        >
                                            <span>{cycle === "monthly" ? "Monthly" : "Yearly"}</span>
                                            {cycle === "yearly" ? (
                                                <em>{yearlyDiscountLabel}</em>
                                            ) : null}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div
                                className="pc-range-shell"
                                style={{
                                    "--pc-progress": `${progress * 100}%`,
                                    "--pc-thumb": `${progress * 100}%`,
                                } as React.CSSProperties}
                            >
                                <div className="pc-range-track" aria-hidden="true">
                                    <div className="pc-range-fill" />
                                    <div className="pc-range-thumb" />
                                </div>
                                <input
                                    aria-label={`Volume: ${volume.label} ${product.unitPlural}`}
                                    aria-valuetext={`${volume.label} ${product.unitPlural}`}
                                    className="pc-range-input"
                                    max={VOLUME_STEPS.length - 1}
                                    min={0}
                                    onChange={(event) => {
                                        const nextIndex = Number(event.currentTarget.value)
                                        const nextStep = VOLUME_STEPS[nextIndex] || VOLUME_STEPS[0]
                                        setVolumeKey(nextStep.key)
                                    }}
                                    step={1}
                                    type="range"
                                    value={volumeIndex}
                                />
                                <div className="pc-range-ticks" aria-hidden="true">
                                    {VOLUME_STEPS.map((step, index) => {
                                        const tickPosition =
                                            VOLUME_STEPS.length > 1
                                                ? `${(index / (VOLUME_STEPS.length - 1)) * 100}%`
                                                : "0%"

                                        return (
                                            <button
                                                key={step.key}
                                                onClick={() => setVolumeKey(step.key)}
                                                style={
                                                    {
                                                        "--pc-tick-position": tickPosition,
                                                    } as React.CSSProperties
                                                }
                                                tabIndex={-1}
                                                type="button"
                                            />
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                        <SideStack />
                    </div>
                ) : null}

                <DecorativeRow className="pc-card-spacer" />

                <div className={`pc-pricing-row ${pricingCards.length === 1 ? "is-single" : ""}`}>
                    {pricingCards.map((card) => (
                        <PlanCard
                            CtaComponent={CtaComponent}
                            card={card}
                            key={card.kind}
                        />
                    ))}
                </div>
            </div>
        </section>
    )
}

PricingCalculator.defaultProps = {
    defaultProduct: "verify",
    defaultBilling: "monthly",
    defaultVolumeStep: "10000",
    yearlyDiscountLabel: "-10%",
    paygCtaLabel: "Start For Free",
    paygCtaIcon: "lightning",
    paygCtaLink: "",
    paygCtaColor: "",
    paygCtaTextColor: "",
    startupCtaLabel: "Start Free Trial",
    startupCtaIcon: "lightning",
    startupCtaLink: "",
    startupCtaColor: "",
    startupCtaTextColor: "",
    enterpriseCtaLabel: "Contact Sales",
    enterpriseCtaIcon: "lightning",
    enterpriseCtaLink: "",
    enterpriseCtaColor: "",
    enterpriseCtaTextColor: "",
    ctaButtonModuleUrl: DEFAULT_CTA_MODULE_URL,
    backgroundColor: "#ffffff",
    gridLineColor: "#e8e8ec",
    accentColor: "#baf300",
    textColor: "#1c2024",
    mutedTextColor: "#60646c",
}

addPropertyControls(PricingCalculator, {
    defaultProduct: {
        title: "Product",
        type: ControlType.Enum,
        options: PRODUCT_IDS,
        optionTitles: PRODUCT_IDS.map((id) => PRODUCT_SPECS[id].label),
        defaultValue: "verify",
        displaySegmentedControl: true,
    },
    defaultBilling: {
        title: "Billing",
        type: ControlType.Enum,
        options: BILLING_CYCLES,
        optionTitles: ["Monthly", "Yearly"],
        defaultValue: "monthly",
        displaySegmentedControl: true,
    },
    defaultVolumeStep: {
        title: "Volume",
        type: ControlType.Enum,
        options: VOLUME_STEPS.map((step) => step.key),
        optionTitles: VOLUME_STEPS.map((step) => step.label),
        defaultValue: "10000",
    },
    yearlyDiscountLabel: {
        title: "Yearly Badge",
        type: ControlType.String,
        defaultValue: "-10%",
    },
    paygCtaLabel: {
        title: "PAYG Title",
        type: ControlType.String,
        defaultValue: "Start For Free",
    },
    paygCtaIcon: {
        title: "PAYG Icon",
        type: ControlType.String,
        defaultValue: "lightning",
    },
    paygCtaLink: {
        title: "PAYG Link",
        type: ControlType.Link,
    },
    paygCtaColor: {
        title: "PAYG Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    paygCtaTextColor: {
        title: "PAYG Text Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    startupCtaLabel: {
        title: "Startup Title",
        type: ControlType.String,
        defaultValue: "Start Free Trial",
    },
    startupCtaIcon: {
        title: "Startup Icon",
        type: ControlType.String,
        defaultValue: "lightning",
    },
    startupCtaLink: {
        title: "Startup Link",
        type: ControlType.Link,
    },
    startupCtaColor: {
        title: "Startup Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    startupCtaTextColor: {
        title: "Startup Text Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    enterpriseCtaLabel: {
        title: "Enterprise Title",
        type: ControlType.String,
        defaultValue: "Contact Sales",
    },
    enterpriseCtaIcon: {
        title: "Enterprise Icon",
        type: ControlType.String,
        defaultValue: "lightning",
    },
    enterpriseCtaLink: {
        title: "Enterprise Link",
        type: ControlType.Link,
    },
    enterpriseCtaColor: {
        title: "Enterprise Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    enterpriseCtaTextColor: {
        title: "Enterprise Text Color",
        type: ControlType.Color,
        defaultValue: "",
    },
    ctaButtonModuleUrl: {
        title: "CTA Module URL",
        type: ControlType.String,
        defaultValue: DEFAULT_CTA_MODULE_URL,
        description:
            "Framer module URL of the CTA button component (Assets › right-click › Copy URL). Must accept Title, Icon, and Link props. Leave default for BigButton.",
    },
    backgroundColor: {
        title: "Background",
        type: ControlType.Color,
        defaultValue: "#ffffff",
    },
    gridLineColor: {
        title: "Grid Line",
        type: ControlType.Color,
        defaultValue: "#e8e8ec",
    },
    accentColor: {
        title: "Accent",
        type: ControlType.Color,
        defaultValue: "#baf300",
    },
    textColor: {
        title: "Text",
        type: ControlType.Color,
        defaultValue: "#1c2024",
    },
    mutedTextColor: {
        title: "Muted Text",
        type: ControlType.Color,
        defaultValue: "#60646c",
    },
})

const componentStyles = `
.pc-root {
    --pc-surface: #ffffff;
    --pc-soft-surface: #f9f9fb;
    --pc-shadow-line: rgba(28, 32, 36, 0.2);
    --pc-accent-light: #dcff69;
    --pc-accent-dark: #003400;
    background: var(--pc-bg);
    color: var(--pc-text);
    font-family: Inter, Geist, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    width: 100%;
    min-width: 0;
    overflow: visible;
}

.pc-root *,
.pc-root *::before,
.pc-root *::after {
    box-sizing: border-box;
}

.pc-root button,
.pc-root a {
    -webkit-tap-highlight-color: transparent;
}

.pc-root button {
    font: inherit;
}

.pc-animated-number {
    display: inline-flex;
    align-items: baseline;
    font-variant-numeric: tabular-nums;
    line-height: inherit;
    vertical-align: baseline;
}

.pc-animated-number-prefix {
    display: inline-block;
    line-height: inherit;
}

.pc-animated-number-suffix {
    display: inline-grid;
    grid-template-areas: "number";
    line-height: inherit;
    overflow: hidden;
    position: relative;
}

.pc-animated-number-value {
    display: inline-block;
    grid-area: number;
    line-height: inherit;
    transform: translateY(0);
    will-change: transform, opacity;
}

.pc-animated-number[data-direction="up"] {
    --pc-number-enter-y: 0.55em;
    --pc-number-exit-y: -0.55em;
}

.pc-animated-number[data-direction="down"] {
    --pc-number-enter-y: -0.55em;
    --pc-number-exit-y: 0.55em;
}

.pc-animated-number-value.is-entering {
    animation: pc-number-enter 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.pc-animated-number-value.is-leaving {
    animation: pc-number-exit 260ms cubic-bezier(0.4, 0, 0.2, 1) both;
    pointer-events: none;
}

@keyframes pc-number-enter {
    0% {
        opacity: 0;
        transform: translateY(var(--pc-number-enter-y));
    }

    60% {
        opacity: 1;
    }

    100% {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes pc-number-exit {
    0% {
        opacity: 1;
        transform: translateY(0);
    }

    100% {
        opacity: 0;
        transform: translateY(var(--pc-number-exit-y));
    }
}

.pc-shell {
    width: 100%;
    min-width: 0;
}

.pc-deco-row,
.pc-picker-row,
.pc-slider-row {
    display: grid;
    grid-template-columns: repeat(24, minmax(0, 1fr));
    width: 100%;
}

.pc-grid-cell {
    aspect-ratio: 1 / 1;
    background: transparent;
    box-shadow: inset 0 0 0 0.5px var(--pc-grid);
    min-width: 0;
}

.pc-picker-row {
    align-items: stretch;
    isolation: isolate;
    position: relative;
    z-index: 3;
}

.pc-picker-edge {
    display: grid;
    grid-column: span 2;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-width: 0;
}

.pc-product-strip {
    align-items: stretch;
    background: #80838d;
    display: flex;
    gap: 1px;
    grid-column: 3 / span 20;
    min-height: 88px;
    min-width: 0;
    padding: 0 1px;
}

.pc-product-item {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    isolation: isolate;
    min-width: 0;
    position: relative;
}

.pc-product-button {
    align-items: center;
    background: #fafafa;
    border: 1px solid transparent;
    border-radius: 2px;
    box-shadow: inset 0 -1px 0 #ffffff, inset 0 1px 0 #ffffff;
    color: var(--pc-text);
    cursor: pointer;
    display: flex;
    flex: 1 0 0;
    gap: 16px;
    height: auto;
    justify-content: center;
    margin-bottom: -2px;
    min-height: 0;
    overflow: hidden;
    padding: 8px 12px;
    position: relative;
    width: 100%;
    z-index: 2;
}

.pc-product-button::before,
.pc-product-button::after {
    border-radius: inherit;
    content: "";
    inset: 0;
    pointer-events: none;
    position: absolute;
}

.pc-product-button::before {
    background-image:
        linear-gradient(180deg, rgba(0, 0, 0, 0.02) 0%, rgba(0, 0, 0, 0) 50%, rgba(0, 0, 0, 0.04) 100%),
        linear-gradient(90deg, #fafafa 0%, #fafafa 100%);
    opacity: 1;
    z-index: 0;
}

.pc-product-button::after {
    background-image:
        linear-gradient(180deg, rgba(0, 0, 0, 0.04) 0%, rgba(0, 0, 0, 0) 50%, rgba(0, 0, 0, 0.02) 100%),
        linear-gradient(90deg, #ffffff 0%, #ffffff 100%);
    opacity: 0;
    z-index: 0;
}

.pc-product-button:focus-visible {
    outline: 2px solid rgba(28, 32, 36, 0.7);
    outline-offset: -4px;
}

.pc-product-button span {
    color: inherit;
    font-size: 20px;
    font-weight: 500;
    letter-spacing: 0.04px;
    line-height: 28px;
    position: relative;
    white-space: nowrap;
    z-index: 3;
}

.pc-product-icon {
    display: block;
    flex: 0 0 auto;
    height: 30px;
    max-width: 34px;
    position: relative;
    width: 34px;
    z-index: 3;
}

.pc-product-lip {
    background-color: #e0e1e6;
    background-image:
        linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.4) 0.4%,
            rgba(255, 255, 255, 0) 0.8%,
            rgba(255, 255, 255, 0) 50.4%,
            rgba(255, 255, 255, 0) 97.9%,
            rgba(255, 255, 255, 0.4) 98.9%,
            rgba(255, 255, 255, 0) 99.4%
        ),
        linear-gradient(90deg, #e0e1e6 0%, #e0e1e6 100%);
    border-radius: 0 0 2px 2px;
    flex: 0 0 6px;
    height: 6px;
    position: relative;
    width: 100%;
    z-index: 1;
}

.pc-product-item:not(.is-active):hover .pc-product-button {
    background-color: #ffffff;
    box-shadow:
        0 1px 0 rgba(255, 255, 255, 0.52),
        inset 0 -1px 0 #ffffff,
        inset 0 1px 0 #ffffff;
}

.pc-product-item:not(.is-active):hover .pc-product-button::after {
    opacity: 1;
}

.pc-product-item.is-active {
    z-index: 3;
}

.pc-product-item.is-active .pc-product-button {
    background: linear-gradient(180deg, var(--pc-product-border-from) 0%, var(--pc-product-border-to) 100%);
    border: 1px solid transparent;
    box-shadow: var(--pc-product-outer-shadow);
    color: var(--pc-product-text);
    flex: 1 1 auto;
    height: 100%;
    margin-bottom: 0;
    min-height: 88px;
}

.pc-product-item.is-active .pc-product-button::before {
    opacity: 0;
}

.pc-product-item.is-active .pc-product-button::after {
    background-image: linear-gradient(180deg, var(--pc-product-from) 0%, var(--pc-product-to) 100%);
    border-radius: 1px;
    box-shadow: var(--pc-product-inner-shadow);
    inset: 1px;
    opacity: 1;
}

.pc-product-item.is-active .pc-product-lip {
    flex-basis: 0;
    height: 0;
    opacity: 0;
}

.pc-product-item:not(.is-active):active .pc-product-button {
    background: linear-gradient(180deg, var(--pc-product-border-from) 0%, var(--pc-product-border-to) 100%);
    border: 1px solid transparent;
    box-shadow: var(--pc-product-outer-shadow);
    color: var(--pc-product-text);
    margin-bottom: 0;
}

.pc-product-item:not(.is-active):active .pc-product-button::before {
    opacity: 0;
}

.pc-product-item:not(.is-active):active .pc-product-button::after {
    background-image: linear-gradient(180deg, var(--pc-product-from) 0%, var(--pc-product-to) 100%);
    border-radius: 1px;
    box-shadow: var(--pc-product-inner-shadow);
    inset: 1px;
    opacity: 1;
}

.pc-product-item:not(.is-active):active .pc-product-lip {
    flex-basis: 0;
    height: 0;
    opacity: 0;
}

.pc-under-picker {
    position: relative;
    z-index: 1;
}

.pc-slider-row {
    align-items: stretch;
}

.pc-side-stack {
    display: grid;
    grid-column: span 2;
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

.pc-slider-panel {
    align-items: center;
    aspect-ratio: 5 / 1;
    background: var(--pc-surface);
    box-shadow: inset 0 0 0 0.5px var(--pc-grid);
    display: flex;
    flex-direction: column;
    gap: 24px;
    grid-column: 3 / span 20;
    justify-content: center;
    min-height: 180px;
    min-width: 0;
    overflow: hidden;
    padding: 40px;
    width: 100%;
}

.pc-slider-head {
    align-items: center;
    display: flex;
    gap: 24px;
    justify-content: space-between;
    width: 100%;
}

.pc-volume-label {
    align-items: baseline;
    display: flex;
    gap: 4px;
    min-width: 0;
    white-space: nowrap;
}

.pc-volume-label strong {
    color: var(--pc-text);
    font-family: "Geist Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: 0;
    line-height: 1;
}

.pc-volume-label span {
    color: var(--pc-muted);
    font-size: 16px;
    font-weight: 400;
    line-height: 20px;
}

.pc-billing-toggle {
    align-items: center;
    background: var(--pc-soft-surface);
    border: 1px solid #e5e5e5;
    border-radius: 999px;
    display: flex;
    gap: 4px;
    padding: 3px;
}

.pc-billing-toggle button {
    align-items: center;
    background: transparent;
    border: 0;
    border-radius: 999px;
    color: #9ca3af;
    cursor: pointer;
    display: flex;
    gap: 6px;
    justify-content: center;
    min-height: 32px;
    min-width: 128px;
    padding: 6px 16px;
}

.pc-billing-toggle button.is-active {
    background: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
    color: #1a1a1a;
}

.pc-billing-toggle span {
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
}

.pc-billing-toggle em {
    background: #dcfce7;
    border-radius: 999px;
    color: #008236;
    font-size: 11px;
    font-style: normal;
    font-weight: 700;
    line-height: 16px;
    padding: 2px 6px;
}

.pc-range-shell {
    --pc-range-thumb-size: 18px;
    --pc-range-track-height: 6px;
    --pc-range-edge-inset: calc(var(--pc-range-thumb-size) / 2);
    display: grid;
    gap: 18px;
    position: relative;
    width: 100%;
}

.pc-range-track {
    background: #e5e5e5;
    border-radius: 999px;
    height: var(--pc-range-track-height);
    margin: 0 var(--pc-range-edge-inset);
    position: relative;
    width: auto;
}

.pc-range-fill {
    background: #1a1a1a;
    border-radius: inherit;
    height: 100%;
    width: var(--pc-progress);
}

.pc-range-thumb {
    background: #1a1a1a;
    border: 3px solid #ffffff;
    border-radius: 999px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
    height: var(--pc-range-thumb-size);
    left: var(--pc-thumb);
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: var(--pc-range-thumb-size);
}

.pc-range-input {
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
    cursor: pointer;
    height: 30px;
    left: 0;
    margin: 0;
    opacity: 0;
    position: absolute;
    right: 0;
    top: -12px;
    width: 100%;
    z-index: 2;
}

.pc-range-input::-webkit-slider-runnable-track {
    background: transparent;
    height: var(--pc-range-track-height);
}

.pc-range-input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    height: var(--pc-range-thumb-size);
    margin-top: calc(
        (var(--pc-range-track-height) - var(--pc-range-thumb-size)) / 2
    );
    width: var(--pc-range-thumb-size);
}

.pc-range-input::-moz-range-track {
    background: transparent;
    height: var(--pc-range-track-height);
}

.pc-range-input::-moz-range-thumb {
    border: 0;
    height: var(--pc-range-thumb-size);
    width: var(--pc-range-thumb-size);
}

.pc-range-ticks {
    height: 4px;
    margin: 0 var(--pc-range-edge-inset);
    position: relative;
    width: auto;
}

.pc-range-ticks button {
    background: #9ca3af;
    border: 0;
    cursor: pointer;
    height: 4px;
    left: var(--pc-tick-position);
    padding: 0;
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    width: 1px;
}

.pc-card-spacer {
    position: relative;
    z-index: 0;
}

.pc-pricing-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    position: relative;
    width: 100%;
}

.pc-pricing-row.is-single {
    grid-template-columns: minmax(0, 1fr);
}

.pc-card {
    background: var(--pc-surface);
    border: 1px solid var(--pc-grid);
    display: flex;
    flex-direction: column;
    min-height: 520px;
    min-width: 0;
    position: relative;
}

.pc-card + .pc-card {
    margin-left: -1px;
}

.pc-popular-badge {
    background: #000000;
    border-radius: 8px 8px 0 0;
    color: #ffffff;
    font-size: 12px;
    font-weight: 500;
    left: -1px;
    line-height: 16px;
    padding: 4px 12px;
    position: absolute;
    top: -24px;
    z-index: 4;
}

.pc-card-main {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
}

.pc-card-header {
    display: grid;
    gap: 12px;
    padding: 20px;
}

.pc-card-header h3,
.pc-card-header p,
.pc-price-block p,
.pc-feature-list {
    margin: 0;
}

.pc-card-header h3 {
    color: var(--pc-text);
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 0.04px;
    line-height: 28px;
}

.pc-card-header p {
    color: var(--pc-muted);
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
}

.pc-price-block {
    display: grid;
    gap: 20px;
    padding: 0 20px;
}

.pc-price-line {
    align-items: baseline;
    display: flex;
    min-width: 0;
    white-space: nowrap;
}

.pc-price-line strong {
    color: var(--pc-text);
    font-family: "Geist Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 35px;
    font-weight: 800;
    letter-spacing: 0.04px;
    line-height: 40px;
}

.pc-price-line em {
    color: var(--pc-muted);
    font-family: "Geist Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 24px;
}

.pc-unit-line {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 0;
    min-width: 0;
}

.pc-unit-line span {
    color: var(--pc-text);
    font-family: "Geist Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04px;
    line-height: 16px;
}

.pc-unit-line em {
    color: var(--pc-muted);
    font-size: 12px;
    font-style: normal;
    font-weight: 600;
    line-height: 16px;
}

.pc-average-line span {
    color: var(--pc-muted);
    font-family: "Geist Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
}

.pc-plus {
    padding: 0 10px;
}

.pc-message-copy {
    display: grid;
    gap: 12px;
}

.pc-message-copy p,
.pc-message-copy a {
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
}

.pc-message-copy p {
    color: var(--pc-muted);
}

.pc-message-copy a {
    color: var(--pc-text);
    text-decoration: none;
}

.pc-feature-list {
    display: grid;
    flex: 1 1 auto;
    gap: 16px;
    list-style: none;
    padding: 20px;
}

.pc-feature-list li {
    align-items: center;
    color: var(--pc-muted);
    display: flex;
    font-size: 14px;
    font-weight: 500;
    gap: 8px;
    line-height: 20px;
    min-width: 0;
}

.pc-check-icon {
    color: var(--pc-muted);
    flex: 0 0 16px;
    height: 16px;
    width: 16px;
}

.pc-card-footer {
    border-top: 1px solid var(--pc-grid);
    padding: 20px;
}

.pc-cta {
    align-items: center;
    border-radius: 999px;
    display: flex;
    font-size: 16px;
    font-weight: 500;
    justify-content: center;
    line-height: 24px;
    min-height: 48px;
    padding: 12px 24px;
    text-align: center;
    text-decoration: none;
    width: 100%;
}

.pc-cta-primary {
    background: #1c2024;
    color: #ffffff;
}

.pc-cta-secondary {
    background: transparent;
    border: 1px solid var(--pc-grid);
    color: var(--pc-text);
}

@media (max-width: 880px) {
    .pc-product-button span {
        font-size: 18px;
    }

    .pc-slider-panel {
        padding: 28px;
    }
}

@media (max-width: 720px) {
    .pc-picker-row {
        display: block;
    }

    .pc-picker-edge {
        display: none;
    }

    .pc-product-strip {
        grid-column: auto;
        flex-wrap: wrap;
        max-width: 100%;
        overflow-x: visible;
        width: 100%;
    }

    .pc-product-item {
        flex: 1 1 32%;
        min-height: 88px;
        min-width: 0;
    }

    .pc-product-button {
        gap: 8px;
        min-height: 82px;
        padding: 8px;
    }

    .pc-deco-row {
        grid-template-columns: repeat(12, minmax(0, 1fr));
    }

    .pc-deco-row .pc-grid-cell:nth-child(n + 13) {
        display: none;
    }

    .pc-slider-row {
        display: block;
    }

    .pc-side-stack {
        display: none;
    }

    .pc-slider-panel {
        aspect-ratio: auto;
        min-height: 190px;
        padding: 28px 20px;
    }

    .pc-slider-head {
        align-items: flex-start;
        flex-direction: column;
        gap: 20px;
    }

    .pc-billing-toggle {
        width: 100%;
    }

    .pc-billing-toggle button {
        flex: 1 1 0;
        min-width: 0;
        padding-left: 12px;
        padding-right: 12px;
    }

    .pc-pricing-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        overflow: visible;
    }

    .pc-card {
        min-height: 0;
        width: 100%;
    }

    .pc-card + .pc-card {
        margin-left: 0;
        margin-top: 32px;
    }

    .pc-popular-badge {
        align-self: flex-start;
        border-radius: 0 0 8px 0;
        left: auto;
        margin: -1px 0 0 -1px;
        position: static;
        top: auto;
    }

    .pc-price-line strong {
        font-size: 32px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .pc-animated-number-value.is-entering {
        animation: none;
        opacity: 1;
        transform: translateY(0);
    }

    .pc-animated-number-value.is-leaving {
        animation: none;
        display: none;
    }
}
`
