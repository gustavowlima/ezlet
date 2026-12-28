import { motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { morphSpring, reducedMotionTransition } from "../animation/springs";
import { toast } from "../core/toast";
import type { ToastClassNames, ToasterProps, ToasterTransition, ToastId, ToastT } from "../core/types";
import { cx } from "../styles/utils";
import { MorphContent } from "./morph-content";
import { renderMessage, ToastItem } from "./toast-item";

export interface PillSize {
  width: number;
  height: number;
}

interface EzletProps {
  item: ToastT;
  classNames?: ToastClassNames;
  collapsedLayer?: boolean;
  /** Size of the front pill; collapsed layers take its shape. */
  frontSize?: PillSize;
  icons?: ToasterProps["icons"];
  renderToast?: ToasterProps["renderToast"];
  stacked?: boolean;
  onSize?: (id: ToastId, size: PillSize) => void;
  transition?: ToasterTransition;
  expanded?: boolean;
}

/** Land as a compact pill first, then open. */
const PEEK_DELAY = 350;
/** How long a toast that never expires stays open before going back to a pill. */
const PEEK_DURATION = 2500;
const COLLAPSE_WIDTH_DELAY = 0.12;
/** Below this the front pill is compact, so layers use the compact radius. */
const COMPACT_MAX_HEIGHT = 48;

function useMeasuredSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<PillSize | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = el;
      // Collapsed layers have no content; keep the last real size for when they open again.
      if (width) {
        setSize((prev) => (prev?.width === width && prev.height === height ? prev : { width, height }));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

export function Ezlet({
  item,
  classNames,
  collapsedLayer,
  frontSize,
  icons,
  renderToast,
  stacked,
  onSize,
  transition,
  expanded: expandedProp,
}: EzletProps) {
  const shouldReduceMotion = useReducedMotion();
  const [sizerRef, measured] = useMeasuredSize();

  const [hovered, setHovered] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [swipeX, setSwipeX] = useState(0);

  const isCustom = Boolean(item.render || renderToast);
  const hasDetails = isCustom || renderMessage(item.description) !== null || Boolean(item.action);
  // Finite toasts stay open until they leave, and an action must stay reachable without hover.
  const folds = (item.duration <= 0 || !Number.isFinite(item.duration)) && !item.action;

  useEffect(() => {
    const timer = setTimeout(() => setPeeking(true), PEEK_DELAY);
    return () => clearTimeout(timer);
  }, []);

  // Every update reopens the pill, so a promise result is never announced while folded.
  const bornAt = useRef(item.updatedAt);
  useEffect(() => {
    if (item.updatedAt !== bornAt.current) {
      setPeeking(true);
    }
    if (!folds) {
      return;
    }
    const timer = setTimeout(() => setPeeking(false), PEEK_DELAY + PEEK_DURATION);
    return () => clearTimeout(timer);
  }, [item.updatedAt, folds]);

  const expanded = !collapsedLayer && Boolean(expandedProp || hovered || (peeking && hasDetails));
  const detailed = isCustom || (expanded && hasDetails);

  useEffect(() => {
    if (measured) {
      onSize?.(item.id, measured);
    }
  }, [item.id, onSize, measured]);

  const size = collapsedLayer ? (frontSize ?? measured) : measured;
  const isFirstSize = useRef(true);
  useEffect(() => {
    if (size) {
      isFirstSize.current = false;
    }
  }, [size]);

  const morph = shouldReduceMotion ? reducedMotionTransition : (transition?.morph ?? morphSpring);
  const widthTransition = shouldReduceMotion
    ? morph
    : { ...morph, delay: expanded ? 0 : COLLAPSE_WIDTH_DELAY };
  const activeTransition = isFirstSize.current
    ? ({ type: "tween", duration: 0 } as const)
    : {
        ...morph,
        width: widthTransition,
        x: shouldReduceMotion ? morph : ({ type: "spring", bounce: 0, duration: 0.35 } as const),
      };
  const contentKey = `${item.variant}:${collapsedLayer ? "layer" : "full"}`;
  const shellDetailed = collapsedLayer && size ? size.height > COMPACT_MAX_HEIGHT : detailed;

  return (
    <motion.div
      className={cx(
        "ezlet-shell",
        `ezlet-toast-${item.variant}`,
        stacked && "ezlet-toast-stacked",
        classNames?.toast,
      )}
      data-status={item.status}
      data-variant={item.variant}
      data-expanded={expanded ? "true" : "false"}
      data-detailed={shellDetailed ? "true" : "false"}
      drag={item.dismissible && !stacked ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.18}
      animate={size ? { width: size.width, height: size.height, x: swipeX } : undefined}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 600) {
          // Keep moving in the swipe direction instead of snapping back to the constraint.
          setSwipeX(Math.sign(info.offset.x || info.velocity.x) * (size?.width ?? 360));
          toast.dismiss(item.id);
        }
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHovered(false);
        }
      }}
      onFocusCapture={() => setHovered(true)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      transition={activeTransition}
    >
      <div ref={sizerRef} className="ezlet-sizer">
        <MorphContent contentKey={contentKey} reduceMotion={shouldReduceMotion ?? false}>
          {renderToast && !collapsedLayer ? (
            renderToast({ ...item, expanded })
          ) : (
            <ToastItem
              classNames={classNames}
              collapsedLayer={collapsedLayer}
              detailed={detailed}
              expanded={expanded}
              icons={icons}
              item={item}
              stacked={stacked}
              iconTransition={transition?.icon}
              layoutTransition={widthTransition}
            />
          )}
        </MorphContent>
      </div>
    </motion.div>
  );
}
