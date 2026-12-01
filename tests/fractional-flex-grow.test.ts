import { expect, test } from "bun:test"
import { flexBoxLayout, type FlexBoxItem } from "../lib/flexBoxLayout"
import { RootFlexBox } from "../lib/minimal-flexbox"

test("single child with fractional flexGrow leaves remaining space unconsumed", () => {
  const root = new RootFlexBox(100, 30, { direction: "row" })
  const item = root.addChild({ flexBasis: 20, flexGrow: 0.4 })
  root.build()

  expect(item.size.width).toBeCloseTo(52, 8)
  expect(item.position.x).toBe(0)
})

test("fractional flexGrow sum below 1 distributes remaining space by justifyContent across row and column", () => {
  for (const direction of ["row", "column"] as const) {
    for (const justifyContent of [
      "flex-start",
      "center",
      "flex-end",
      "space-between",
    ] as const) {
      const root = new RootFlexBox(110, 110, {
        direction,
        columnGap: direction === "row" ? 10 : 0,
        rowGap: direction === "column" ? 10 : 0,
        justifyContent,
      })
      const a = root.addChild({ flexBasis: 10, flexGrow: 0.15 })
      const b = root.addChild({ flexBasis: 10, flexGrow: 0.35 })
      root.build()

      const main = direction === "row" ? "width" : "height"
      const axis = direction === "row" ? "x" : "y"

      // Available free space after bases (20) and gap (10) is 80.
      // Children take 0.15 * 80 = 12 and 0.35 * 80 = 28, leaving 40 units unallocated.
      expect(a.size[main]).toBeCloseTo(22, 8)
      expect(b.size[main]).toBeCloseTo(38, 8)

      const unallocated = 40
      const expectedFirst =
        justifyContent === "flex-start"
          ? 0
          : justifyContent === "center"
            ? unallocated / 2
            : justifyContent === "flex-end"
              ? unallocated
              : 0
      const expectedGap =
        justifyContent === "space-between" ? 10 + unallocated : 10

      expect(a.position[axis]).toBeCloseTo(expectedFirst, 8)
      expect(b.position[axis]).toBeCloseTo(expectedFirst + 22 + expectedGap, 8)
    }
  }
})

test("declarative nested flexBoxLayout keeps proportional full-fill when total flexGrow >= 1 and partial fill when < 1", () => {
  const tree: FlexBoxItem = {
    id: "root",
    width: 200,
    height: 100,
    flexBasis: 0,
    flexGrow: 0,
    flexShrink: 1,
    children: [
      { id: "partial", flexBasis: 20, flexGrow: 0.25, flexShrink: 1 },
      { id: "fixed", flexBasis: 80, flexGrow: 0, flexShrink: 1 },
    ],
  }
  const partialLayout = flexBoxLayout(tree)
  // Free space = 200 - 100 = 100; partial gets 20 + 25 = 45.
  expect(partialLayout.partial?.size.width).toBeCloseTo(45, 8)
  expect(partialLayout.fixed?.size.width).toBeCloseTo(80, 8)
  expect(partialLayout.fixed?.position.x).toBeCloseTo(45, 8)

  const exactSumRoot = new RootFlexBox(100, 40)
  const e1 = exactSumRoot.addChild({ flexBasis: 10, flexGrow: 0.5 })
  const e2 = exactSumRoot.addChild({ flexBasis: 10, flexGrow: 0.5 })
  exactSumRoot.build()
  expect(e1.size.width).toBeCloseTo(50, 8)
  expect(e2.size.width).toBeCloseTo(50, 8)

  const overSumRoot = new RootFlexBox(100, 40)
  const o1 = overSumRoot.addChild({ flexBasis: 20, flexGrow: 1 })
  const o2 = overSumRoot.addChild({ flexBasis: 0, flexGrow: 3 })
  overSumRoot.build()
  expect(o1.size.width).toBeCloseTo(40, 8)
  expect(o2.size.width).toBeCloseTo(60, 8)
})
