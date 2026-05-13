// Feature catalog for the pricing comparison table.
//
// PLATFORM_FEATURES applies to every product and renders at the top of the
// table. PRODUCT_FEATURES renders per-product groups underneath; the
// PricingCalculatorTable component prefixes each group label with the
// product name, e.g. "Verify • Customization".
//
// FeatureValue:
//   - true  → check icon
//   - false → cross icon
//   - string → rendered as text (e.g. "6 months", "Unlimited")

import type { PlanId, ProductId } from "./PricingCalculatorStore.tsx"

export type FeatureValue = boolean | string

export type FeatureRow = {
    id: string
    label: string
    description?: string
    values: Record<PlanId, FeatureValue>
}

export type FeatureGroup = {
    id: string
    label: string
    rows: FeatureRow[]
}

export const PLATFORM_FEATURES: FeatureGroup[] = [
    {
        id: "platform",
        label: "Platform features",
        rows: [
            {
                id: "role-management",
                label: "Role management",
                values: { payg: false, startup: "Basic roles", enterprise: "Custom roles" },
            },
            {
                id: "data-history",
                label: "Data history",
                values: { payg: "1 month", startup: "6 months", enterprise: "5 years" },
            },
            {
                id: "applications",
                label: "Applications",
                values: { payg: "1 application", startup: "3 applications", enterprise: "Unlimited" },
            },
            {
                id: "additional-applications",
                label: "Additional applications",
                values: { payg: false, startup: "10€ / additional app", enterprise: "Free" },
            },
            {
                id: "spend-limits",
                label: "Spend limits",
                values: { payg: false, startup: "Daily spend limit", enterprise: "Unlimited spending limit granularity" },
            },
            {
                id: "payment",
                label: "Payment",
                values: { payg: "Prepaid at fixed rate", startup: "Prepaid + volume discount", enterprise: "Full custom payment solution" },
            },
            {
                id: "webhooks",
                label: "Webhooks",
                values: { payg: "Callback URL", startup: "Custom webhook events", enterprise: "Custom webhook events" },
            },
            {
                id: "alerting",
                label: "Alerting",
                values: { payg: "Basic alerting", startup: "Custom alerting + channels", enterprise: "Custom alerting + channels" },
            },
            {
                id: "support",
                label: "Support",
                values: { payg: "Basic support", startup: "Live support on Slack", enterprise: "Dedicated CSM support" },
            },
        ],
    },
]

export const PRODUCT_FEATURES: Record<ProductId, FeatureGroup[]> = {
    verify: [
        {
            id: "basic",
            label: "Basic",
            rows: [
                {
                    id: "test-number",
                    label: "Test number support",
                    values: { payg: "Basic", startup: "Linked to error states", enterprise: "Linked to error states" },
                },
                {
                    id: "otp-generation",
                    label: "OTP code generation & validation",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "customization",
            label: "Customization",
            rows: [
                {
                    id: "custom-code-generation",
                    label: "Custom code generation",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "custom-sender-id",
                    label: "Custom Sender ID",
                    values: { payg: false, startup: "1 custom sender ID", enterprise: "Multiple sender IDs" },
                },
                {
                    id: "brand-suffix",
                    label: "Brand suffix",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "custom-templates",
                    label: "Custom templates & localization",
                    values: { payg: false, startup: "2 custom templates", enterprise: "Unlimited" },
                },
            ],
        },
        {
            id: "routing",
            label: "Routing",
            rows: [
                {
                    id: "channels",
                    label: "Channels",
                    values: { payg: "SMS, WhatsApp", startup: "SMS, WhatsApp, RCS, Telegram, Line, Voice", enterprise: "All channels" },
                },
                {
                    id: "silent-verification",
                    label: "Silent verification",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "strategic-tradeoff",
                    label: "Strategic tradeoff",
                    values: { payg: false, startup: "Balanced, Conversion, Price", enterprise: "Full custom" },
                },
                {
                    id: "retry-fallback",
                    label: "Retry strategy & fallback routing",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "antifraud",
            label: "Antifraud",
            rows: [
                {
                    id: "allow-blocklist",
                    label: "Allow / Blocklist management",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "configurable-antifraud",
                    label: "Configurable antifraud",
                    values: { payg: false, startup: "Basic", enterprise: "Fully Custom" },
                },
                {
                    id: "trusted-user-bypass",
                    label: "is_trusted_user bypass",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "challenge-mode",
                    label: "Challenge mode for suspicious traffic",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
    ],
    auth: [
        {
            id: "basic",
            label: "Basic",
            rows: [
                {
                    id: "hosted-login",
                    label: "Hosted login",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "otp-routing",
                    label: "OTP routing",
                    values: { payg: "Standard", startup: "Priority", enterprise: "Priority" },
                },
                {
                    id: "usage-insights",
                    label: "Usage insights",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "customization",
            label: "Customization",
            rows: [
                {
                    id: "login-templates",
                    label: "Login templates",
                    values: { payg: "Basic", startup: "Custom", enterprise: "Custom" },
                },
                {
                    id: "brand-identity",
                    label: "Brand identity",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "login-ui",
                    label: "Hosted UI customization",
                    values: { payg: false, startup: "Limited", enterprise: "Full" },
                },
            ],
        },
        {
            id: "security",
            label: "Security",
            rows: [
                {
                    id: "device-history",
                    label: "Device history",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "saml",
                    label: "SAML SSO",
                    values: { payg: false, startup: false, enterprise: true },
                },
                {
                    id: "mfa-enforcement",
                    label: "MFA enforcement",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "compliance",
            label: "Compliance",
            rows: [
                {
                    id: "audit-logs",
                    label: "Audit logs",
                    values: { payg: "30 days", startup: "6 months", enterprise: "Unlimited" },
                },
                {
                    id: "gdpr-exports",
                    label: "GDPR data exports",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "soc2",
                    label: "SOC 2 reports",
                    values: { payg: false, startup: false, enterprise: true },
                },
            ],
        },
    ],
    watch: [
        {
            id: "basic",
            label: "Basic",
            rows: [
                {
                    id: "realtime-scoring",
                    label: "Realtime scoring",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "dashboard-insights",
                    label: "Dashboard insights",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "csv-export",
                    label: "CSV export",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "rules",
            label: "Rules",
            rows: [
                {
                    id: "risk-rules",
                    label: "Risk rules",
                    values: { payg: "Basic", startup: "Custom", enterprise: "Custom" },
                },
                {
                    id: "allowlists",
                    label: "Allow / Blocklists",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "score-thresholds",
                    label: "Custom score thresholds",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "alerting",
            label: "Alerting",
            rows: [
                {
                    id: "slack-alerts",
                    label: "Slack alerts",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "webhook-alerts",
                    label: "Webhook alerts",
                    values: { payg: "Basic", startup: "Custom events", enterprise: "Custom events" },
                },
                {
                    id: "email-digest",
                    label: "Email digest",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "intelligence",
            label: "Intelligence",
            rows: [
                {
                    id: "dedicated-analyst",
                    label: "Dedicated analyst",
                    values: { payg: false, startup: false, enterprise: true },
                },
                {
                    id: "premium-datasets",
                    label: "Premium datasets",
                    values: { payg: false, startup: false, enterprise: true },
                },
                {
                    id: "custom-models",
                    label: "Custom risk models",
                    values: { payg: false, startup: false, enterprise: true },
                },
            ],
        },
    ],
    intel: [
        {
            id: "basic",
            label: "Basic",
            rows: [
                {
                    id: "number-intelligence",
                    label: "Number intelligence",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "carrier-checks",
                    label: "Carrier checks",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "fraud-labels",
                    label: "Fraud labels",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "enrichment",
            label: "Enrichment",
            rows: [
                {
                    id: "enrichment-level",
                    label: "Enrichment level",
                    values: { payg: "Basic", startup: "Advanced", enterprise: "Premium" },
                },
                {
                    id: "country-coverage",
                    label: "Country coverage",
                    values: { payg: "Top 30", startup: "Top 80", enterprise: "Global" },
                },
                {
                    id: "carrier-metadata",
                    label: "Carrier metadata",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "lookup",
            label: "Lookup",
            rows: [
                {
                    id: "batch-lookup",
                    label: "Batch lookup",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "real-time-api",
                    label: "Real-time API",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "custom-thresholds",
                    label: "Custom thresholds",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "datasets",
            label: "Datasets",
            rows: [
                {
                    id: "premium-datasets",
                    label: "Premium datasets",
                    values: { payg: false, startup: false, enterprise: true },
                },
                {
                    id: "historical-signals",
                    label: "Historical signals",
                    values: { payg: "30 days", startup: "6 months", enterprise: "Unlimited" },
                },
                {
                    id: "custom-datasets",
                    label: "Custom datasets",
                    values: { payg: false, startup: false, enterprise: true },
                },
            ],
        },
    ],
    notify: [
        {
            id: "basic",
            label: "Basic",
            rows: [
                {
                    id: "transactional",
                    label: "Transactional messages",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "multichannel",
                    label: "Multichannel delivery",
                    description: "SMS, WhatsApp, Viber, RCS",
                    values: { payg: true, startup: true, enterprise: true },
                },
                {
                    id: "delivery-tracking",
                    label: "Delivery tracking",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "customization",
            label: "Customization",
            rows: [
                {
                    id: "templates",
                    label: "Message templates",
                    values: { payg: "Basic", startup: "Custom", enterprise: "Custom" },
                },
                {
                    id: "custom-sender",
                    label: "Custom Sender ID",
                    values: { payg: false, startup: "1 sender ID", enterprise: "Multiple sender IDs" },
                },
                {
                    id: "brand-suffix",
                    label: "Brand suffix",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "compliance",
            label: "Compliance",
            rows: [
                {
                    id: "template-review",
                    label: "Template review",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "compliance-reports",
                    label: "Compliance reports",
                    values: { payg: false, startup: false, enterprise: true },
                },
                {
                    id: "opt-out",
                    label: "Opt-out management",
                    values: { payg: true, startup: true, enterprise: true },
                },
            ],
        },
        {
            id: "delivery",
            label: "Delivery",
            rows: [
                {
                    id: "retry-strategy",
                    label: "Retry strategy",
                    values: { payg: "Standard", startup: "Custom", enterprise: "Custom" },
                },
                {
                    id: "channel-fallback",
                    label: "Channel fallback",
                    values: { payg: false, startup: true, enterprise: true },
                },
                {
                    id: "throttling",
                    label: "Throttling controls",
                    values: { payg: false, startup: true, enterprise: true },
                },
            ],
        },
    ],
}
