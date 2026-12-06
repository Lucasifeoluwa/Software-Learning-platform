import type { SVGProps } from "react";

/*
 * One small icon set for the whole app: 16px grid, 1.5px stroke, round caps,
 * drawn in currentColor so each icon takes the colour of its context.
 */

type IconProps = SVGProps<SVGSVGElement> & { title?: string };

function Svg({ children, title, ...props }: IconProps) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      fill="none"
      height="16"
      role={title ? "img" : undefined}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 16 16"
      width="16"
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** Complete: a check inside a closed ring. */
export function IconConforms(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.4 8.2 7.2 10l3.5-4" />
    </Svg>
  );
}

/** In progress: the ring half filled. */
export function IconPartial(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5Z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

/** Not started: an open ring. */
export function IconOpen(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="6.25" strokeDasharray="2.2 2.1" />
    </Svg>
  );
}

/** Where you are: a pennant on a staff. */
export function IconFlag(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 14.25V1.75" />
      <path d="M4 2.25h7.5l-2 3 2 3H4" fill="currentColor" />
    </Svg>
  );
}

/** A miss or a failing check. */
export function IconMiss(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
    </Svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M2.5 8h11M9.5 4l4 4-4 4" />
    </Svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M13.5 8h-11M6.5 4l-4 4 4 4" />
    </Svg>
  );
}

/** Deep link to a clause. */
export function IconLink(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2.1-2.1a2.75 2.75 0 0 0-3.9-3.9l-.6.6" />
      <path d="M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2.1 2.1a2.75 2.75 0 0 0 3.9 3.9l.6-.6" />
    </Svg>
  );
}

export function IconNotes(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.25 1.75h7l2.5 2.5v10H3.25Z" />
      <path d="M5.5 6.5h5M5.5 9h5M5.5 11.5h3" />
    </Svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m3.75 3.75 8.5 8.5M12.25 3.75l-8.5 8.5" />
    </Svg>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 1.75v8.5M4.5 7 8 10.5 11.5 7M2.25 13.75h11.5" />
    </Svg>
  );
}

/** Earned achievement: a seal. */
export function IconSeal(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 1.5 9.6 3l2.2-.3.4 2.2 1.9 1.1-1 2 1 2-1.9 1.1-.4 2.2-2.2-.3L8 14.5 6.4 13l-2.2.3-.4-2.2-1.9-1.1 1-2-1-2 1.9-1.1.4-2.2 2.2.3Z" />
      <path d="m5.9 8.1 1.4 1.4 2.8-3" />
    </Svg>
  );
}

export function IconLock(props: IconProps) {
  return (
    <Svg {...props}>
      <rect height="7" rx="1.25" width="10" x="3" y="7.25" />
      <path d="M5.25 7.25V5a2.75 2.75 0 0 1 5.5 0v2.25" />
    </Svg>
  );
}
