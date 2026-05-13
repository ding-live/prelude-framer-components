export const ControlType = {
    String: "string",
    Number: "number",
    Color: "color",
    Enum: "enum",
    Link: "link",
    Boolean: "boolean",
    ComponentInstance: "componentInstance",
} as const

export function addPropertyControls(..._args: unknown[]) {
    return undefined
}
