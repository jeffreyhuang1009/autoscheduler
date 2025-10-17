'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    return pathname === path;
  };

  return (
    <div className="flex items-center space-x-6">
      <Link 
        href="/calendar" 
        className={`
          transition-colors font-medium
          ${isActive('/calendar') 
            ? 'text-primary-600 border-b-2 border-primary-600' 
            : 'text-gray-600 hover:text-primary-600'
          }
        `}
      >
        Calendar
      </Link>
      <Link 
        href="/dashboard" 
        className={`
          transition-colors font-medium
          ${isActive('/dashboard') 
            ? 'text-primary-600 border-b-2 border-primary-600' 
            : 'text-gray-600 hover:text-primary-600'
          }
        `}
      >
        Dashboard
      </Link>
    </div>
  );
} 