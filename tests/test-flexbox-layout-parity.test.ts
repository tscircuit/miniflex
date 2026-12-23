import { describe, expect, it } from "bun:test"
import { type FlexBoxItem, flexBoxLayout } from "../lib/flexBoxLayout"

// `FlexBoxItem` does not yet declare container options (direction, gaps,
// justifyContent, alignItems), so parity inputs are passed through untyped.
const layoutOf = (input: unknown) => flexBoxLayout(input as FlexBoxItem)

describe("flexBoxLayout parity cases", () => {
  it("treats an empty children array as a leaf", () => {
    const layout = layoutOf({
      id: "root",
      width: 200,
      height: 50,
      direction: "row",
      children: [
        {
          id: "a",
          children: [],
          width: 30,
          height: 20,
          flexBasis: 40,
          flexGrow: 1,
          flexShrink: 1,
        },
      ],
    })

    expect(layout).toEqual({
      a: { position: { x: 0, y: 0 }, size: { width: 200, height: 20 } },
    })
  })

  it("lets an explicit undefined flexGrow override the default instead of growing", () => {
    const layout = layoutOf({
      id: "root",
      width: 200,
      height: 50,
      direction: "row",
      alignItems: "center",
      children: [
        {
          id: "a",
          flexGrow: undefined,
          flexShrink: 1,
          flexBasis: 30,
          height: 10,
        },
        { id: "b", flexGrow: 1, flexShrink: 1, flexBasis: 30, height: 10 },
      ],
    })

    expect(layout).toEqual({
      a: { position: { x: 0, y: 20 }, size: { width: 30, height: 10 } },
      b: { position: { x: 30, y: 20 }, size: { width: 30, height: 10 } },
    })
  })

  it("mirrors row-reverse positions while keeping original map key order", () => {
    const layout = layoutOf({
      id: "root",
      width: 100,
      height: 20,
      direction: "row-reverse",
      alignItems: "flex-start",
      children: [
        { id: "c1", flexBasis: 10, flexGrow: 0, flexShrink: 1 },
        { id: "c2", flexBasis: 10, flexGrow: 0, flexShrink: 1 },
        { id: "c3", flexBasis: 10, flexGrow: 0, flexShrink: 1 },
      ],
    })

    expect(Object.keys(layout)).toEqual(["c1", "c2", "c3"])
    expect(layout).toEqual({
      c1: { position: { x: 70, y: 0 }, size: { width: 10, height: 0 } },
      c2: { position: { x: 80, y: 0 }, size: { width: 10, height: 0 } },
      c3: { position: { x: 90, y: 0 }, size: { width: 10, height: 0 } },
    })
  })

  it("lets the last duplicate id win", () => {
    const layout = layoutOf({
      id: "root",
      width: 100,
      height: 20,
      direction: "row",
      children: [
        { id: "x", flexBasis: 10, flexGrow: 0, flexShrink: 1 },
        { id: "x", flexBasis: 20, flexGrow: 0, flexShrink: 1 },
      ],
    })

    expect(layout).toEqual({
      x: { position: { x: 10, y: 0 }, size: { width: 20, height: 20 } },
    })
  })

  it("generates auto ids in pre-order", () => {
    const layout = layoutOf({
      id: "root",
      width: 100,
      height: 20,
      direction: "row",
      children: [
        {
          width: 50,
          height: 20,
          direction: "column",
          flexBasis: 50,
          flexGrow: 0,
          flexShrink: 1,
          children: [
            { flexBasis: 10, flexGrow: 0, flexShrink: 1, width: 50, height: 5 },
          ],
        },
        { flexBasis: 10, flexGrow: 0, flexShrink: 1 },
      ],
    })

    expect(Object.keys(layout)).toEqual(["_$$0", "_$$1", "_$$2"])
    expect(layout).toEqual({
      _$$0: { position: { x: 0, y: 0 }, size: { width: 50, height: 20 } },
      _$$1: { position: { x: 0, y: 0 }, size: { width: 50, height: 10 } },
      _$$2: { position: { x: 50, y: 0 }, size: { width: 10, height: 20 } },
    })
  })

  it("lays out a nested non-stretched column container", () => {
    const layout = layoutOf({
      id: "root",
      width: 100,
      height: 60,
      direction: "column",
      alignItems: "flex-start",
      children: [
        {
          id: "box",
          width: 60,
          height: 40,
          direction: "row",
          alignItems: "flex-end",
          columnGap: 5,
          justifyContent: "space-between",
          flexBasis: 20,
          flexGrow: 0,
          flexShrink: 1,
          children: [
            { id: "k1", flexBasis: 10, flexGrow: 0, flexShrink: 1, height: 8 },
            { id: "k2", flexBasis: 10, flexGrow: 0, flexShrink: 1, height: 8 },
          ],
        },
      ],
    })

    expect(layout).toEqual({
      box: { position: { x: 0, y: 0 }, size: { width: 60, height: 20 } },
      k1: { position: { x: 0, y: 12 }, size: { width: 10, height: 8 } },
      k2: { position: { x: 50, y: 12 }, size: { width: 10, height: 8 } },
    })
  })
})
