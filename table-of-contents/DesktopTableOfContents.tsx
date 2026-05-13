import * as React from "react"
import { createPortal } from "react-dom"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { motion, useReducedMotion } from "framer-motion"

const tocTheme = {
    fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    surface: "rgba(255, 255, 255, 0.94)",
    text: "#2c2c33",
    mutedText: "#727285",
    activeText: "#2c2c33",
    hairline: "rgba(0, 0, 0, 0.1)",
    hoverSurface: "rgba(0, 0, 0, 0.055)",
    focusRing: "rgba(0, 0, 0, 0.18)",
    shadow:
        "0 18px 50px rgba(15, 23, 42, 0.10), 0 1px 0 rgba(255, 255, 255, 0.72) inset",
}

const tocMotion = {
    easeOut: [0.22, 1, 0.36, 1] as const,
}

type DesktopTocSection = {
    title: string
    id: string
    level: number
    element: HTMLHeadingElement
}

type DesktopTableOfContentsProps = {
    contentSelector: string
    headingSelector: string
    topOffset: number
    rightOffset: number
    cardWidth: number
    scrollOffset: number
    cardRadius: number
    cardBlur: number
    itemRadius: number
    cardColor: string
    textColor: string
    mutedTextColor: string
    activeColor: string
    borderColor: string
    hoverColor: string
    zIndex: number
    style?: React.CSSProperties
}

const candidateSelector = [
    "article",
    "main",
    '[data-framer-name*="blog" i]',
    '[data-framer-name*="post" i]',
    '[data-framer-name*="article" i]',
    '[data-framer-name*="content" i]',
    '[data-framer-component-type="RichTextContainer"]',
    "section",
].join(", ")

const defaultProps: DesktopTableOfContentsProps = {
    contentSelector: "article",
    headingSelector: "h2, h3",
    topOffset: 112,
    rightOffset: 28,
    cardWidth: 236,
    scrollOffset: 96,
    cardRadius: 14,
    cardBlur: 18,
    itemRadius: 6,
    cardColor: tocTheme.surface,
    textColor: tocTheme.text,
    mutedTextColor: tocTheme.mutedText,
    activeColor: tocTheme.activeText,
    borderColor: tocTheme.hairline,
    hoverColor: tocTheme.hoverSurface,
    zIndex: 2147482900,
}

function clamp(value: number, min = 0, max = 1) {
    return Math.min(Math.max(value, min), max)
}

function getFiniteNumber(value: unknown, fallback: number) {
    const parsed =
        typeof value === "number"
            ? value
            : typeof value === "string"
              ? Number.parseFloat(value)
              : Number.NaN

    return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeWhitespace(value: string) {
    return value.replace(/\s+/g, " ").trim()
}

function getDocumentTop(element: Element) {
    return element.getBoundingClientRect().top + window.scrollY
}

function queryElement(selector: string) {
    if (!selector) return null

    try {
        return document.querySelector(selector) as HTMLElement | null
    } catch {
        return null
    }
}

function queryHeadings(root: ParentNode, selector: string) {
    if (!selector) return []

    try {
        return Array.from(root.querySelectorAll(selector))
    } catch {
        return []
    }
}

function isVisible(element: HTMLElement) {
    const styles = window.getComputedStyle(element)
    const rect = element.getBoundingClientRect()

    return (
        styles.display !== "none" &&
        styles.visibility !== "hidden" &&
        rect.width > 0 &&
        rect.height > 0
    )
}

function slugify(value: string) {
    const slug = value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")

    return slug || "section"
}

function ensureHeadingId(heading: HTMLHeadingElement, index: number) {
    if (heading.id) return heading.id

    const base = `${slugify(heading.textContent || "")}-${index + 1}`
    let nextId = base
    let suffix = 2

    while (document.getElementById(nextId)) {
        nextId = `${base}-${suffix}`
        suffix += 1
    }

    heading.id = nextId

    return nextId
}

function getHeadingLevel(heading: HTMLHeadingElement) {
    const parsed = Number.parseInt(heading.tagName.replace(/\D/g, ""), 10)

    return Number.isFinite(parsed) ? parsed : 2
}

function getVisibleHeadings(
    root: HTMLElement,
    component: HTMLElement | null,
    headingSelector: string
) {
    return queryHeadings(root, headingSelector)
        .filter((heading): heading is HTMLHeadingElement => {
            if (!(heading instanceof HTMLHeadingElement)) return false

            const title = normalizeWhitespace(heading.textContent || "")

            return (
                title.length > 0 &&
                !component?.contains(heading) &&
                isVisible(heading)
            )
        })
        .sort((a, b) => getDocumentTop(a) - getDocumentTop(b))
}

function getVisibleH1s(root: ParentNode, component: HTMLElement | null) {
    return Array.from(root.querySelectorAll("h1"))
        .filter((heading): heading is HTMLHeadingElement => {
            if (!(heading instanceof HTMLHeadingElement)) return false

            const title = normalizeWhitespace(heading.textContent || "")

            return (
                title.length > 0 &&
                !component?.contains(heading) &&
                isVisible(heading)
            )
        })
        .sort((a, b) => getDocumentTop(a) - getDocumentTop(b))
}

function findBlogStartElement(
    root: HTMLElement,
    component: HTMLElement | null,
    sections: DesktopTocSection[]
) {
    const rootH1 = getVisibleH1s(root, component)[0]

    if (rootH1) return rootH1

    const rootTop = getDocumentTop(root)
    const firstSectionTop = sections[0]?.element
        ? getDocumentTop(sections[0].element)
        : rootTop
    const documentH1s = getVisibleH1s(document, component)
        .filter((heading) => getDocumentTop(heading) <= firstSectionTop)
        .sort((a, b) => getDocumentTop(b) - getDocumentTop(a))

    return documentH1s[0] || root
}

function findContentRoot(
    selector: string,
    headingSelector: string,
    component: HTMLElement | null
) {
    const selectedRoot = queryElement(selector)

    if (
        selectedRoot &&
        getVisibleHeadings(selectedRoot, component, headingSelector).length > 0
    ) {
        return selectedRoot
    }

    const nearbyRoot = component?.closest(candidateSelector) as HTMLElement | null

    if (
        nearbyRoot &&
        getVisibleHeadings(nearbyRoot, component, headingSelector).length > 0
    ) {
        return nearbyRoot
    }

    const candidates: { candidate: HTMLElement; score: number }[] = []

    for (const candidate of document.querySelectorAll(candidateSelector)) {
        if (!(candidate instanceof HTMLElement)) continue
        if (component?.contains(candidate)) continue

        const headingCount = getVisibleHeadings(
            candidate,
            component,
            headingSelector
        ).length

        if (headingCount === 0) continue

        const textLength = normalizeWhitespace(candidate.textContent || "").length

        candidates.push({
            candidate,
            score: headingCount * 100000 + textLength,
        })
    }

    candidates.sort((a, b) => b.score - a.score)

    return candidates[0]?.candidate || document.body
}

function getSections(
    root: HTMLElement,
    component: HTMLElement | null,
    headingSelector: string
) {
    return getVisibleHeadings(root, component, headingSelector).map(
        (heading, index): DesktopTocSection => ({
            title: normalizeWhitespace(heading.textContent || ""),
            id: ensureHeadingId(heading, index),
            level: getHeadingLevel(heading),
            element: heading,
        })
    )
}

function getActiveIndex(sections: DesktopTocSection[], scrollOffset: number) {
    if (sections.length === 0) return 0

    const scrollTop = window.scrollY + scrollOffset
    let activeIndex = 0

    for (let index = 0; index < sections.length; index++) {
        if (getDocumentTop(sections[index].element) <= scrollTop) {
            activeIndex = index
        } else {
            break
        }
    }

    return activeIndex
}

function isRootInReadingRange(
    root: HTMLElement,
    startElement: HTMLElement,
    topOffset: number
) {
    const viewportTop = window.scrollY + topOffset
    const startTop = getDocumentTop(startElement)
    const rootTop = getDocumentTop(root)
    const rootBottom = rootTop + root.getBoundingClientRect().height

    return viewportTop >= startTop && viewportTop <= rootBottom
}

/**
 * @framerSupportedLayoutWidth fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 236
 * @framerIntrinsicHeight 420
 */
export default function DesktopTableOfContents(
    props: Partial<DesktopTableOfContentsProps>
) {
    const {
        contentSelector,
        headingSelector,
        topOffset,
        rightOffset,
        cardWidth,
        scrollOffset,
        cardRadius,
        cardBlur,
        itemRadius,
        cardColor,
        textColor,
        mutedTextColor,
        activeColor,
        borderColor,
        hoverColor,
        zIndex,
        style,
    } = { ...defaultProps, ...props }

    const componentRef = React.useRef<HTMLElement | null>(null)
    const contentRootRef = React.useRef<HTMLElement | null>(null)
    const blogStartRef = React.useRef<HTMLElement | null>(null)
    const sectionsRef = React.useRef<DesktopTocSection[]>([])
    const animationFrameRef = React.useRef<number | null>(null)
    const rebuildFrameRef = React.useRef<number | null>(null)
    const observerRef = React.useRef<MutationObserver | null>(null)
    const resizeObserverRef = React.useRef<ResizeObserver | null>(null)
    const prefersReducedMotion = useReducedMotion()
    const isCanvas = RenderTarget.current() === RenderTarget.canvas

    const [sections, setSections] = React.useState<DesktopTocSection[]>([])
    const [activeIndex, setActiveIndex] = React.useState(0)
    const [isTocVisible, setIsTocVisible] = React.useState(false)

    const scheduleScrollUpdate = React.useCallback(() => {
        if (animationFrameRef.current !== null || typeof window === "undefined") {
            return
        }

        animationFrameRef.current = window.requestAnimationFrame(() => {
            animationFrameRef.current = null

            const root = contentRootRef.current
            const startElement = blogStartRef.current || root
            const currentSections = sectionsRef.current

            if (!root || !startElement || currentSections.length === 0) {
                setActiveIndex(0)
                setIsTocVisible(false)
                return
            }

            const nextActiveIndex = getActiveIndex(currentSections, scrollOffset)
            const nextIsVisible = isRootInReadingRange(
                root,
                startElement,
                topOffset
            )

            setActiveIndex((currentIndex) =>
                currentIndex === nextActiveIndex ? currentIndex : nextActiveIndex
            )
            setIsTocVisible((currentIsVisible) =>
                currentIsVisible === nextIsVisible
                    ? currentIsVisible
                    : nextIsVisible
            )
        })
    }, [scrollOffset, topOffset])

    const rebuildSections = React.useCallback(() => {
        if (typeof window === "undefined" || typeof document === "undefined") return

        const component = componentRef.current
        const root = findContentRoot(contentSelector, headingSelector, component)
        const nextSections = getSections(root, component, headingSelector)

        contentRootRef.current = root
        blogStartRef.current = findBlogStartElement(root, component, nextSections)
        sectionsRef.current = nextSections
        setSections(nextSections)
        setActiveIndex((index) => Math.min(index, Math.max(nextSections.length - 1, 0)))
        scheduleScrollUpdate()

        observerRef.current?.disconnect()
        observerRef.current = new MutationObserver(() => {
            if (rebuildFrameRef.current !== null) return

            rebuildFrameRef.current = window.requestAnimationFrame(() => {
                rebuildFrameRef.current = null
                rebuildSections()
            })
        })
        observerRef.current.observe(root || document.body, {
            childList: true,
            subtree: true,
        })

        resizeObserverRef.current?.disconnect()

        if ("ResizeObserver" in window) {
            resizeObserverRef.current = new ResizeObserver(scheduleScrollUpdate)
            resizeObserverRef.current.observe(root)
        }
    }, [contentSelector, headingSelector, scheduleScrollUpdate])

    React.useEffect(() => {
        if (typeof window === "undefined" || typeof document === "undefined") return

        rebuildSections()

        window.addEventListener("scroll", scheduleScrollUpdate, { passive: true })
        window.addEventListener("resize", scheduleScrollUpdate)
        window.addEventListener("orientationchange", rebuildSections)

        return () => {
            window.removeEventListener("scroll", scheduleScrollUpdate)
            window.removeEventListener("resize", scheduleScrollUpdate)
            window.removeEventListener("orientationchange", rebuildSections)
            observerRef.current?.disconnect()
            resizeObserverRef.current?.disconnect()

            if (animationFrameRef.current !== null) {
                window.cancelAnimationFrame(animationFrameRef.current)
                animationFrameRef.current = null
            }

            if (rebuildFrameRef.current !== null) {
                window.cancelAnimationFrame(rebuildFrameRef.current)
                rebuildFrameRef.current = null
            }
        }
    }, [rebuildSections, scheduleScrollUpdate])

    const scrollToSection = React.useCallback(
        (
            section: DesktopTocSection,
            event: React.MouseEvent<HTMLAnchorElement>
        ) => {
            if (typeof window === "undefined") return

            event.preventDefault()

            const top = Math.max(0, getDocumentTop(section.element) - scrollOffset)
            const behavior = prefersReducedMotion ? "auto" : "smooth"

            window.history.pushState(null, "", `#${section.id}`)
            window.scrollTo({ top, behavior })
            setActiveIndex(sectionsRef.current.indexOf(section))
            scheduleScrollUpdate()
        },
        [prefersReducedMotion, scheduleScrollUpdate, scrollOffset]
    )

    const anchor = (
        <span
            ref={componentRef}
            aria-hidden="true"
            style={{
                display: "block",
                width: 0,
                height: 0,
                overflow: "visible",
                pointerEvents: "none",
            }}
        />
    )

    if (sections.length === 0) {
        return anchor
    }

    const clampedWidth = Math.max(
        160,
        getFiniteNumber(cardWidth, defaultProps.cardWidth)
    )
    const clampedRightOffset = Math.max(0, rightOffset)
    const clampedTopOffset = Math.max(0, topOffset)
    const minimumLevel = sections.reduce(
        (level, section) => Math.min(level, section.level),
        sections[0]?.level || 2
    )
    const transition = prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.22, ease: tocMotion.easeOut }
    const shouldShowToc = isCanvas || isTocVisible

    const toc = (
        <motion.nav
            aria-label="Table of contents"
            initial={false}
            animate={{
                opacity: shouldShowToc ? 1 : 0,
                y: shouldShowToc ? 0 : 8,
            }}
            transition={transition}
            style={{
                position: "fixed",
                top: `calc(${clampedTopOffset}px + env(safe-area-inset-top, 0px))`,
                right: `calc(${clampedRightOffset}px + env(safe-area-inset-right, 0px))`,
                width: clampedWidth,
                boxSizing: "border-box",
                maxWidth: "calc(100vw - 32px)",
                maxHeight: "80vh",
                zIndex,
                padding: 8,
                overflow: "auto",
                overscrollBehavior: "contain",
                border: `1px solid ${borderColor}`,
                borderRadius: cardRadius,
                background: cardColor,
                boxShadow: tocTheme.shadow,
                backdropFilter: `blur(${Math.max(0, cardBlur)}px) saturate(1.05)`,
                WebkitBackdropFilter: `blur(${Math.max(0, cardBlur)}px) saturate(1.05)`,
                fontFamily: tocTheme.fontFamily,
                pointerEvents: shouldShowToc ? "auto" : "none",
                scrollbarWidth: "thin",
            }}
        >
            <ol
                style={{
                    display: "grid",
                    gap: 1,
                    margin: 0,
                    padding: 0,
                    listStyle: "none",
                }}
            >
                {sections.map((section, index) => {
                    const isActive = index === activeIndex
                    const depth = Math.max(0, section.level - minimumLevel)

                    return (
                        <li key={section.id}>
                            <motion.a
                                href={`#${section.id}`}
                                aria-current={isActive ? "location" : undefined}
                                onClick={(event) => scrollToSection(section, event)}
                                initial={false}
                                animate={{
                                    color: isActive ? activeColor : textColor,
                                    backgroundColor: isActive
                                        ? hoverColor
                                        : "rgba(255, 255, 255, 0)",
                                }}
                                whileHover={{
                                    backgroundColor: hoverColor,
                                    color: isActive ? activeColor : textColor,
                                }}
                                transition={transition}
                                style={{
                                    position: "relative",
                                    display: "block",
                                    minHeight: 28,
                                    paddingTop: 5,
                                    paddingRight: 10,
                                    paddingBottom: 5,
                                    paddingLeft: 12 + depth * 14,
                                    borderRadius: itemRadius,
                                    color: isActive ? activeColor : textColor,
                                    fontSize: 13,
                                    fontWeight: isActive ? 500 : 400,
                                    lineHeight: "18px",
                                    letterSpacing: 0,
                                    textDecoration: "none",
                                    overflowWrap: "anywhere",
                                    WebkitTapHighlightColor: "transparent",
                                    outlineColor: tocTheme.focusRing,
                                    outlineOffset: 2,
                                }}
                            >
                                <span
                                    style={{
                                        opacity: isActive ? 1 : depth > 0 ? 0.78 : 0.88,
                                        color: isActive
                                            ? activeColor
                                            : depth > 0
                                              ? mutedTextColor
                                              : textColor,
                                        transition: prefersReducedMotion
                                            ? "none"
                                            : "opacity 160ms ease, color 160ms ease",
                                    }}
                                >
                                    {section.title}
                                </span>
                            </motion.a>
                        </li>
                    )
                })}
            </ol>
        </motion.nav>
    )

    if (typeof document === "undefined" || !document.body) {
        return anchor
    }

    return (
        <>
            {anchor}
            {createPortal(toc, document.body)}
        </>
    )
}

DesktopTableOfContents.defaultProps = defaultProps

addPropertyControls(DesktopTableOfContents, {
    contentSelector: {
        title: "Content",
        type: ControlType.String,
        defaultValue: defaultProps.contentSelector,
    },
    headingSelector: {
        title: "Headings",
        type: ControlType.String,
        defaultValue: defaultProps.headingSelector,
    },
    topOffset: {
        title: "Top",
        type: ControlType.Number,
        defaultValue: defaultProps.topOffset,
        min: 0,
        max: 240,
        step: 1,
    },
    rightOffset: {
        title: "Right",
        type: ControlType.Number,
        defaultValue: defaultProps.rightOffset,
        min: 0,
        max: 160,
        step: 1,
    },
    cardWidth: {
        title: "Card Width",
        type: ControlType.Number,
        defaultValue: defaultProps.cardWidth,
        min: 160,
        max: 360,
        step: 1,
    },
    scrollOffset: {
        title: "Scroll Offset",
        type: ControlType.Number,
        defaultValue: defaultProps.scrollOffset,
        min: 0,
        max: 240,
        step: 1,
    },
    cardColor: {
        title: "Card",
        type: ControlType.Color,
        defaultValue: defaultProps.cardColor,
    },
    textColor: {
        title: "Text",
        type: ControlType.Color,
        defaultValue: defaultProps.textColor,
    },
    activeColor: {
        title: "Active",
        type: ControlType.Color,
        defaultValue: defaultProps.activeColor,
    },
    borderColor: {
        title: "Border",
        type: ControlType.Color,
        defaultValue: defaultProps.borderColor,
    },
})
