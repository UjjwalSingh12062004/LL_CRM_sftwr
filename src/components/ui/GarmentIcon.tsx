// Simple, original inline SVG icons for every garment type (no external images needed)
import { GarmentIconKey } from '../../types';

interface GarmentIconProps {
  icon: GarmentIconKey;
  className?: string;
}

export function GarmentIcon({ icon, className = 'h-7 w-7' }: GarmentIconProps) {
  const common = {
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  };

  switch (icon) {
    case 'shirt':
      return (
        <svg {...common}>
          <path d="M11 6l5 3 5-3 6 4-3 6-3-2v12H11V14l-3 2-3-6 6-4z" />
          <path d="M16 9v17" />
        </svg>
      );
    case 'tshirt':
      return (
        <svg {...common}>
          <path d="M11 6c1.5 2 8.5 2 10 0l6 4-3 5-3-2v13H11V13l-3 2-3-5 6-4z" />
        </svg>
      );
    case 'trouser':
    case 'jeans':
      return (
        <svg {...common}>
          <path d="M9 5h14l2 22h-6l-3-13-3 13H7L9 5z" />
          <path d="M9 9h14" />
        </svg>
      );
    case 'saree':
      return (
        <svg {...common}>
          <path d="M9 6h14l-2 20H7L9 6z" />
          <path d="M10 11h12" />
          <path d="M9 21h12" />
          <path d="M15 6l-2 20" />
        </svg>
      );
    case 'kurta':
    case 'sherwani':
      return (
        <svg {...common}>
          <path d="M12 5h8l5 5-2 4-3-2v15H12V12l-3 2-2-4 5-5z" />
          <path d="M16 5v9" />
          <path d="M12 22h8" />
        </svg>
      );
    case 'suit':
    case 'blazer':
    case 'coat':
      return (
        <svg {...common}>
          <path d="M11 5l5 7 5-7 5 4-2 18h-8l-0.5-11L15 27H8L6 9l5-4z" />
          <path d="M11 5l3 8" />
          <path d="M21 5l-3 8" />
        </svg>
      );
    case 'blanket':
      return (
        <svg {...common}>
          <rect x="6" y="7" width="20" height="18" rx="3" />
          <path d="M6 13h20" />
          <path d="M6 19h20" />
        </svg>
      );
    case 'bedsheet':
      return (
        <svg {...common}>
          <rect x="5" y="10" width="22" height="14" rx="2" />
          <path d="M5 15h22" />
          <path d="M9 10v-2a2 2 0 012-2h10a2 2 0 012 2v2" />
        </svg>
      );
    case 'curtain':
      return (
        <svg {...common}>
          <path d="M4 6h24" />
          <path d="M7 6v20c3-2 5-6 5-12V6" />
          <path d="M25 6v20c-3-2-5-6-5-12V6" />
        </svg>
      );
    case 'shoes':
      return (
        <svg {...common}>
          <path d="M5 19v-6l4 2 4-5 5 5c3 1 6 1 9 4v3H5z" />
          <path d="M5 22h22" />
        </svg>
      );
    case 'sweater':
      return (
        <svg {...common}>
          <path d="M11 6h10l6 6-3 4-3-3v13H11V13l-3 3-3-4 6-6z" />
          <path d="M11 22h10" />
          <path d="M13 10h6" />
        </svg>
      );
    case 'jacket':
      return (
        <svg {...common}>
          <path d="M11 5h10l6 5-2 7-3-2v12H10V15l-3 2-2-7 6-5z" />
          <path d="M16 5v22" />
        </svg>
      );
    case 'lehenga':
    case 'dress':
      return (
        <svg {...common}>
          <path d="M12 5h8l-1 6 7 15H6l7-15-1-6z" />
          <path d="M12 11h8" />
        </svg>
      );
    case 'dupatta':
      return (
        <svg {...common}>
          <path d="M8 7c5 2 11-2 16 0v18c-5-2-11 2-16 0V7z" />
          <path d="M10 21l-2 4" />
          <path d="M22 21l2 4" />
        </svg>
      );
    case 'pillow':
      return (
        <svg {...common}>
          <rect x="6" y="9" width="20" height="14" rx="4" />
          <path d="M10 13c3 1 9 1 12 0" />
        </svg>
      );
    case 'towel':
      return (
        <svg {...common}>
          <path d="M8 7h14a2 2 0 012 2v16H10a2 2 0 01-2-2V7z" />
          <path d="M12 7v18" />
          <path d="M16 21h8" />
        </svg>
      );
    case 'carpet':
      return (
        <svg {...common}>
          <rect x="7" y="6" width="18" height="20" rx="1.5" />
          <rect x="11" y="10" width="10" height="12" rx="1" />
          <path d="M9 4v2M16 4v2M23 4v2M9 26v2M16 26v2M23 26v2" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...common}>
          <rect x="6" y="11" width="20" height="15" rx="3" />
          <path d="M11 11V8a5 5 0 0110 0v3" />
          <path d="M6 17h20" />
        </svg>
      );
    case 'laundry_bag':
    default:
      return (
        <svg {...common}>
          <path d="M9 11h14l2 14a2 2 0 01-2 2H9a2 2 0 01-2-2l2-14z" />
          <path d="M12 11l-2-5h12l-2 5" />
          <circle cx="16" cy="18.5" r="3.2" />
        </svg>
      );
  }
}
