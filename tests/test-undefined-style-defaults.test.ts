import { expect, test } from "bun:test"
import { FlexBox, RootFlexBox, flexBoxLayout } from "../lib"

test("leaf element keeps defaults when optional style properties are undefined (#8)", () => {
  // flexBasis: undefined -> should fall back to 0 (not NaN)
  const rootBasis = new RootFlexBox(100, 50)
  const cBasis = rootBasis.addChild({ flexBasis: undefined, flexGrow: 1 })
  const cAfterBasis = rootBasis.addChild({ flexBasis: 20 })
  rootBasis.build()
  expect(cBasis.size.width).toBe(80)
  expect(cAfterBasis.position.x).toBe(80)
  expect(cAfterBasis.size.width).toBe(20)

  // flexGrow: undefined -> should fall back to 0 (not NaN blocking siblings)
  const rootGrow = new RootFlexBox(100, 50)
  const cGrowUndef = rootGrow.addChild({ flexBasis: 20, flexGrow: undefined })
  const cGrowSibling = rootGrow.addChild({ flexBasis: 20, flexGrow: 1 })
  rootGrow.build()
  expect(cGrowUndef.size.width).toBe(20)
  expect(cGrowSibling.size.width).toBe(80)
  expect(cGrowSibling.position.x).toBe(20)

  // flexShrink: undefined -> should fall back to 1 (shrinks when overflowing)
  const rootShrink = new RootFlexBox(100, 50)
  const cShrink1 = rootShrink.addChild({ flexBasis: 80, flexShrink: undefined })
  const cShrink2 = rootShrink.addChild({ flexBasis: 80, flexShrink: 1 })
  rootShrink.build()
  expect(cShrink1.size.width).toBe(50)
  expect(cShrink2.size.width).toBe(50)
  expect(cShrink2.position.x).toBe(50)

  // alignSelf: undefined -> should fall back to "auto" (inherits container stretch)
  const rootAlign = new RootFlexBox(100, 50, { alignItems: "stretch" })
  const cAlign = rootAlign.addChild({ flexBasis: 40, alignSelf: undefined })
  rootAlign.build()
  expect(cAlign.size.height).toBe(50)
  expect(cAlign.position.y).toBe(0)
})

test("nested FlexBox keeps defaults when optional style properties are undefined (#8)", () => {
  // flexBasis: undefined on nested FlexBox
  const rootBasis = new RootFlexBox(100, 50)
  const boxBasis = new FlexBox(0, 0)
  rootBasis.addChild(boxBasis, { flexBasis: undefined, flexGrow: 1 })
  const leafAfter = rootBasis.addChild({ flexBasis: 20 })
  rootBasis.build()
  expect(boxBasis.size.width).toBe(80)
  expect(leafAfter.position.x).toBe(80)

  // flexGrow: undefined on nested FlexBox
  const rootGrow = new RootFlexBox(100, 50)
  const boxGrow = new FlexBox(0, 0)
  rootGrow.addChild(boxGrow, { flexBasis: 20, flexGrow: undefined })
  const siblingGrow = rootGrow.addChild({ flexBasis: 20, flexGrow: 1 })
  rootGrow.build()
  expect(boxGrow.size.width).toBe(20)
  expect(siblingGrow.size.width).toBe(80)

  // flexShrink: undefined on nested FlexBox
  const rootShrink = new RootFlexBox(100, 50)
  const boxShrink = new FlexBox(0, 0)
  rootShrink.addChild(boxShrink, { flexBasis: 80, flexShrink: undefined })
  const siblingShrink = rootShrink.addChild({ flexBasis: 80, flexShrink: 1 })
  rootShrink.build()
  expect(boxShrink.size.width).toBe(50)
  expect(siblingShrink.size.width).toBe(50)

  // alignSelf: undefined on nested FlexBox
  const rootAlign = new RootFlexBox(100, 50, { alignItems: "stretch" })
  const boxAlign = new FlexBox(0, 0)
  rootAlign.addChild(boxAlign, { flexBasis: 40, alignSelf: undefined })
  rootAlign.build()
  expect(boxAlign.size.height).toBe(50)
})

test("explicit zero style values remain preserved alongside undefined properties (#8)", () => {
  const root = new RootFlexBox(100, 50)
  const noShrink = root.addChild({
    flexBasis: 80,
    flexShrink: 0,
    flexGrow: undefined,
  })
  const shrinkable = root.addChild({
    flexBasis: 80,
    flexShrink: undefined,
    flexGrow: 0,
  })
  root.build()
  expect(noShrink.size.width).toBe(80)
  expect(shrinkable.size.width).toBe(20)

  const layout = flexBoxLayout({
    width: 100,
    height: 50,
    flexGrow: 0,
    flexShrink: 1,
    flexBasis: 0,
    children: [
      {
        id: "a",
        flexBasis: 20,
        flexGrow: 0,
        flexShrink: 1,
        alignSelf: undefined,
      },
      {
        id: "b",
        flexBasis: 20,
        flexGrow: 1,
        flexShrink: 1,
        alignSelf: undefined,
      },
    ],
  })
  expect(layout.a?.size).toEqual({ width: 20, height: 50 })
  expect(layout.b?.size).toEqual({ width: 80, height: 50 })
  expect(layout.b?.position).toEqual({ x: 20, y: 0 })
})
