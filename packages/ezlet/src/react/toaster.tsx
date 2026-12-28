import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getStackTransform } from "../animation/geometry";
import { exitSpring, expandSpring, reducedMotionTransition, stackSpring } from "../animation/springs";
import { setDefaultDuration } from "../core/store";
import { holdTimers } from "../core/toast";
import type { ToasterProps, ToastId, ToastT } from "../core/types";
import { cx } from "../styles/utils";
import { Ezlet, type PillSize } from "./ezlet";
import { useHoldWhileHidden, useToasts } from "./hooks";

/** Visible offset of each collapsed card sitting behind the front one. */
const PEEK = 14;
/** Fallback height before a toast has been measured. */
const DEFAULT_HEIGHT = 40;

function getVerticalSide(position: NonNullable<ToasterProps["position"]>) {
  return position.startsWith("bottom") ? "bottom" : "top";
}

function getVisibleToasts(toasts: readonly ToastT[], limit: number) {
  return toasts.filter((item) => item.status === "visible").slice(0, limit);
}

export function Toaster({
  portalTarget,
  position = "top-center",
  theme = "system",
  visibleToasts = 3,
  expand,
  gap = 14,
  offset = 16,
  duration,
  className,
  classNames,
  icons,
  renderToast,
  transition,
}: ToasterProps) {
  const toasts = useToasts();
  const [hovered, setHovered] = useState(false);
  const [sizes, setSizes] = useState<Record<string, PillSize>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const verticalSide = getVerticalSide(position);
  // `expand` forces the list open; otherwise hovering expands it.
  const expanded = expand || hovered;
  const stackTransition = shouldReduceMotion ? reducedMotionTransition : (transition?.stack ?? stackSpring);
  const itemTransition = shouldReduceMotion ? reducedMotionTransition : (transition?.expand ?? expandSpring);
  const exitTransition = shouldReduceMotion ? reducedMotionTransition : (transition?.expand ?? exitSpring);
  const visible = useMemo(() => getVisibleToasts(toasts, visibleToasts), [toasts, visibleToasts]);

  useLayoutEffect(() => {
    setDefaultDuration(duration);
    return () => setDefaultDuration();
  }, [duration]);

  const reportSize = useCallback((id: ToastId, size: PillSize) => {
    setSizes((prev) => (prev[String(id)] === size ? prev : { ...prev, [String(id)]: size }));
  }, []);

  // Drop sizes of toasts that are no longer rendered so the map can't grow forever.
  useEffect(() => {
    setSizes((prev) => {
      const liveIds = new Set(toasts.map((item) => String(item.id)));
      const entries = Object.entries(prev);
      const live = entries.filter(([id]) => liveIds.has(id));
      return live.length === entries.length ? prev : Object.fromEntries(live);
    });
  }, [toasts]);

  const heightOf = (item: ToastT) => sizes[String(item.id)]?.height ?? DEFAULT_HEIGHT;

  useHoldWhileHidden();

  // An element removed from under the pointer or focus never fires mouseleave/blur.
  const isEmpty = visible.length === 0;
  useEffect(() => {
    if (isEmpty) {
      return;
    }
    return () => {
      setHovered(false);
      holdTimers("hover", false);
      holdTimers("focus", false);
    };
  }, [isEmpty]);
  const releaseLostFocus = () => {
    if (!sectionRef.current?.contains(document.activeElement)) {
      holdTimers("focus", false);
    }
  };

  const firstVisible = visible[0];
  const frontHeight = firstVisible ? heightOf(firstVisible) : DEFAULT_HEIGHT;
  const totalHeight = visible.reduce((sum, item) => sum + heightOf(item) + gap, -gap);
  // Running height of every toast in front of the one being rendered.
  let heightSoFar = 0;

  if (typeof document === "undefined" || toasts.length === 0) {
    return null;
  }

  return createPortal(
    <section
      ref={sectionRef}
      className={cx(
        "ezlet-toaster",
        `ezlet-${position}`,
        `ezlet-theme-${theme}`,
        className,
        classNames?.toaster,
      )}
      data-expanded={expanded ? "true" : "false"}
      data-ezlet-toaster=""
      data-position={position}
      onMouseEnter={() => {
        setHovered(true);
        holdTimers("hover", true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        holdTimers("hover", false);
      }}
      onFocusCapture={() => holdTimers("focus", true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          holdTimers("focus", false);
        }
      }}
      aria-label="Notifications"
      style={{ "--ezlet-offset": `${offset}px` } as React.CSSProperties}
    >
      {/* "user": honors prefers-reduced-motion for every transform/layout animation below. */}
      <MotionConfig reducedMotion="user">
        <motion.div
          className={cx("ezlet-viewport", classNames?.viewport)}
          data-ezlet-viewport=""
          animate={{ height: expanded && !isEmpty ? totalHeight : frontHeight }}
          transition={stackTransition}
        >
          <AnimatePresence onExitComplete={releaseLostFocus}>
            {visible.map((item, index) => {
              const heightBefore = heightSoFar;
              heightSoFar += heightOf(item);

              const transform = getStackTransform({
                index,
                expanded,
                position: verticalSide,
                heightBefore,
                gap,
                peek: PEEK,
              });

              // Dynamic Island-style expand: the pill grows out of the anchored edge
              // (transform-origin top/bottom) from scale 0.6, with a small nudge +
              // fade, and collapses back the same way on exit.
              const enterY = transform.y + (verticalSide === "top" ? -8 : 8);

              return (
                <motion.div
                  key={item.id}
                  className="ezlet-stack-item"
                  initial={{ y: enterY, opacity: 0, scale: 0.6 }}
                  animate={{
                    y: transform.y,
                    opacity: 1,
                    scale: transform.scale,
                  }}
                  exit={{ y: enterY, opacity: 0, scale: 0.6, transition: exitTransition }}
                  data-front={index === 0 ? "true" : "false"}
                  data-stack-index={index}
                  style={{ zIndex: transform.zIndex }}
                  transition={itemTransition}
                >
                  <Ezlet
                    classNames={classNames}
                    collapsedLayer={!expanded && index > 0}
                    frontSize={firstVisible && sizes[String(firstVisible.id)]}
                    icons={icons}
                    item={item}
                    onSize={reportSize}
                    renderToast={renderToast}
                    stacked={index > 0}
                    transition={transition}
                    expanded={expanded}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </MotionConfig>
    </section>,
    portalTarget ?? document.body,
  );
}
