import React from "react"
import { createRoot } from "react-dom/client"
import PricingCalculator from "../../pricing-calculator/PricingCalculator"
import PricingCalculatorTable from "../../pricing-calculator/PricingCalculatorTable"
import "./styles.css"

function App() {
    return (
        <main className="preview-page">
            <div className="preview-navbar">
                <strong>Prelude</strong>
                <span>simulated 80px navbar</span>
            </div>
            <div className="preview-toolbar">
                <div>
                    <strong>Pricing Calculator</strong>
                    <span>Local Framer Code Component preview</span>
                </div>
            </div>
            <div className="preview-frame">
                <PricingCalculator
                    defaultProduct="verify"
                    defaultBilling="monthly"
                    defaultVolumeStep="10000"
                    paygCtaLink="#payg"
                    startupCtaLink="#startup"
                    enterpriseCtaLink="#enterprise"
                />
            </div>
            <div className="preview-toolbar">
                <div>
                    <strong>Feature Comparison Table</strong>
                    <span>reads productId from the shared store</span>
                </div>
            </div>
            <div className="preview-frame">
                <PricingCalculatorTable
                    navbarOffset={80}
                    backgroundColor="#ffffff"
                    sectionHeaderColor="#f7f7f8"
                    gridLineColor="#e8e8ec"
                    textColor="#1c2024"
                    mutedTextColor="#60646c"
                />
            </div>
        </main>
    )
}

createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
