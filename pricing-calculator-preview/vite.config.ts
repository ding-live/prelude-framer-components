import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

const root = path.dirname(fileURLToPath(import.meta.url))
const framerStoreUrl = "https://framer.com/m/framer/store.js@^1.0.0"
const framerStoreShim = path.resolve(root, "src/framer-store-shim.ts")
const localFramerStoreId = "virtual:framer-store-shim"
const bigButtonUrl =
    "https://framer.com/m/Buttons-BigButton-ywry.js@1BEKxcYfoyrj83bfEGx7"
const bigButtonShim = path.resolve(root, "src/big-button-shim.tsx")
const localBigButtonId = "virtual:big-button-shim"

export default defineConfig({
    plugins: [
        {
            name: "local-framer-store",
            enforce: "pre",
            resolveId(source) {
                return source === framerStoreUrl || source === localFramerStoreId
                    ? framerStoreShim
                    : null
            },
            transform(code, id) {
                return /PricingCalculatorStore\.tsx?$/.test(id)
                    ? code.replace(framerStoreUrl, localFramerStoreId)
                    : null
            },
        },
        {
            name: "local-big-button",
            enforce: "pre",
            resolveId(source) {
                return source === bigButtonUrl || source === localBigButtonId
                    ? bigButtonShim
                    : null
            },
            transform(code, id) {
                return /PricingCalculator(Table)?\.tsx?$/.test(id)
                    ? code.replace(bigButtonUrl, localBigButtonId)
                    : null
            },
        },
        react(),
    ],
    resolve: {
        alias: {
            framer: path.resolve(root, "src/framer-shim.ts"),
            [framerStoreUrl]: framerStoreShim,
            [bigButtonUrl]: bigButtonShim,
        },
    },
    server: {
        fs: {
            allow: [root, path.resolve(root, "..", "pricing-calculator")],
        },
    },
})
