// Get Started: https://www.framer.com/developers/components-introduction

import * as React from "react"
import { addPropertyControls, ControlType } from "framer"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

const tocTheme = {
    fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    surface: "rgba(255, 255, 255, 0.94)",
    text: "#2c2c33",
    trackBackground: "rgba(220, 224, 230, 0.68)",
    progressFill: "#FFFFFF",
}

type InBarLabelMode = "numbers" | "headlines"
type TapScrollMode = "section-start" | "precise"

type TocSection = {
    title: string
    id: string
    position: number
    element: HTMLHeadingElement
}

type ProgressAnchor = {
    position: number
    scrollTop: number
}

type TocLayoutMetrics = {
    anchors: ProgressAnchor[]
    activationScrollTops: number[]
    startTop: number
    contentEndTop: number
}

type TocSegment = {
    section: TocSection
    index: number
    start: number
    end: number
}

type TocSegmentLayout = {
    segment: TocSegment
    left: number
    width: number
}

type ScrubState = {
    pointerId: number
    startX: number
    startY: number
    isDragging: boolean
}

type PagePointerState = {
    pointerId: number
    startX: number
    startY: number
}

type TableOfContentsProps = {
    contentSelector: string
    inBarLabelMode: InBarLabelMode
    tapScrollMode: TapScrollMode
    bottomOffset: number
    scrollOffset: number
    barHeight: number
    barWidthPercent: number
    barMaxWidth: number
    barRadius: number
    cardGap: number
    cardRadius: number
    cardBlur: number
    trackBlur: number
    trackBorderColor: string
    trackBorderWidth: number
    segmentGap: number
    cardColor: string
    textColor: string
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
    "section",
].join(", ")

const progressFillColor = tocTheme.progressFill
const progressTrackBackground = tocTheme.trackBackground
const minimumSegmentWidth = 28

const defaultProps: TableOfContentsProps = {
    contentSelector: "article",
    inBarLabelMode: "numbers",
    tapScrollMode: "section-start",
    bottomOffset: 0,
    scrollOffset: 96,
    barHeight: 28,
    barWidthPercent: 95,
    barMaxWidth: 650,
    barRadius: 32,
    cardGap: 10,
    cardRadius: 32,
    cardBlur: 12,
    trackBlur: 50,
    trackBorderColor: "rgba(255, 255, 255, 0.58)",
    trackBorderWidth: 0,
    segmentGap: 3,
    cardColor: tocTheme.surface,
    textColor: tocTheme.text,
    zIndex: 2147483000,
}

function clamp(value: number, min = 0, max = 1) {
    return Math.min(Math.max(value, min), max)
}

function getDocumentTop(element: Element) {
    return element.getBoundingClientRect().top + window.scrollY
}

function getDocumentMaxScrollTop() {
    const body = document.body
    const html = document.documentElement
    const documentHeight = Math.max(
        body?.scrollHeight || 0,
        body?.offsetHeight || 0,
        html.scrollHeight,
        html.offsetHeight,
        html.clientHeight
    )

    return Math.max(0, documentHeight - window.innerHeight)
}

function normalizeWhitespace(value: string) {
    return value.replace(/\s+/g, " ").trim()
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

function ensureHeadingId(heading: HTMLElement, index: number) {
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

function queryElement(selector: string) {
    if (!selector) return null

    try {
        return document.querySelector(selector) as HTMLElement | null
    } catch {
        return null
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

function getVisibleHeadings(root: HTMLElement, component: HTMLElement | null) {
    return Array.from(root.querySelectorAll("h2"))
        .filter((heading): heading is HTMLHeadingElement => {
            const title = normalizeWhitespace(heading.textContent || "")

            return (
                title.length > 0 &&
                !component?.contains(heading) &&
                isVisible(heading as HTMLElement)
            )
        })
        .sort((a, b) => getDocumentTop(a) - getDocumentTop(b))
}

function getVisibleH1s(root: ParentNode, component: HTMLElement | null) {
    return Array.from(root.querySelectorAll("h1"))
        .filter((heading): heading is HTMLHeadingElement => {
            const title = normalizeWhitespace(heading.textContent || "")

            return (
                title.length > 0 &&
                !component?.contains(heading) &&
                isVisible(heading as HTMLElement)
            )
        })
        .sort((a, b) => getDocumentTop(a) - getDocumentTop(b))
}

function findBlogStartElement(
    root: HTMLElement,
    component: HTMLElement | null,
    sections: TocSection[]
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

function findHeadingsLCA(headings: HTMLElement[]): HTMLElement | null {
    if (headings.length === 0) return null
    if (headings.length === 1) return headings[0].parentElement

    let candidate: HTMLElement | null = headings[0].parentElement

    while (
        candidate &&
        !headings.every((heading) => candidate!.contains(heading))
    ) {
        candidate = candidate.parentElement
    }

    return candidate
}

function findLastHeadingChild(
    lca: HTMLElement,
    headings: HTMLElement[]
): HTMLElement | null {
    let lastChild: HTMLElement | null = null

    for (let index = 0; index < lca.children.length; index++) {
        const child = lca.children[index]

        if (!(child instanceof HTMLElement)) continue
        if (
            headings.some(
                (heading) => child.contains(heading) || child === heading
            )
        ) {
            lastChild = child
        }
    }

    return lastChild
}

function measureTocLayoutMetrics(
    root: HTMLElement,
    sections: TocSection[],
    startElement: HTMLElement,
    scrollOffset: number
): TocLayoutMetrics {
    const maxScrollTop = getDocumentMaxScrollTop()
    const rootTop = getDocumentTop(root)
    const rootBottom = rootTop + root.getBoundingClientRect().height
    const sectionTops = sections.map((section) => getDocumentTop(section.element))
    const anchors: ProgressAnchor[] = sections.map((section, index) => ({
        position: section.position,
        scrollTop: clamp(sectionTops[index] - scrollOffset, 0, maxScrollTop),
    }))
    const lastScrollTop = anchors[anchors.length - 1]?.scrollTop || 0

    const headingElements = sections.map(
        (section) => section.element as HTMLElement
    )
    const lca = findHeadingsLCA(headingElements)
    const lastContentBlock = lca
        ? findLastHeadingChild(lca, headingElements)
        : null
    const lastSectionViewportEnd =
        sectionTops.length > 0
            ? sectionTops[sectionTops.length - 1] + window.innerHeight
            : rootBottom
    const contentEndTop = lastContentBlock
        ? getDocumentTop(lastContentBlock) +
          lastContentBlock.getBoundingClientRect().height
        : Math.max(rootBottom, lastSectionViewportEnd)
    const endScrollTop = clamp(
        Math.max(contentEndTop - window.innerHeight, lastScrollTop),
        0,
        maxScrollTop
    )

    anchors.push({
        position: 1,
        scrollTop: endScrollTop,
    })

    return {
        anchors,
        activationScrollTops: sectionTops.map((top) => top - scrollOffset - 1),
        startTop: getDocumentTop(startElement),
        contentEndTop,
    }
}

function findContentRoot(selector: string, component: HTMLElement | null) {
    const selectedRoot = queryElement(selector)

    if (selectedRoot && getVisibleHeadings(selectedRoot, component).length > 0) {
        return selectedRoot
    }

    const nearbyRoot = component?.closest(candidateSelector) as HTMLElement | null

    if (nearbyRoot && getVisibleHeadings(nearbyRoot, component).length > 0) {
        return nearbyRoot
    }

    const candidates: { candidate: HTMLElement; score: number }[] = []

    for (const candidate of document.querySelectorAll(candidateSelector)) {
        if (!(candidate instanceof HTMLElement)) continue
        if (component?.contains(candidate)) continue

        const headingCount = getVisibleHeadings(candidate, component).length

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

function getTextLengthBetween(
    root: HTMLElement,
    start: HTMLHeadingElement,
    end?: HTMLHeadingElement,
    rangeEnd?: HTMLElement | null
) {
    const range = document.createRange()

    try {
        range.setStartAfter(start)

        if (end) {
            range.setEndBefore(end)
        } else if (rangeEnd) {
            range.setEndAfter(rangeEnd)
        } else {
            range.setEnd(root, root.childNodes.length)
        }

        return normalizeWhitespace(range.toString()).length
    } catch {
        return 0
    } finally {
        range.detach()
    }
}

function getSections(root: HTMLElement, component: HTMLElement | null) {
    const h2Headings = getVisibleHeadings(root, component)
    const h1Heading = findBlogStartElement(root, component, [])
    const firstH2Top = h2Headings[0] ? getDocumentTop(h2Headings[0]) : Infinity
    const shouldIncludeH1 =
        h1Heading instanceof HTMLHeadingElement &&
        h1Heading.tagName.toLowerCase() === "h1" &&
        getDocumentTop(h1Heading) <= firstH2Top &&
        !h2Headings.includes(h1Heading)
    const headings = shouldIncludeH1 ? [h1Heading, ...h2Headings] : h2Headings

    if (headings.length === 0) return []

    const headingElements = headings as HTMLElement[]
    const lca = findHeadingsLCA(headingElements)
    const articleEndElement = lca
        ? findLastHeadingChild(lca, headingElements)
        : null

    const textLengths = headings.map((heading, index) => {
        return Math.max(
            getTextLengthBetween(
                root,
                heading,
                headings[index + 1],
                articleEndElement
            ),
            1
        )
    })
    const totalTextLength = textLengths.reduce((total, length) => total + length, 0)
    let consumedTextLength = 0

    return headings.map((heading, index) => {
        const section: TocSection = {
            title: normalizeWhitespace(heading.textContent || ""),
            id: ensureHeadingId(heading, index),
            position:
                totalTextLength > 0
                    ? clamp(consumedTextLength / totalTextLength)
                    : headings.length === 1
                      ? 0
                      : index / (headings.length - 1),
            element: heading,
        }

        consumedTextLength += textLengths[index]

        return section
    })
}

function getActiveIndexFromScrollTop(
    scrollTop: number,
    activationScrollTops: number[]
) {
    if (activationScrollTops.length === 0) return 0

    let low = 0
    let high = activationScrollTops.length - 1
    let activeIndex = 0

    while (low <= high) {
        const middle = Math.floor((low + high) / 2)

        if (scrollTop >= activationScrollTops[middle]) {
            activeIndex = middle
            low = middle + 1
        } else {
            high = middle - 1
        }
    }

    return activeIndex
}

function getProgressFromScrollTop(scrollTop: number, anchors: ProgressAnchor[]) {
    if (anchors.length === 0) return 0

    if (scrollTop <= anchors[0].scrollTop) {
        return anchors[0].position
    }

    for (let index = 0; index < anchors.length - 1; index++) {
        const current = anchors[index]
        const next = anchors[index + 1]

        if (scrollTop <= next.scrollTop) {
            const distance = next.scrollTop - current.scrollTop

            if (distance <= 0) return next.position

            return clamp(
                current.position +
                    ((scrollTop - current.scrollTop) / distance) *
                        (next.position - current.position)
            )
        }
    }

    return 1
}

function getScrollTopFromProgress(
    targetProgress: number,
    anchors: ProgressAnchor[]
) {
    if (anchors.length === 0) return 0
    const maxScrollTop = anchors.reduce(
        (max, anchor) => Math.max(max, anchor.scrollTop),
        0
    )

    if (targetProgress <= anchors[0].position) {
        return anchors[0].scrollTop
    }

    for (let index = 0; index < anchors.length - 1; index++) {
        const current = anchors[index]
        const next = anchors[index + 1]

        if (targetProgress <= next.position) {
            const distance = next.position - current.position

            if (distance <= 0) return next.scrollTop

            return clamp(
                current.scrollTop +
                    ((targetProgress - current.position) / distance) *
                        (next.scrollTop - current.scrollTop),
                0,
                maxScrollTop
            )
        }
    }

    return anchors[anchors.length - 1].scrollTop
}

function getProgressFromClientX(
    clientX: number,
    bar: HTMLElement,
    segmentLayout: TocSegmentLayout[]
) {
    const rect = bar.getBoundingClientRect()
    const x = clamp(clientX - rect.left, 0, rect.width)
    const lastLayout = segmentLayout[segmentLayout.length - 1]
    const layoutWidth = lastLayout ? lastLayout.left + lastLayout.width : 0

    if (segmentLayout.length > 0 && layoutWidth > 0 && rect.width > 0) {
        return getProgressFromVisualX(
            (x / rect.width) * layoutWidth,
            segmentLayout,
            layoutWidth
        )
    }

    return clamp(x / Math.max(rect.width, 1))
}

function getSectionIndexForProgress(
    targetProgress: number,
    sections: TocSection[]
) {
    if (sections.length === 0) return 0

    let nextIndex = 0

    for (let index = 0; index < sections.length; index++) {
        if (targetProgress >= sections[index].position) {
            nextIndex = index
        } else {
            break
        }
    }

    return nextIndex
}

function getTocSegments(sections: TocSection[]) {
    if (sections.length === 0) return []

    return sections.map((section, index): TocSegment => {
        const start = clamp(section.position)
        const nextStart =
            index < sections.length - 1
                ? clamp(sections[index + 1].position)
                : 1
        const end = clamp(nextStart, start, 1)

        return {
            section,
            index,
            start,
            end,
        }
    })
}

function getMinimumWidthSegmentLayout(
    segments: TocSegment[],
    barWidth: number,
    segmentGap: number,
    minSegmentWidth: number
) {
    if (segments.length === 0 || barWidth <= 0) return []

    const gapCount = Math.max(segments.length - 1, 0)
    const maxGap =
        gapCount > 0 ? Math.max(0, (barWidth - segments.length) / gapCount) : 0
    const effectiveGap = gapCount > 0 ? Math.min(segmentGap, maxGap) : 0
    const availableWidth = Math.max(0, barWidth - effectiveGap * gapCount)
    const effectiveMinWidth = Math.min(minSegmentWidth, availableWidth / segments.length)
    const weights = segments.map((segment) =>
        Math.max(segment.end - segment.start, 0)
    )
    const totalWeight = weights.reduce((total, weight) => total + weight, 0)
    const resolvedWeights =
        totalWeight > 0 ? weights : segments.map(() => 1 / segments.length)
    const widths = new Array<number>(segments.length).fill(0)
    const locked = new Array<boolean>(segments.length).fill(false)
    let remainingWidth = availableWidth
    let remainingWeight = resolvedWeights.reduce((total, weight) => total + weight, 0)

    while (remainingWidth > 0) {
        let changed = false

        for (let index = 0; index < segments.length; index++) {
            if (locked[index]) continue

            const unlockedCount = locked.filter((isLocked) => !isLocked).length
            const width =
                remainingWeight > 0
                    ? (remainingWidth * resolvedWeights[index]) / remainingWeight
                    : remainingWidth / Math.max(1, unlockedCount)

            if (width < effectiveMinWidth) {
                widths[index] = effectiveMinWidth
                locked[index] = true
                remainingWidth -= effectiveMinWidth
                remainingWeight -= resolvedWeights[index]
                changed = true
            }
        }

        if (!changed) break
    }

    const unlockedCount = locked.filter((isLocked) => !isLocked).length

    for (let index = 0; index < segments.length; index++) {
        if (locked[index]) continue

        widths[index] =
            remainingWeight > 0
                ? (remainingWidth * resolvedWeights[index]) / remainingWeight
                : remainingWidth / Math.max(1, unlockedCount)
    }

    let left = 0

    return segments.map((segment, index): TocSegmentLayout => {
        const layout = {
            segment,
            left,
            width: widths[index],
        }

        left += widths[index] + effectiveGap

        return layout
    })
}

function getVisualXFromProgress(
    targetProgress: number,
    segmentLayout: TocSegmentLayout[],
    barWidth: number
) {
    const progress = clamp(targetProgress)

    if (segmentLayout.length === 0 || barWidth <= 0) return progress * barWidth

    for (const layout of segmentLayout) {
        const { segment } = layout

        if (progress <= segment.start) return layout.left
        if (progress <= segment.end) {
            const segmentProgress = segment.end - segment.start

            if (segmentProgress <= 0) return layout.left + layout.width

            return (
                layout.left +
                clamp((progress - segment.start) / segmentProgress) * layout.width
            )
        }
    }

    return barWidth
}

function getProgressFromVisualX(
    visualX: number,
    segmentLayout: TocSegmentLayout[],
    barWidth: number
) {
    const x = clamp(visualX, 0, barWidth)

    if (segmentLayout.length === 0 || barWidth <= 0) {
        return clamp(x / Math.max(barWidth, 1))
    }

    for (const layout of segmentLayout) {
        const { segment } = layout
        const right = layout.left + layout.width

        if (x < layout.left) return segment.start

        if (x <= right) {
            const segmentProgress = segment.end - segment.start

            if (layout.width <= 0 || segmentProgress <= 0) return segment.end

            return clamp(
                segment.start + ((x - layout.left) / layout.width) * segmentProgress
            )
        }
    }

    return 1
}

function getSegmentBorderRadius(index: number, count: number, radius: number) {
    const isFirst = index === 0
    const isLast = index === count - 1

    return {
        borderTopLeftRadius: isFirst ? radius : 0,
        borderBottomLeftRadius: isFirst ? radius : 0,
        borderTopRightRadius: isLast ? radius : 0,
        borderBottomRightRadius: isLast ? radius : 0,
    }
}

function getInBarLabel(
    section: TocSection,
    index: number,
    mode: InBarLabelMode
) {
    return mode === "numbers" ? String(index + 1) : section.title
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 360
 * @framerIntrinsicHeight 48
 */
export default function MobileTableOfContents(props: Partial<TableOfContentsProps>) {
    const {
        contentSelector,
        inBarLabelMode,
        tapScrollMode,
        bottomOffset,
        scrollOffset,
        barHeight,
        barWidthPercent,
        barMaxWidth,
        barRadius,
        cardGap,
        cardRadius,
        cardBlur,
        trackBlur,
        trackBorderColor,
        trackBorderWidth,
        segmentGap,
        cardColor,
        textColor,
        zIndex,
        style,
    } = { ...defaultProps, ...props }

    const componentRef = React.useRef<HTMLElement | null>(null)
    const contentRootRef = React.useRef<HTMLElement | null>(null)
    const blogStartRef = React.useRef<HTMLElement | null>(null)
    const progressBarRef = React.useRef<HTMLDivElement | null>(null)
    const sectionsRef = React.useRef<TocSection[]>([])
    const layoutMetricsRef = React.useRef<TocLayoutMetrics | null>(null)
    const scrubStateRef = React.useRef<ScrubState | null>(null)
    const pagePointerStateRef = React.useRef<PagePointerState | null>(null)
    const animationFrameRef = React.useRef<number | null>(null)
    const rebuildFrameRef = React.useRef<number | null>(null)
    const layoutFrameRef = React.useRef<number | null>(null)
    const observerRef = React.useRef<MutationObserver | null>(null)
    const resizeObserverRef = React.useRef<ResizeObserver | null>(null)
    const prefersReducedMotion = useReducedMotion()

    const [sections, setSections] = React.useState<TocSection[]>([])
    const [progress, setProgress] = React.useState(0)
    const [activeIndex, setActiveIndex] = React.useState(0)
    const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)
    const [pinnedIndex, setPinnedIndex] = React.useState<number | null>(null)
    const [isScrubbing, setIsScrubbing] = React.useState(false)
    const [hasFocusInside, setHasFocusInside] = React.useState(false)
    const [isTocVisible, setIsTocVisible] = React.useState(false)
    const [progressBarWidth, setProgressBarWidth] = React.useState(0)

    const dismissCard = React.useCallback(() => {
        setIsScrubbing(false)
        setHasFocusInside(false)
        setHoveredIndex(null)
        setPinnedIndex(null)
        scrubStateRef.current = null
    }, [])

    const scheduleProgressUpdate = React.useCallback(() => {
        if (animationFrameRef.current !== null || typeof window === "undefined") {
            return
        }

        animationFrameRef.current = window.requestAnimationFrame(() => {
            animationFrameRef.current = null
            const root = contentRootRef.current
            const metrics = layoutMetricsRef.current

            if (!root || !metrics) {
                setProgress(0)
                setActiveIndex(0)
                setIsTocVisible(false)
                return
            }

            const viewportTop = window.scrollY
            const nextProgress = getProgressFromScrollTop(viewportTop, metrics.anchors)
            const nextIsTocVisible =
                viewportTop >= metrics.startTop &&
                viewportTop <= metrics.contentEndTop

            setProgress(nextProgress)

            setIsTocVisible((wasVisible) =>
                wasVisible === nextIsTocVisible ? wasVisible : nextIsTocVisible
            )

            if (!nextIsTocVisible) {
                dismissCard()
            }

            setActiveIndex((previousIndex) => {
                const nextIndex = getActiveIndexFromScrollTop(
                    viewportTop,
                    metrics.activationScrollTops
                )

                return nextIndex === previousIndex ? previousIndex : nextIndex
            })
        })
    }, [dismissCard])

    const updateLayoutMetrics = React.useCallback(() => {
        const root = contentRootRef.current
        const startElement = blogStartRef.current || root

        if (!root || !startElement) {
            layoutMetricsRef.current = null
            return
        }

        layoutMetricsRef.current = measureTocLayoutMetrics(
            root,
            sectionsRef.current,
            startElement,
            scrollOffset
        )
    }, [scrollOffset])

    const scheduleLayoutMetricsUpdate = React.useCallback(() => {
        if (layoutFrameRef.current !== null || typeof window === "undefined") {
            return
        }

        layoutFrameRef.current = window.requestAnimationFrame(() => {
            layoutFrameRef.current = null
            updateLayoutMetrics()
            scheduleProgressUpdate()
        })
    }, [scheduleProgressUpdate, updateLayoutMetrics])

    const rebuildSections = React.useCallback(() => {
        if (typeof window === "undefined" || typeof document === "undefined") return

        const component = componentRef.current
        const root = findContentRoot(contentSelector, component)
        const nextSections = getSections(root, component)

        contentRootRef.current = root
        blogStartRef.current = findBlogStartElement(root, component, nextSections)
        sectionsRef.current = nextSections
        updateLayoutMetrics()
        setSections(nextSections)
        setActiveIndex((index) => Math.min(index, Math.max(nextSections.length - 1, 0)))
        scheduleProgressUpdate()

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
            resizeObserverRef.current = new ResizeObserver(scheduleLayoutMetricsUpdate)
            resizeObserverRef.current.observe(root)
        }
    }, [
        contentSelector,
        scheduleLayoutMetricsUpdate,
        scheduleProgressUpdate,
        updateLayoutMetrics,
    ])

    React.useEffect(() => {
        if (typeof window === "undefined" || typeof document === "undefined") return

        rebuildSections()

        window.addEventListener("scroll", scheduleProgressUpdate, { passive: true })
        window.addEventListener("resize", scheduleLayoutMetricsUpdate)
        window.addEventListener("orientationchange", rebuildSections)

        return () => {
            window.removeEventListener("scroll", scheduleProgressUpdate)
            window.removeEventListener("resize", scheduleLayoutMetricsUpdate)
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

            if (layoutFrameRef.current !== null) {
                window.cancelAnimationFrame(layoutFrameRef.current)
                layoutFrameRef.current = null
            }

            layoutMetricsRef.current = null
        }
    }, [rebuildSections, scheduleLayoutMetricsUpdate, scheduleProgressUpdate])

    React.useEffect(() => {
        if (typeof window === "undefined") return

        const measureProgressBar = () => {
            const bar = progressBarRef.current

            if (!bar) return

            const width = bar.getBoundingClientRect().width

            setProgressBarWidth((currentWidth) =>
                Math.abs(currentWidth - width) < 0.5 ? currentWidth : width
            )
        }

        measureProgressBar()

        const bar = progressBarRef.current
        let observer: ResizeObserver | null = null

        if (bar && "ResizeObserver" in window) {
            observer = new ResizeObserver(measureProgressBar)
            observer.observe(bar)
        }

        window.addEventListener("resize", measureProgressBar)
        window.addEventListener("orientationchange", measureProgressBar)

        return () => {
            observer?.disconnect()
            window.removeEventListener("resize", measureProgressBar)
            window.removeEventListener("orientationchange", measureProgressBar)
        }
    }, [barMaxWidth, barWidthPercent, sections.length])

    React.useEffect(() => {
        if (typeof window === "undefined" || typeof document === "undefined") return

        const movementThreshold = 8

        const handlePointerDown = (event: PointerEvent) => {
            if (!isTocVisible) {
                pagePointerStateRef.current = null
                return
            }

            if (event.pointerType === "mouse" && event.button !== 0) {
                pagePointerStateRef.current = null
                return
            }

            const target = event.target
            const component = componentRef.current

            if (!component || !(target instanceof Node) || component.contains(target)) {
                pagePointerStateRef.current = null
                return
            }

            pagePointerStateRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
            }
        }

        const handlePageGestureMove = (
            pointerId: number,
            clientX: number,
            clientY: number
        ) => {
            const pagePointerState = pagePointerStateRef.current

            if (!pagePointerState || pagePointerState.pointerId !== pointerId) {
                return
            }

            const deltaX = clientX - pagePointerState.startX
            const deltaY = clientY - pagePointerState.startY
            const absX = Math.abs(deltaX)
            const absY = Math.abs(deltaY)

            if (absY >= movementThreshold && absY > absX) {
                dismissCard()
                pagePointerStateRef.current = null
            }
        }

        const handlePointerMove = (event: PointerEvent) => {
            handlePageGestureMove(event.pointerId, event.clientX, event.clientY)
        }

        const handlePointerUp = (event: PointerEvent) => {
            const pagePointerState = pagePointerStateRef.current

            if (!pagePointerState || pagePointerState.pointerId !== event.pointerId) {
                return
            }

            dismissCard()
            pagePointerStateRef.current = null
        }

        const handlePointerCancel = (event: PointerEvent) => {
            const pagePointerState = pagePointerStateRef.current

            if (!pagePointerState || pagePointerState.pointerId !== event.pointerId) {
                return
            }

            dismissCard()
            pagePointerStateRef.current = null
        }

        const handleTouchStart = (event: TouchEvent) => {
            if (!isTocVisible || event.changedTouches.length === 0) {
                pagePointerStateRef.current = null
                return
            }

            const target = event.target
            const component = componentRef.current

            if (!component || !(target instanceof Node) || component.contains(target)) {
                pagePointerStateRef.current = null
                return
            }

            const touch = event.changedTouches[0]

            pagePointerStateRef.current = {
                pointerId: touch.identifier,
                startX: touch.clientX,
                startY: touch.clientY,
            }
        }

        const handleTouchMove = (event: TouchEvent) => {
            const pagePointerState = pagePointerStateRef.current

            if (!pagePointerState) return

            for (let index = 0; index < event.changedTouches.length; index++) {
                const touch = event.changedTouches[index]

                if (touch.identifier === pagePointerState.pointerId) {
                    handlePageGestureMove(
                        touch.identifier,
                        touch.clientX,
                        touch.clientY
                    )
                    return
                }
            }
        }

        const handleTouchEnd = (event: TouchEvent) => {
            const pagePointerState = pagePointerStateRef.current

            if (!pagePointerState) return

            for (let index = 0; index < event.changedTouches.length; index++) {
                if (event.changedTouches[index].identifier === pagePointerState.pointerId) {
                    dismissCard()
                    pagePointerStateRef.current = null
                    return
                }
            }
        }

        window.addEventListener("pointerdown", handlePointerDown, true)
        window.addEventListener("pointermove", handlePointerMove, true)
        window.addEventListener("pointerup", handlePointerUp, true)
        window.addEventListener("pointercancel", handlePointerCancel, true)
        window.addEventListener("touchstart", handleTouchStart, true)
        window.addEventListener("touchmove", handleTouchMove, true)
        window.addEventListener("touchend", handleTouchEnd, true)
        window.addEventListener("touchcancel", handleTouchEnd, true)

        return () => {
            window.removeEventListener("pointerdown", handlePointerDown, true)
            window.removeEventListener("pointermove", handlePointerMove, true)
            window.removeEventListener("pointerup", handlePointerUp, true)
            window.removeEventListener("pointercancel", handlePointerCancel, true)
            window.removeEventListener("touchstart", handleTouchStart, true)
            window.removeEventListener("touchmove", handleTouchMove, true)
            window.removeEventListener("touchend", handleTouchEnd, true)
            window.removeEventListener("touchcancel", handleTouchEnd, true)
        }
    }, [dismissCard, isTocVisible])

    const showCard =
        isTocVisible &&
        sections.length > 0 &&
        (hoveredIndex !== null ||
            pinnedIndex !== null ||
            isScrubbing ||
            hasFocusInside)
    const indicatedIndex = clamp(
        hoveredIndex ?? pinnedIndex ?? activeIndex,
        0,
        Math.max(sections.length - 1, 0)
    )
    const indicatedSection = sections[indicatedIndex]
    const viewportBottomOffset = 16 + bottomOffset
    const visibleFillColor = progressFillColor
    const useNumberedInBarLabels = inBarLabelMode === "numbers"
    const tocSegments = React.useMemo(() => getTocSegments(sections), [sections])
    const clampedBarWidthPercent = clamp(barWidthPercent / 100, 0.1, 1) * 100
    const clampedSegmentGap = Math.max(0, segmentGap)
    const clampedTrackBorderWidth = Math.max(0, trackBorderWidth)
    const effectiveTrackBlur = Math.max(0, trackBlur)
    const tocSegmentLayout = React.useMemo(
        () =>
            getMinimumWidthSegmentLayout(
                tocSegments,
                progressBarWidth,
                clampedSegmentGap,
                minimumSegmentWidth
            ),
        [clampedSegmentGap, progressBarWidth, tocSegments]
    )
    const visualFillPercent =
        progressBarWidth > 0 && tocSegmentLayout.length > 0
            ? (getVisualXFromProgress(progress, tocSegmentLayout, progressBarWidth) /
                  progressBarWidth) *
              100
            : clamp(progress) * 100
    const fillClipPath = `inset(0 ${100 - clamp(visualFillPercent, 0, 100)}% 0 0)`
    const getSegmentWidthStyle = (segment: TocSegment) => {
        const segmentWidth = Math.max(segment.end - segment.start, 0)

        return segment.index < tocSegments.length - 1 && clampedSegmentGap > 0
            ? `max(1px, calc(${segmentWidth * 100}% - ${clampedSegmentGap}px))`
            : `${segmentWidth * 100}%`
    }
    const getSegmentVisualStyle = (segment: TocSegment): React.CSSProperties => {
        const layout = tocSegmentLayout[segment.index]

        if (progressBarWidth > 0 && layout) {
            return {
                left: layout.left,
                width: layout.width,
            }
        }

        return {
            left: `${segment.start * 100}%`,
            width: getSegmentWidthStyle(segment),
        }
    }
    const transition = prefersReducedMotion
        ? { duration: 0 }
        : { type: "spring", stiffness: 420, damping: 34, mass: 0.7 }
    const visibilityTransition = prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
    const backgroundTransition = prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
    const progressBarTransition = prefersReducedMotion
        ? { duration: 0 }
        : {
              duration: 0.18,
              ease: [0.22, 1, 0.36, 1],
              delay: isTocVisible ? 0.04 : 0,
          }

    const scrollToProgress = React.useCallback(
        (targetProgress: number, behavior: ScrollBehavior) => {
            if (typeof window === "undefined") return

            const root = contentRootRef.current
            const currentSections = sectionsRef.current
            let metrics = layoutMetricsRef.current

            if (!root || currentSections.length === 0) return
            if (!metrics) {
                updateLayoutMetrics()
                metrics = layoutMetricsRef.current
            }
            if (!metrics) return

            const top = getScrollTopFromProgress(
                clamp(targetProgress),
                metrics.anchors
            )
            const effectiveBehavior = prefersReducedMotion ? "auto" : behavior

            pagePointerStateRef.current = null

            window.scrollTo({
                top,
                behavior: effectiveBehavior,
            })
            scheduleProgressUpdate()
        },
        [prefersReducedMotion, scheduleProgressUpdate, updateLayoutMetrics]
    )

    const previewProgressFromClientX = React.useCallback(
        (clientX: number) => {
            const bar = progressBarRef.current
            const currentSections = sectionsRef.current

            if (!bar || currentSections.length === 0) return null

            const nextProgress = getProgressFromClientX(
                clientX,
                bar,
                tocSegmentLayout
            )

            setHoveredIndex(getSectionIndexForProgress(nextProgress, currentSections))

            return nextProgress
        },
        [tocSegmentLayout]
    )

    const applyProgressFromClientX = React.useCallback(
        (
            clientX: number,
            behavior: ScrollBehavior,
            mode: TapScrollMode = "precise",
            segmentIndex?: number
        ) => {
            const bar = progressBarRef.current
            const currentSections = sectionsRef.current

            if (!bar || currentSections.length === 0) return

            const preciseProgress = getProgressFromClientX(
                clientX,
                bar,
                tocSegmentLayout
            )
            const preciseIndex = getSectionIndexForProgress(
                preciseProgress,
                currentSections
            )
            const nextIndex =
                mode === "section-start"
                    ? clamp(
                          segmentIndex ?? preciseIndex,
                          0,
                          currentSections.length - 1
                      )
                    : preciseIndex
            const nextProgress =
                mode === "section-start"
                    ? currentSections[nextIndex]?.position ?? preciseProgress
                    : preciseProgress

            setHoveredIndex(nextIndex)
            setPinnedIndex(nextIndex)
            setProgress(preciseProgress)

            scrollToProgress(nextProgress, behavior)
        },
        [scrollToProgress, tocSegmentLayout]
    )

    const finishProgressInteraction = React.useCallback(
        (bar: HTMLDivElement | null, pointerId?: number) => {
            if (bar && pointerId !== undefined) {
                try {
                    if (bar.hasPointerCapture(pointerId)) {
                        bar.releasePointerCapture(pointerId)
                    }
                } catch {
                    // Pointer capture can already be gone after browser gesture cancelation.
                }
            }

            scrubStateRef.current = null
            setIsScrubbing(false)
        },
        []
    )

    const handleProgressPointerDown = React.useCallback(
        (event: React.PointerEvent<HTMLDivElement>) => {
            if (event.pointerType === "mouse" && event.button !== 0) return
            if (!isTocVisible) return

            pagePointerStateRef.current = null

            scrubStateRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                isDragging: false,
            }

            setIsScrubbing(true)
            previewProgressFromClientX(event.clientX)

            try {
                event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
                // Older embedded webviews can refuse capture for a completed pointer.
            }
        },
        [isTocVisible, previewProgressFromClientX]
    )

    const handleProgressPointerMove = React.useCallback(
        (event: React.PointerEvent<HTMLDivElement>) => {
            const scrubState = scrubStateRef.current

            if (!scrubState || scrubState.pointerId !== event.pointerId) {
                return
            }

            const deltaX = event.clientX - scrubState.startX
            const deltaY = event.clientY - scrubState.startY
            const absX = Math.abs(deltaX)
            const absY = Math.abs(deltaY)

            if (!scrubState.isDragging) {
                previewProgressFromClientX(event.clientX)

                if (absX < 6 && absY < 6) return

                if (absY > absX) {
                    finishProgressInteraction(event.currentTarget, event.pointerId)
                    setHoveredIndex(null)
                    return
                }

                scrubState.isDragging = true
            }

            event.preventDefault()
            applyProgressFromClientX(event.clientX, "auto")
        },
        [
            applyProgressFromClientX,
            finishProgressInteraction,
            previewProgressFromClientX,
        ]
    )

    const handleProgressPointerUp = React.useCallback(
        (
            event: React.PointerEvent<HTMLDivElement>,
            segmentIndex: number
        ) => {
            const scrubState = scrubStateRef.current

            if (!scrubState || scrubState.pointerId !== event.pointerId) return

            const wasDragging = scrubState.isDragging

            event.preventDefault()
            finishProgressInteraction(event.currentTarget, event.pointerId)
            applyProgressFromClientX(
                event.clientX,
                wasDragging ? "auto" : "smooth",
                wasDragging ? "precise" : tapScrollMode,
                segmentIndex
            )
        },
        [applyProgressFromClientX, finishProgressInteraction, tapScrollMode]
    )

    const handleProgressPointerCancel = React.useCallback(
        (event: React.PointerEvent<HTMLDivElement>) => {
            const scrubState = scrubStateRef.current

            if (!scrubState || scrubState.pointerId !== event.pointerId) return

            finishProgressInteraction(event.currentTarget, event.pointerId)
            setHoveredIndex(null)
        },
        [finishProgressInteraction]
    )

    const handleProgressKeyDown = React.useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            const step = event.shiftKey ? 0.1 : 0.04
            let nextProgress = progress

            switch (event.key) {
                case "ArrowLeft":
                case "ArrowDown":
                    nextProgress -= step
                    break
                case "ArrowRight":
                case "ArrowUp":
                    nextProgress += step
                    break
                case "PageDown":
                    nextProgress -= 0.16
                    break
                case "PageUp":
                    nextProgress += 0.16
                    break
                case "Home":
                    nextProgress = 0
                    break
                case "End":
                    nextProgress = 1
                    break
                default:
                    return
            }

            const clampedProgress = clamp(nextProgress)
            const currentSections = sectionsRef.current

            event.preventDefault()
            const nextIndex = getSectionIndexForProgress(
                clampedProgress,
                currentSections
            )

            setHoveredIndex(nextIndex)
            setPinnedIndex(nextIndex)
            setProgress(clampedProgress)

            scrollToProgress(clampedProgress, "smooth")
        },
        [progress, scrollToProgress]
    )

    if (sections.length === 0) {
        return null
    }

    return (
        <motion.nav
            ref={componentRef}
            aria-label="Blog post table of contents"
            aria-hidden={!isTocVisible}
            initial={false}
            animate={{
                y: isTocVisible ? 0 : 14,
            }}
            transition={visibilityTransition}
            onPointerLeave={() => {
                if (!scrubStateRef.current) {
                    setHoveredIndex(null)
                }
            }}
            onFocusCapture={() => setHasFocusInside(true)}
            onBlurCapture={() => {
                window.setTimeout(() => {
                    if (!componentRef.current?.contains(document.activeElement)) {
                        setHasFocusInside(false)
                        setHoveredIndex(null)
                    }
                }, 0)
            }}
            style={{
                ...style,
                position: "fixed",
                left: 0,
                right: 0,
                bottom: `calc(${viewportBottomOffset}px + env(safe-area-inset-bottom, 0px))`,
                width: "100vw",
                height: barHeight + 72,
                zIndex,
                fontFamily: tocTheme.fontFamily,
                pointerEvents: isTocVisible ? "auto" : "none",
            }}
        >
            <motion.div
                aria-hidden="true"
                initial={false}
                animate={{ opacity: isTocVisible ? 1 : 0 }}
                transition={backgroundTransition}
                style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: -viewportBottomOffset,
                    height: barHeight + viewportBottomOffset + 72,
                    zIndex: 0,
                    pointerEvents: "none",
                    background:
                        "linear-gradient(to top, rgba(8, 10, 14, 0.06) 0%, rgba(8, 10, 14, 0.026) 42%, rgba(8, 10, 14, 0) 100%), linear-gradient(to top, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.028) 48%, rgba(255, 255, 255, 0) 100%)",
                    backdropFilter: "blur(14px) saturate(1.05)",
                    WebkitBackdropFilter: "blur(14px) saturate(1.05)",
                    maskImage:
                        "linear-gradient(to top, black 0%, rgba(0, 0, 0, 0.78) 30%, rgba(0, 0, 0, 0.24) 68%, transparent 100%)",
                    WebkitMaskImage:
                        "linear-gradient(to top, black 0%, rgba(0, 0, 0, 0.78) 30%, rgba(0, 0, 0, 0.24) 68%, transparent 100%)",
                }}
            />

            <AnimatePresence>
                {showCard && indicatedSection ? (
                    <div
                        style={{
                            position: "absolute",
                            left: "50%",
                            bottom: barHeight + cardGap,
                            transform: "translateX(-50%)",
                            width: "max-content",
                            maxWidth: "min(95vw, 650px)",
                            zIndex: 2,
                        }}
                    >
                        <motion.div
                            key="current-section"
                            aria-live="polite"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={transition}
                            style={{
                                width: "max-content",
                                maxWidth: "min(95vw, 650px)",
                                minHeight: 44,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "8px 16px",
                                boxSizing: "border-box",
                                borderRadius: cardRadius,
                                background: cardColor,
                                color: textColor,
                                boxShadow:
                                    "0 10px 30px rgba(15, 23, 42, 0.10), 0 1px 0 rgba(255, 255, 255, 0.7) inset",
                                backdropFilter: `blur(${Math.max(0, cardBlur)}px)`,
                                WebkitBackdropFilter: `blur(${Math.max(0, cardBlur)}px)`,
                                fontSize: 13,
                                fontWeight: 500,
                                lineHeight: "18px",
                                letterSpacing: 0,
                                textAlign: "center",
                            }}
                        >
                            <span
                                style={{
                                    maxWidth: "calc(min(95vw, 650px) - 40px)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {indicatedSection.title}
                            </span>
                        </motion.div>
                    </div>
                ) : null}
            </AnimatePresence>

            <motion.div
                ref={progressBarRef}
                role="slider"
                tabIndex={isTocVisible ? 0 : -1}
                aria-label="Article progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                aria-valuetext={indicatedSection?.title || "Article progress"}
                onKeyDown={handleProgressKeyDown}
                onFocus={() => setHoveredIndex(activeIndex)}
                onBlur={() => setHoveredIndex(null)}
                initial={false}
                animate={{ opacity: isTocVisible ? 1 : 0 }}
                transition={progressBarTransition}
                style={{
                    position: "absolute",
                    left: "50%",
                    bottom: 0,
                    transform: "translateX(-50%)",
                    width: `${clampedBarWidthPercent}%`,
                    maxWidth: barMaxWidth,
                    height: barHeight,
                    overflow: "visible",
                    isolation: "isolate",
                    zIndex: 1,
                    borderRadius: barRadius,
                    background: "transparent",
                    cursor: "default",
                    touchAction: "pan-y",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                    WebkitTapHighlightColor: "transparent",
                    outlineOffset: 3,
                }}
            >
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 1,
                        borderRadius: barRadius,
                        pointerEvents: "none",
                        background: "rgba(255, 255, 255, 0.001)",
                        backdropFilter: `blur(${effectiveTrackBlur}px)`,
                        WebkitBackdropFilter: `blur(${effectiveTrackBlur}px)`,
                        overflow: "hidden",
                    }}
                />

                {tocSegments.map((segment) => {
                    const { section, index } = segment
                    const isHovered = index === hoveredIndex
                    const segmentRadius = getSegmentBorderRadius(
                        index,
                        tocSegments.length,
                        barRadius
                    )
                    const segmentVisualStyle = getSegmentVisualStyle(segment)

                    return (
                        <motion.div
                            key={`${section.title}-${index}`}
                            data-toc-segment="true"
                            title={section.title}
                            aria-hidden="true"
                            initial={false}
                            animate={{
                                scaleY: isHovered ? 1.08 : 1,
                                opacity: 1,
                            }}
                            transition={transition}
                            onPointerEnter={() => {
                                setHoveredIndex(index)
                            }}
                            onPointerMove={handleProgressPointerMove}
                            onPointerLeave={(event) => {
                                if (scrubStateRef.current) return

                                const nextTarget = event.relatedTarget as
                                    | Element
                                    | null

                                if (nextTarget?.closest?.("[data-toc-segment]")) {
                                    return
                                }

                                setHoveredIndex(null)
                            }}
                            onPointerDown={handleProgressPointerDown}
                            onPointerUp={(event) =>
                                handleProgressPointerUp(event, index)
                            }
                            onPointerCancel={handleProgressPointerCancel}
                            onLostPointerCapture={() => {
                                scrubStateRef.current = null
                                setIsScrubbing(false)
                            }}
                            style={{
                                position: "absolute",
                                left: segmentVisualStyle.left,
                                top: 0,
                                zIndex: 2,
                                width: segmentVisualStyle.width,
                                height: "100%",
                                padding: 0,
                                border:
                                    clampedTrackBorderWidth > 0
                                        ? `${clampedTrackBorderWidth}px solid ${trackBorderColor}`
                                        : 0,
                                boxSizing: "border-box",
                                ...segmentRadius,
                                transformOrigin: "center",
                                background: progressTrackBackground,
                                boxShadow: isHovered
                                    ? `0 -12px 30px rgba(15, 23, 42, 0.14), 0 0 0 1px ${trackBorderColor} inset`
                                    : "0 -10px 28px rgba(15, 23, 42, 0.10), 0 -1px 0 rgba(255, 255, 255, 0.62) inset",
                                overflow: "hidden",
                                cursor: "pointer",
                            }}
                        />
                    )
                })}

                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 3,
                        pointerEvents: "none",
                        clipPath: fillClipPath,
                        WebkitClipPath: fillClipPath,
                        transition: prefersReducedMotion
                            ? "none"
                            : "clip-path 160ms ease-out, -webkit-clip-path 160ms ease-out",
                        willChange: "clip-path",
                    }}
                >
                    {tocSegments.map((segment) => {
                        const { section, index } = segment
                        const segmentRadius = getSegmentBorderRadius(
                            index,
                            tocSegments.length,
                            barRadius
                        )
                        const segmentVisualStyle = getSegmentVisualStyle(segment)

                        return (
                            <div
                                key={`${section.title}-${index}-fill`}
                                style={{
                                    position: "absolute",
                                    left: segmentVisualStyle.left,
                                    top: 0,
                                    width: segmentVisualStyle.width,
                                    height: "100%",
                                    background: visibleFillColor,
                                    ...segmentRadius,
                                }}
                            />
                        )
                    })}
                </div>

                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 4,
                        pointerEvents: "none",
                    }}
                >
                    {tocSegments.map((segment) => {
                        const { section, index } = segment
                        const segmentVisualStyle = getSegmentVisualStyle(segment)
                        const label = getInBarLabel(
                            section,
                            index,
                            inBarLabelMode
                        )
                        const isFirstSegment = index === 0
                        const labelLeftPadding = useNumberedInBarLabels
                            ? isFirstSegment
                                ? 8
                                : 6
                            : isFirstSegment
                              ? 5
                              : 3

                        return (
                            <div
                                key={`${section.title}-${index}-label`}
                                style={{
                                    position: "absolute",
                                    left: segmentVisualStyle.left,
                                    top: 0,
                                    width: segmentVisualStyle.width,
                                    height: "100%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "flex-start",
                                    paddingTop: useNumberedInBarLabels ? 0 : 8,
                                    paddingRight: useNumberedInBarLabels ? 4 : 5,
                                    paddingBottom: useNumberedInBarLabels ? 0 : 8,
                                    paddingLeft: labelLeftPadding,
                                    boxSizing: "border-box",
                                    overflow: "hidden",
                                    maskImage: "linear-gradient(to right, black calc(100% - 24px), transparent 100%)",
                                    WebkitMaskImage: "linear-gradient(to right, black calc(100% - 24px), transparent 100%)",
                                }}
                            >
                                <span
                                    style={{
                                        display: "block",
                                        minWidth: 0,
                                        maxWidth: "100%",
                                        overflow: "hidden",
                                        whiteSpace: "nowrap",
                                        color: textColor,
                                        opacity: useNumberedInBarLabels
                                            ? 0.5
                                            : 0.72,
                                        fontSize: useNumberedInBarLabels ? 11 : 10,
                                        fontWeight: useNumberedInBarLabels ? 500 : 400,
                                        lineHeight: "18px",
                                        letterSpacing: useNumberedInBarLabels
                                            ? 0
                                            : 0.2,
                                        fontVariantNumeric: useNumberedInBarLabels
                                            ? "tabular-nums"
                                            : undefined,
                                    }}
                                >
                                    {label}
                                </span>
                            </div>
                        )
                    })}
                </div>
            </motion.div>

            <ol
                style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    padding: 0,
                    margin: -1,
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                    whiteSpace: "nowrap",
                    border: 0,
                    listStyle: "none",
                }}
            >
                {sections.map((section, index) => (
                    <li key={`${section.id}-link`}>
                        <a
                            href={`#${section.id}`}
                            aria-current={
                                index === activeIndex ? "location" : undefined
                            }
                        >
                            {section.title}
                        </a>
                    </li>
                ))}
            </ol>
        </motion.nav>
    )
}

MobileTableOfContents.defaultProps = defaultProps

addPropertyControls(MobileTableOfContents, {
    inBarLabelMode: {
        title: "Bar Labels",
        type: ControlType.Enum,
        defaultValue: defaultProps.inBarLabelMode,
        options: ["numbers", "headlines"],
        optionTitles: ["Numbers", "Headlines"],
    },
    tapScrollMode: {
        title: "Tap Scroll",
        type: ControlType.Enum,
        defaultValue: defaultProps.tapScrollMode,
        options: ["section-start", "precise"],
        optionTitles: ["Section Start", "Precise"],
    },
})
