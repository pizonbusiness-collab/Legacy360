import { describe, expect, it } from "vitest";
import {
  TIP_DELAY_MS,
  avoidBox,
  unionBox,
  TIP_HEIGHT,
  TIP_VISIBLE_MS,
  linaTips,
  parseTipId,
  placeTip,
  tipAnchor,
} from "@/lib/lina-tips";

const screen = { width: 1364, height: 951 };

describe("Lina hover tips", () => {
  it("waits one second before showing", () => {
    expect(TIP_DELAY_MS).toBe(1000);
  });

  it("uses the pose asked for each area", () => {
    expect(linaTips.scan.pose).toBe("/lina/explicando.png");
    expect(linaTips.validation.pose).toBe("/lina/prancheta.png");
    expect(linaTips.jurisdictions.pose).toBe("/lina/comparando.png");
    expect(linaTips.audit.pose).toBe("/lina/bracos-cruzados.png");
    expect(linaTips.express.pose).toBe("/lina/comemorando.png");
    expect(linaTips.portal.pose).toBe("/lina/pensando.png");
    expect(linaTips.alert.pose).toBe("/lina/alerta.png");
    expect(linaTips.fees.pose).toBe("/lina/cofrinho.png");
    expect(linaTips.identity.pose).toBe("/lina/ola.png");
  });

  it("hides by itself three seconds after showing", () => {
    expect(TIP_VISIBLE_MS).toBe(3000);
  });

  it("accepts every registered tip, including the Estados page", () => {
    expect(parseTipId("lifecycle")).toBe("lifecycle");
    for (const id of Object.keys(linaTips)) {
      expect(parseTipId(id)).toBe(id);
    }
  });

  it("ignores unknown tip names", () => {
    expect(parseTipId("fees")).toBe("fees");
    expect(parseTipId("planning")).toBe("planning");
    expect(parseTipId("other")).toBeNull();
  });

  it("never leaves the screen and never covers its target", () => {
    const targets = [
      { left: 16, top: 150, width: 250, height: 44 },
      { left: 1250, top: 14, width: 100, height: 36 },
      { left: 600, top: 900, width: 200, height: 44 },
      { left: 0, top: 0, width: 80, height: 30 },
    ];
    for (const target of targets) {
      for (const beside of [true, false]) {
        const spot = placeTip(target, screen, beside);
        expect(spot.left).toBeGreaterThanOrEqual(8);
        expect(spot.left + spot.width).toBeLessThanOrEqual(screen.width - 8);
        expect(spot.top).toBeGreaterThanOrEqual(8);
        expect(spot.top + TIP_HEIGHT).toBeLessThanOrEqual(screen.height - 8);
        const clear =
          spot.top + TIP_HEIGHT <= target.top ||
          spot.top >= target.top + target.height ||
          spot.left >= target.left + target.width ||
          spot.left + spot.width <= target.left;
        expect(clear).toBe(true);
      }
    }
  });

  it("anchors a large area at the pointer and a small one at its edge", () => {
    const small = { left: 10, top: 10, width: 200, height: 44 };
    expect(tipAnchor(small, { x: 50, y: 20 })).toEqual(small);
    const large = { left: 0, top: 0, width: 1100, height: 900 };
    expect(tipAnchor(large, { x: 500, y: 400 })).toEqual({
      left: 486,
      top: 386,
      width: 28,
      height: 28,
    });
  });

  it("fits a narrow phone screen", () => {
    const spot = placeTip(
      { left: 10, top: 300, width: 300, height: 44 },
      { width: 320, height: 640 },
      false,
    );
    expect(spot.width).toBe(304);
    expect(spot.left).toBe(8);
  });

  it("never covers the tabs and the notice strip below them", () => {
    const strip = unionBox([
      { left: 300, top: 400, width: 500, height: 44 },
      { left: 300, top: 460, width: 1000, height: 140 },
    ]);
    expect(strip).toEqual({ left: 300, top: 400, width: 1000, height: 200 });
    if (strip === null) {
      return;
    }
    const moved = avoidBox({ left: 400, top: 450, width: 320 }, strip, screen);
    expect(moved.top + TIP_HEIGHT).toBeLessThanOrEqual(strip.top);
    const low = avoidBox({ left: 400, top: 30, width: 320 }, { ...strip, top: 20 }, screen);
    expect(low.top).toBeGreaterThanOrEqual(220);
    const untouched = { left: 400, top: 700, width: 320 };
    expect(avoidBox(untouched, strip, screen)).toEqual(untouched);
  });
});
