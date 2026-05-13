import * as React from "react"

type BigButtonProps = {
    title?: string
    icon?: string
    link?: string
    color?: string
    textColor?: string
}

export default function BigButton({
    title = "Button",
    link = "#",
    color,
    textColor,
}: BigButtonProps) {
    return (
        <a
            href={link}
            style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 20px",
                borderRadius: 12,
                background: color || "#1c2024",
                color: textColor || "#ffffff",
                fontWeight: 600,
                textDecoration: "none",
                fontSize: 14,
            }}
        >
            {title}
        </a>
    )
}
