import type {
  Align,
  Direction,
  FlexStyle,
  Justify,
  Position,
  Size,
} from "./types"

export interface FlexBoxItem extends FlexStyle {
  children?: FlexBoxItem[]
}

type LayoutEntry = { position: Position; size: Size }

interface LayoutState {
  counter: number
  // Shared, append-only stack of entry objects. A parent reserves its
  // children's slots up front; descendants only ever push after them.
  scratch: LayoutEntry[]
}

// Match `{ ...defaultStyle, ...item }`: only own enumerable props count.
// Plain objects (the norm) can use `in` directly; exotic prototypes are
// normalized once with a spread so inherited props are ignored.
function normalizeItem(item: any): any {
  if (item === null || typeof item !== "object") {
    return item
  }
  const proto = Object.getPrototypeOf(item)
  if (proto === Object.prototype || proto === null) {
    return item
  }
  return { ...item }
}

function crossPosition(
  alignSelf: string,
  containerCross: number,
  size: number,
): number {
  if (alignSelf === "flex-end") return containerCross - size
  if (alignSelf === "center") return (containerCross - size) / 2
  return 0
}

function layoutChildren(
  children: any[],
  containerWidth: number,
  containerHeight: number,
  direction: Direction,
  columnGap: number,
  rowGap: number,
  justifyContent: Justify,
  alignItems: Align,
  map: Record<string, LayoutEntry>,
  state: LayoutState,
): void {
  const n = children.length
  const horizontal = direction.startsWith("row")
  const mainGap = horizontal ? columnGap : rowGap
  const containerMain = horizontal ? containerWidth : containerHeight
  const containerCross = horizontal ? containerHeight : containerWidth
  const gapTotal = mainGap * (n > 1 ? n - 1 : 0)

  let totalBasis = 0
  let totalGrow = 0
  let totalShrink = 0
  for (let i = 0; i < n; i++) {
    const c = normalizeItem(children[i])
    totalBasis += "flexBasis" in c ? c.flexBasis : 0
    totalGrow += "flexGrow" in c ? c.flexGrow : 0
    totalShrink += "flexShrink" in c ? c.flexShrink : 1
  }

  const freeSpace = containerMain - totalBasis - gapTotal
  const growFree = freeSpace > 0 && totalGrow > 0
  const shrinkFree = freeSpace < 0 && totalShrink > 0

  const scratch = state.scratch
  const base = scratch.length
  let occupiedSum = 0

  // Resolve main + cross sizes for every child.
  for (let i = 0; i < n; i++) {
    const c = normalizeItem(children[i])
    let main = "flexBasis" in c ? c.flexBasis : 0
    if (growFree) {
      main += (freeSpace * ("flexGrow" in c ? c.flexGrow : 0)) / totalGrow
    } else if (shrinkFree) {
      main += (freeSpace * ("flexShrink" in c ? c.flexShrink : 1)) / totalShrink
      if (main < 0) main = 0
    }
    occupiedSum += main

    const alignSelf = "alignSelf" in c ? c.alignSelf : "auto"
    const effectiveAlign = alignSelf !== "auto" ? alignSelf : alignItems
    const explicitCross = horizontal
      ? "height" in c
        ? c.height
        : undefined
      : "width" in c
        ? c.width
        : undefined
    const kids = c.children
    const container = kids !== undefined && kids !== null && kids.length > 0
    let width: number
    let height: number
    if (horizontal) {
      width = main
      height =
        explicitCross !== undefined
          ? explicitCross
          : effectiveAlign === "stretch"
            ? containerCross
            : container
              ? (c.height ?? 0)
              : 0
    } else {
      height = main
      width =
        explicitCross !== undefined
          ? explicitCross
          : effectiveAlign === "stretch"
            ? containerCross
            : container
              ? (c.width ?? 0)
              : 0
    }
    scratch.push({ position: { x: 0, y: 0 }, size: { width, height } })
  }

  const remaining = containerMain - (occupiedSum + gapTotal)
  let leading = 0
  let between = mainGap
  switch (justifyContent) {
    case "flex-end":
      leading = remaining
      break
    case "center":
      leading = remaining / 2
      break
    case "space-between":
      between = n > 1 ? mainGap + remaining / (n - 1) : 0
      break
    case "space-around":
      between = mainGap + remaining / n
      leading = between / 2
      break
    case "space-evenly":
      between = mainGap + remaining / (n + 1)
      leading = between
      break
  }

  const reverse = direction.endsWith("reverse")
  const isRow = direction === "row"
  const isColumn = direction === "column"
  let cursor = leading
  for (let k = 0; k < n; k++) {
    const i = reverse ? n - 1 - k : k
    const c = normalizeItem(children[i])
    const entry = scratch[base + i]!
    const alignSelf = "alignSelf" in c ? c.alignSelf : "auto"
    const effectiveAlign = alignSelf !== "auto" ? alignSelf : alignItems
    if (horizontal) {
      entry.position.x = isRow
        ? cursor
        : containerMain - cursor - entry.size.width
      entry.position.y = crossPosition(
        effectiveAlign,
        containerCross,
        entry.size.height,
      )
      cursor += entry.size.width + between
    } else {
      entry.position.y = isColumn
        ? cursor
        : containerMain - cursor - entry.size.height
      entry.position.x = crossPosition(
        effectiveAlign,
        containerCross,
        entry.size.width,
      )
      cursor += entry.size.height + between
    }
  }

  // Emit in the same pre-order as the old RootFlexBox#_collectLayout walk:
  // each child's entry is recorded before descending into its subtree.
  for (let i = 0; i < n; i++) {
    const c = normalizeItem(children[i])
    const entry = scratch[base + i]!
    const id = c.id ?? `_$$${state.counter++}`
    map[id] = entry
    const kids = c.children
    if (kids !== undefined && kids !== null && kids.length > 0) {
      layoutChildren(
        kids,
        entry.size.width,
        entry.size.height,
        c.direction ?? "row",
        c.columnGap ?? 0,
        c.rowGap ?? 0,
        c.justifyContent ?? "flex-start",
        c.alignItems ?? "stretch",
        map,
        state,
      )
    }
  }
}

/**
 * Lay out a declarative flex tree.
 *
 * Computes sizes/positions directly over the item tree instead of first
 * materializing a `RootFlexBox`/`FlexBox`/`FlexElement` object graph with
 * per-node style spreads and closures. The returned map has the same keys,
 * insertion order, numeric values and duplicate/auto-id behaviour as before.
 */
export const flexBoxLayout = (
  parent: FlexBoxItem,
): Record<string, { position: Position; size: Size }> => {
  const map: Record<string, { position: Position; size: Size }> = {}
  const children = parent.children
  if (children && children.length > 0) {
    layoutChildren(
      children,
      parent.width ?? 0,
      parent.height ?? 0,
      (parent as any).direction ?? "row",
      (parent as any).columnGap ?? 0,
      (parent as any).rowGap ?? 0,
      (parent as any).justifyContent ?? "flex-start",
      (parent as any).alignItems ?? "stretch",
      map,
      { counter: 0, scratch: [] },
    )
  }
  return map
}
