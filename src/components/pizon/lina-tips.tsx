import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import {
  TIP_DELAY_MS,
  TIP_VISIBLE_MS,
  avoidBox,
  linaTips,
  parseTipId,
  placeTip,
  tipAnchor,
  unionBox,
} from "@/lib/lina-tips";
import type { LinaTipId } from "@/lib/lina-tips";

interface ShownTip {
  id: LinaTipId;
  left: number;
  top: number;
  width: number;
}

// One listener for the whole app: any element marked with data-lina-tip gets Lina's card
// after the pointer rests on it for a second, and the card leaves by itself three seconds
// later. The card ignores the pointer, so it never blocks a click.
export function LinaSmartTooltip({ enabled }: { enabled: boolean }): ReactElement | null {
  const [shown, setShown] = useState<ShownTip | null>(null);

  useEffect(() => {
    const active = enabled && window.matchMedia("(hover: hover)").matches;
    let timer: number | undefined;
    let current: HTMLElement | null = null;
    const hide = (): void => {
      window.clearTimeout(timer);
      current = null;
      setShown(null);
    };
    const pointer = { x: -1, y: -1 };
    const probe = (): void => {
      const target =
        document
          .elementFromPoint(pointer.x, pointer.y)
          ?.closest<HTMLElement>("[data-lina-tip]") ?? null;
      if (target === current) {
        return;
      }
      hide();
      const id = parseTipId(target?.dataset["linaTip"]);
      if (target === null || id === null) {
        return;
      }
      current = target;
      timer = window.setTimeout(() => {
        const box = tipAnchor(target.getBoundingClientRect(), pointer);
        const beside = window.innerWidth >= 768 && target.closest(".sidebar") !== null;
        const screen = { width: window.innerWidth, height: window.innerHeight };
        const spot = placeTip(box, screen, beside);
        // Strips marked data-lina-clear (tabs, notices) stay readable: the card moves off them.
        const strip = unionBox(
          Array.from(target.querySelectorAll<HTMLElement>("[data-lina-clear]"), (item) =>
            item.getBoundingClientRect(),
          ),
        );
        setShown({ id, ...(strip === null ? spot : avoidBox(spot, strip, screen)) });
        // The area stays "current", so the card only returns after the pointer visits another one.
        timer = window.setTimeout(() => {
          setShown(null);
        }, TIP_VISIBLE_MS);
      }, TIP_DELAY_MS);
    };
    const over = (event: MouseEvent): void => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      probe();
    };
    // Scrolling moves the page under a resting pointer: restart the wait for what is there now.
    const scrolled = (): void => {
      hide();
      probe();
    };
    if (active) {
      document.addEventListener("mouseover", over);
      document.addEventListener("mousedown", hide);
      document.addEventListener("keydown", hide);
      document.addEventListener("scroll", scrolled, true);
      document.documentElement.addEventListener("mouseleave", hide);
    }
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseover", over);
      document.removeEventListener("mousedown", hide);
      document.removeEventListener("keydown", hide);
      document.removeEventListener("scroll", scrolled, true);
      document.documentElement.removeEventListener("mouseleave", hide);
    };
  }, [enabled]);

  if (!enabled || shown === null) {
    return null;
  }
  const tip = linaTips[shown.id];
  return (
    <div
      role="tooltip"
      className="lina-tip"
      style={{ left: shown.left, top: shown.top, width: shown.width }}
    >
      <img src={tip.pose} alt="" className="h-24 w-auto shrink-0 object-contain" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-primary">Dica da Lina</p>
        <p className="mt-1 text-sm leading-5">{tip.text}</p>
      </div>
    </div>
  );
}
