// Small line icons for tight spots (the inspector on phones). 16px, ink stroke.
const base = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "square" as const,
  "aria-hidden": true,
};

export const IconRotateLeft = () => (
  <svg {...base}>
    <path d="M3.5 6.5A5 5 0 1 1 3 9.5" />
    <path d="M3 3v3.5h3.5" />
  </svg>
);
export const IconRotateRight = () => (
  <svg {...base}>
    <path d="M12.5 6.5A5 5 0 1 0 13 9.5" />
    <path d="M13 3v3.5H9.5" />
  </svg>
);
export const IconDuplicate = () => (
  <svg {...base}>
    <rect x="5.5" y="5.5" width="8" height="8" />
    <path d="M10.5 3V2.5h-8v8H3" />
  </svg>
);
export const IconTrash = () => (
  <svg {...base}>
    <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4" />
  </svg>
);
export const IconClose = () => (
  <svg {...base}>
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </svg>
);
