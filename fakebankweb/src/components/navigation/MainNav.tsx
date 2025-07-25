'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { Building2 } from 'lucide-react';

export function MainNav() {
  const pathname = usePathname();
  const user = useAuthStore(state => state.user);
  
  const navItems = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      roles: ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'],
    },
    {
      href: '/customers',
      label: 'Customers',
      roles: ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
    },
    {
      href: '/applications',
      label: 'Applications',
      roles: ['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR'],
    },
    {
      href: '/audit',
      label: 'Audit Logs',
      roles: ['SUPERVISOR', 'INFORMATION'],
    },
  ];

  const userRole = user?.roles?.[0]?.name;
  const visibleItems = navItems.filter(item => 
    item.roles.includes(userRole || '')
  );

  return (
    <nav className="flex items-center space-x-6">
      <Link href="/dashboard" className="flex items-center space-x-2">
        <Building2 className="h-6 w-6" />
        <span className="font-bold">FakeBank Portal</span>
      </Link>
      
      <div className="flex items-center space-x-4 text-sm">
        {visibleItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'transition-colors hover:text-foreground/80',
              pathname?.startsWith(item.href)
                ? 'text-foreground'
                : 'text-foreground/60'
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}