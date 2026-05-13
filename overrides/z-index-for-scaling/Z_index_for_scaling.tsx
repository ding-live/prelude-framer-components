import {
    forwardRef,
    useEffect,
    useRef,
    useState,
    type ComponentType,
    type MouseEvent,
} from "react"

const RAISED_Z_INDEX = 9
const SCALE_ANIMATION_MS = 300 // Match your Framer hover-out scale duration
let nextRaisedZIndex = RAISED_Z_INDEX

export function withHoverRaisedZIndex(Component): ComponentType {
    return forwardRef((props: any, ref) => {
        const [activeZIndex, setActiveZIndex] = useState<number | null>(null)
        const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

        const clearResetTimer = () => {
            if (resetTimer.current) {
                clearTimeout(resetTimer.current)
                resetTimer.current = null
            }
        }

        useEffect(() => clearResetTimer, [])

        const handleMouseEnter = (event: MouseEvent) => {
            clearResetTimer()
            nextRaisedZIndex += 1
            setActiveZIndex(nextRaisedZIndex)
            props.onMouseEnter?.(event)
        }

        const handleMouseLeave = (event: MouseEvent) => {
            props.onMouseLeave?.(event)

            clearResetTimer()
            resetTimer.current = setTimeout(() => {
                setActiveZIndex(null)
                resetTimer.current = null
            }, SCALE_ANIMATION_MS)
        }

        return (
            <Component
                ref={ref}
                {...props}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                style={{
                    ...props.style,
                    zIndex: activeZIndex ?? props.style?.zIndex,
                }}
            />
        )
    })
}
