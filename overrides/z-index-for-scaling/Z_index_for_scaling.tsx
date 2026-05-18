import {
    forwardRef,
    useEffect,
    useRef,
    useState,
    type ComponentType,
    type MouseEvent,
} from "react"

const TOP_RAISED_Z_INDEX = 9
const PREVIOUS_RAISED_Z_INDEX = 8
const SCALE_ANIMATION_MS = 300 // Match your Framer hover-out scale duration

let nextHoverOrder = 0
let latestHoverOrder = 0
const hoverOrderSubscribers = new Set<() => void>()

function notifyHoverOrderSubscribers() {
    hoverOrderSubscribers.forEach((subscriber) => subscriber())
}

export function withHoverRaisedZIndex(Component): ComponentType {
    return forwardRef((props: any, ref) => {
        const [activeHoverOrder, setActiveHoverOrder] = useState<number | null>(
            null
        )
        const [, rerenderWhenLatestHoverChanges] = useState(0)
        const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

        const clearResetTimer = () => {
            if (resetTimer.current) {
                clearTimeout(resetTimer.current)
                resetTimer.current = null
            }
        }

        useEffect(() => {
            const rerender = () => {
                rerenderWhenLatestHoverChanges((value) => value + 1)
            }

            hoverOrderSubscribers.add(rerender)

            return () => {
                hoverOrderSubscribers.delete(rerender)
                clearResetTimer()
            }
        }, [])

        const handleMouseEnter = (event: MouseEvent) => {
            clearResetTimer()
            const hoverOrder = nextHoverOrder + 1

            nextHoverOrder = hoverOrder
            latestHoverOrder = hoverOrder
            setActiveHoverOrder(hoverOrder)
            notifyHoverOrderSubscribers()
            props.onMouseEnter?.(event)
        }

        const handleMouseLeave = (event: MouseEvent) => {
            props.onMouseLeave?.(event)

            clearResetTimer()
            resetTimer.current = setTimeout(() => {
                setActiveHoverOrder(null)
                resetTimer.current = null
            }, SCALE_ANIMATION_MS)
        }

        const activeZIndex =
            activeHoverOrder === null
                ? props.style?.zIndex
                : activeHoverOrder === latestHoverOrder
                  ? TOP_RAISED_Z_INDEX
                  : PREVIOUS_RAISED_Z_INDEX

        return (
            <Component
                ref={ref}
                {...props}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                style={{
                    ...props.style,
                    zIndex: activeZIndex,
                }}
            />
        )
    })
}
