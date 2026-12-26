export type ServiceIconId = "air" | "ocean" | "customs" | "warehouse" | "project";

interface ServiceIconProps {
  id: ServiceIconId;
  className?: string;
}

export function ServiceIcon({ id, className }: ServiceIconProps) {
  const common = {
    viewBox: "0 0 40 40",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (id) {
    case "air":
      return (
        <svg {...common}>
          <path d="M5 24.5L35 12L28 31L21 24.5L13 30L14.5 22L5 24.5Z" />
          <path d="M35 12L14.5 22" />
          <path d="M21 24.5L35 12" />
          <path d="M5 34H11" />
        </svg>
      );
    case "ocean":
      return (
        <svg {...common}>
          <path d="M6 25L10 31H30L34 25L20 20L6 25Z" />
          <path d="M12 22.8V14H28V22.8" />
          <path d="M16 14V10H24V14" />
          <path d="M20 10V6.5" />
          <path d="M5 34.5C7 33 9 33 11 34.5C13 36 15 36 17 34.5C19 33 21 33 23 34.5C25 36 27 36 29 34.5C31 33 33 33 35 34.5" />
        </svg>
      );
    case "customs":
      return (
        <svg {...common}>
          <path d="M10 6H24L30 12V34H10V6Z" />
          <path d="M24 6V12H30" />
          <path d="M14.5 17H24.5" />
          <path d="M14.5 21.5H20.5" />
          <path d="M15.5 27.5L18.5 30.5L25 23.5" />
        </svg>
      );
    case "warehouse":
      return (
        <svg {...common}>
          <path d="M5 17L20 8L35 17V33H5V17Z" />
          <path d="M11 33V21H29V33" />
          <path d="M11 25H29" />
          <path d="M11 29H29" />
          <path d="M20 21V33" />
          <path d="M17.5 14H22.5" />
        </svg>
      );
    case "project":
      return (
        <svg {...common}>
          <path d="M20 5V11" />
          <path d="M16 11H24L22.5 15H17.5L16 11Z" />
          <path d="M20 15C22.2 15 23.2 16.5 22.8 18C22.4 19.6 20 19.8 20 21.8V23" />
          <path d="M17 21.5C17 23.2 18.3 24.5 20 24.5" />
          <path d="M20 23L11.5 26.5" />
          <path d="M20 23L28.5 26.5" />
          <rect x="8.5" y="26.5" width="23" height="8" rx="0.5" />
          <path d="M14.5 26.5V34.5" />
          <path d="M25.5 26.5V34.5" />
        </svg>
      );
  }
}
