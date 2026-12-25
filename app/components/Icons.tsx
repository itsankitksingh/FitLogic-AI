import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true,
});

export const PlusIcon = ({ size = 16, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const ArrowUpIcon = ({ size = 16, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);

export const ArrowUpRightIcon = ({ size = 15, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M7 17L17 7M7 7h10v10" />
  </svg>
);

export const SidebarIcon = ({ size = 18, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M9 4v16" />
  </svg>
);

export const MenuIcon = ({ size = 18, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const CloseIcon = ({ size = 18, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

export const MessageIcon = ({ size = 15, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

export const TrashIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
);

export const CopyIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

export const CheckIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

export const RefreshIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export const DumbbellIcon = ({ size = 17, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M6.5 6.5v11M17.5 6.5v11M4 9v6M20 9v6M6.5 12h11" />
  </svg>
);

export const FlameIcon = ({ size = 17, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 3c.5 3-2 4.5-2 7a4 4 0 0 0 8 0c0-1.5-.5-3-1.5-4.5 2 1.5 3.5 4.2 3.5 7A8 8 0 0 1 4 12.5C4 8 7.5 5 12 3z" />
  </svg>
);

export const LeafIcon = ({ size = 17, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
  </svg>
);

export const ActivityIcon = ({ size = 17, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 12h4l3-7 4 14 3-7h4" />
  </svg>
);

export const MonitorIcon = ({ size = 17, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
);

export const BookOpenIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" />
    <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
  </svg>
);

export const SunIcon = ({ size = 15, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

export const MoonIcon = ({ size = 15, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const AlertIcon = ({ size = 16, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </svg>
);

export const SparkleIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
  </svg>
);

export const ChevronDownIcon = ({ size = 14, className }: IconProps) => (
  <svg {...baseProps(size, className)}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);
