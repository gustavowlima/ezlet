import type { ReactNode, SVGProps } from "react";

/**
 * Lucide-style line icons matching Sileo: 24px grid, round caps, 2px stroke.
 * Color is inherited from the variant (`currentColor`).
 */
function Icon({
  title,
  children,
  ...props
}: SVGProps<SVGSVGElement> & { title: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="ezlet-icon-svg"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <title>{title}</title>
      {children}
    </svg>
  );
}

export function SuccessIcon() {
  return (
    <Icon title="Success">
      <path d="M20 6 9 17l-5-5" />
    </Icon>
  );
}

export function ErrorIcon() {
  return (
    <Icon title="Error">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </Icon>
  );
}

export function InfoIcon() {
  return (
    <Icon title="Info">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </Icon>
  );
}

export function LoadingIcon() {
  return (
    <Icon className="ezlet-icon-svg ezlet-icon-spin" title="Loading">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </Icon>
  );
}

export function WarningIcon() {
  return (
    <Icon title="Warning">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

export function DefaultIcon() {
  return (
    <Icon title="Notification">
      <path d="M10.268 21a2 2 0 0 0 3.464 0" />
      <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </Icon>
  );
}

export function CloseIcon() {
  return (
    <Icon title="Dismiss">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icon>
  );
}
