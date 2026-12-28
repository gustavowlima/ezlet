import { AnimatePresence, motion, type Transition } from "motion/react";

import { iconSpring } from "../animation/springs";
import { toast } from "../core/toast";
import type { ToastClassNames, ToastIconRenderer, ToastMessage, ToastT } from "../core/types";
import { cx } from "../styles/utils";
import { CloseIcon, DefaultIcon, ErrorIcon, InfoIcon, LoadingIcon, SuccessIcon, WarningIcon } from "./icons";

/** Normalizes what React renders as nothing to `null`. */
export function renderMessage(message: ToastMessage) {
  return message === undefined || typeof message === "boolean" ? null : message;
}

function renderIconOverride(icon: ToastIconRenderer | undefined, item: ToastT) {
  if (typeof icon === "function") {
    return icon(item);
  }

  return icon;
}

function getDefaultIcon(item: ToastT, icons?: Partial<Record<ToastT["variant"], ToastIconRenderer>>) {
  if (item.icon) {
    return renderMessage(item.icon);
  }

  const override = renderIconOverride(icons?.[item.variant], item);
  if (override) {
    return override;
  }

  switch (item.variant) {
    case "success":
      return <SuccessIcon />;
    case "error":
      return <ErrorIcon />;
    case "info":
      return <InfoIcon />;
    case "warning":
      return <WarningIcon />;
    case "loading":
      return <LoadingIcon />;
    default:
      return <DefaultIcon />;
  }
}

interface ToastItemProps {
  item: ToastT;
  classNames?: ToastClassNames;
  collapsedLayer?: boolean;
  icons?: Partial<Record<ToastT["variant"], ToastIconRenderer>>;
  stacked?: boolean;
  iconTransition?: Transition;
  /** Same transition as the shell's width, so content travels with the pill's edges. */
  layoutTransition?: Transition;
  expanded?: boolean;
  /** Open with something to reveal (description/action), as opposed to just showing dismiss. */
  detailed?: boolean;
}

// Expanded content stays in flow so the shell measures its final size once and morphs to it.
// It fades in while the shell grows and fades out (faster) before the shell shrinks.
const revealTransition = { duration: 0.24, delay: 0.1, ease: "easeOut" } as const;
const hideTransition = { duration: 0.12, ease: "easeIn" } as const;
// popLayout + layout: an exiting button stops counting toward the pill's size at once, but fades where it was.
const buttonMotion = {
  layout: "position",
  initial: { opacity: 0, filter: "blur(4px)", scale: 0.96 },
  animate: { opacity: 1, filter: "blur(0px)", scale: 1, transition: revealTransition },
  exit: { opacity: 0, filter: "blur(4px)", scale: 0.96, transition: hideTransition },
} as const;

export function ToastItem({
  item,
  classNames,
  collapsedLayer,
  icons,
  stacked,
  iconTransition = iconSpring,
  layoutTransition,
  expanded = false,
  detailed = false,
}: ToastItemProps) {
  const role = item.variant === "error" ? "alert" : "status";
  const title = renderMessage(item.title);
  const description = renderMessage(item.description);
  const hasDescription = description !== null;

  const customContent = item.render?.({
    ...item,
    expanded,
  });
  const hasCustomContent = customContent !== null && customContent !== undefined && customContent !== false;

  if (collapsedLayer) {
    return (
      <div
        aria-hidden="true"
        className="ezlet-toast-layer"
        data-ezlet-toast=""
        data-status={item.status}
        data-variant={item.variant}
      />
    );
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Toast regions are focusable so keyboard users can dismiss them.
    <div
      aria-live={item.variant === "error" ? "assertive" : "polite"}
      className={cx("ezlet-toast", `ezlet-toast-${item.variant}`, stacked && "ezlet-toast-stacked")}
      data-ezlet-toast=""
      data-status={item.status}
      data-variant={item.variant}
      data-expanded={expanded ? "true" : "false"}
      data-detailed={detailed ? "true" : "false"}
      onKeyDown={(event) => {
        if (!item.dismissible) {
          return;
        }

        if (event.key === "Escape" || event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault();
          toast.dismiss(item.id);
        }
      }}
      role={role}
      tabIndex={item.dismissible ? 0 : undefined}
    >
      {hasCustomContent ? (
        <div className={cx("ezlet-custom-content", classNames?.content)}>{customContent}</div>
      ) : (
        <>
          <motion.div
            layout
            animate={{ scale: 1, opacity: 1 }}
            className={cx("ezlet-icon", classNames?.icon)}
            initial={{ scale: 0.7, opacity: 0 }}
            // Re-pop the icon whenever the variant changes (loading → success…).
            key={item.variant}
            transition={{ ...iconTransition, layout: layoutTransition }}
          >
            {getDefaultIcon(item, icons)}
          </motion.div>
          <div className="ezlet-body">
            {/* Position-only layout: slides the copy, never scales text. */}
            <motion.div
              layout="position"
              className={cx("ezlet-content", classNames?.content)}
              transition={layoutTransition}
            >
              {title !== null ? <div className={cx("ezlet-title", classNames?.title)}>{title}</div> : null}
              {/* popLayout: the exiting description leaves the flow right away, so the title
                  re-centers in the same render Motion measures and slides instead of snapping. */}
              <AnimatePresence initial={false} mode="popLayout">
                {hasDescription && expanded ? (
                  <motion.div
                    initial={{ opacity: 0, filter: "blur(6px)", y: -4 }}
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0, transition: revealTransition }}
                    exit={{ opacity: 0, filter: "blur(4px)", y: -4, transition: hideTransition }}
                    className={cx("ezlet-description", classNames?.description)}
                  >
                    {description}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
            <AnimatePresence initial={false} mode="popLayout">
              {item.action && expanded ? (
                <motion.div
                  {...buttonMotion}
                  transition={{ layout: layoutTransition }}
                  className="ezlet-buttons-group"
                >
                  <button
                    className={cx("ezlet-action", classNames?.actionButton)}
                    onClick={() => item.action?.onClick(item.id)}
                    type="button"
                  >
                    {item.action.label}
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <AnimatePresence initial={false} mode="popLayout">
            {item.dismissible && expanded ? (
              <motion.div
                {...buttonMotion}
                transition={{ layout: layoutTransition }}
                className="ezlet-dismiss-slot"
              >
                <button
                  aria-label="Dismiss toast"
                  className={cx("ezlet-dismiss", classNames?.dismissButton)}
                  onClick={() => toast.dismiss(item.id)}
                  type="button"
                >
                  <CloseIcon />
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
