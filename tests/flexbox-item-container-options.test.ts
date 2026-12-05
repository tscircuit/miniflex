import { expect, test } from "bun:test"
import { flexBoxLayout, type FlexBoxItem } from "../lib/flexBoxLayout"

test("FlexBoxItem accepts documented container options in typed layout trees", () => {
  const layoutTree: FlexBoxItem = {
    id: "root",
    width: 120,
    height: 100,
    flexBasis: 0,
    flexGrow: 0,
    flexShrink: 1,
    direction: "column",
    rowGap: 10,
    alignItems: "flex-start",
    justifyContent: "flex-end",
    children: [
      {
        id: "header",
        flexBasis: 20,
        flexGrow: 0,
        flexShrink: 0,
        width: 30,
      },
      {
        id: "rowGroup",
        width: 60,
        flexBasis: 30,
        flexGrow: 0,
        flexShrink: 0,
        direction: "row",
        columnGap: 6,
        alignItems: "flex-end",
        justifyContent: "space-between",
        children: [
          {
            id: "leftLeaf",
            flexBasis: 15,
            flexGrow: 0,
            flexShrink: 0,
            height: 8,
          },
          {
            id: "rightLeaf",
            flexBasis: 20,
            flexGrow: 0,
            flexShrink: 0,
            height: 12,
          },
        ],
      },
    ],
  }

  const layout = flexBoxLayout(layoutTree)

  expect(layout.header?.position).toEqual({ x: 0, y: 40 })
  expect(layout.header?.size).toEqual({ width: 30, height: 20 })
  expect(layout.rowGroup?.position).toEqual({ x: 0, y: 70 })
  expect(layout.rowGroup?.size).toEqual({ width: 60, height: 30 })
  expect(layout.leftLeaf?.position).toEqual({ x: 0, y: 22 })
  expect(layout.rightLeaf?.position).toEqual({ x: 40, y: 18 })
})
