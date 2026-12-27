import type { SVGProps } from "react";

function Icon({ strokeWidth = 1.7, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

export function Search() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icon>
  );
}

export function Sparkles() {
  return (
    <Icon>
      <path d="M12 3.2 13.4 8.6 18.8 10 13.4 11.4 12 16.8 10.6 11.4 5.2 10 10.6 8.6Z" />
      <path d="M18 14.5 18.7 16.8 19.9 17.5 18.7 18.2 18 20.5 17.3 18.2 16.1 17.5 17.3 16.8Z" />
    </Icon>
  );
}

export function ArrowUp() {
  return (
    <Icon>
      <path d="M12 19V5" />
      <path d="m6.5 10.5 5.5-5.5 5.5 5.5" />
    </Icon>
  );
}

export function Link2() {
  return (
    <Icon>
      <path d="M9 15 15 9" />
      <path d="M10.2 6.8 11.6 5.4a4 4 0 0 1 5.7 5.7l-1.4 1.4" />
      <path d="M13.8 17.2 12.4 18.6a4 4 0 0 1-5.7-5.7l1.4-1.4" />
    </Icon>
  );
}

export function X() {
  return (
    <Icon strokeWidth={1.8}>
      <path d="M6 6 18 18" />
      <path d="M18 6 6 18" />
    </Icon>
  );
}
