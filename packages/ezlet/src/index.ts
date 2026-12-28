import css from "./styles/ezlet.css?inline";

// Injected at runtime instead of `import "./styles.css"`, which crashes unbundled Node SSR.
// Prepended so the app's own rules always come later and win.
if (typeof document !== "undefined" && !document.querySelector("style[data-ezlet]")) {
  const style = document.createElement("style");
  style.dataset.ezlet = "";
  style.textContent = css;
  document.head.prepend(style);
}

export { createToastStore, resetToastCounterForTests, toastStore } from "./core/store";
export { PausableTimer } from "./core/timers";
export { clearToastTimersForTests, toast } from "./core/toast";
export type {
  ToastAction,
  ToastClassNames,
  ToasterProps,
  ToasterTransition,
  ToastIconRenderer,
  ToastId,
  ToastListener,
  ToastMessage,
  ToastOptions,
  ToastPosition,
  ToastPromiseMessages,
  ToastPromiseOptions,
  ToastRenderer,
  ToastStatus,
  ToastT,
  ToastTheme,
  ToastUpdateOptions,
  ToastVariant,
} from "./core/types";
export { Toaster } from "./react/toaster";
