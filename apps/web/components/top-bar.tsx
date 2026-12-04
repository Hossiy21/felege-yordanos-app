'use client';

import { usePathname } from 'next/navigation';
import { Bell, PanelLeft } from 'lucide-react';
import type { Role as UserRole } from '@felege-yordanos/db/schema';
import { useLocale, useT } from '@/lib/i18n/client';
import { breadcrumbForPath } from '@/lib/nav';
import { LangToggle } from '@/components/lang-toggle';
import { ThemeToggle } from '@/components/theme-toggle';
import { UserMenu } from '@/components/user-menu';
import { useSidebar } from './sidebar/sidebar-provider';
import { GlobalSearch } from './global-search';

interface TopBarProps {
  displayName: string;
  email: string;
  role: UserRole;
}

/** Desktop top bar. Transparent: it sits on the page glow (see AppShell). */
export function TopBar({ displayName, email, role }: TopBarProps) {
  const pathname = usePathname();
  const { toggle } = useSidebar();
  const locale = useLocale();
  const t = useT();
  const crumb = breadcrumbForPath(pathname) ?? {
    labelEn: 'Home',
    labelAm: 'ዋና ገጽ',
  };

  return (
    <header className="print:hidden sticky top-0 z-30 hidden h-[54px] shrink-0 items-center gap-3.5 bg-transparent px-[18px] md:flex">
      <button
        type="button"
        onClick={toggle}
        aria-label={t('Toggle sidebar')}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-parchment-deep"
      >
        <PanelLeft className="h-[17px] w-[17px]" />
      </button>

      {/* Breadcrumb: current language leads */}
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-baseline gap-2"
      >
        {locale === 'am' ? (
          <>
            <span className="whitespace-nowrap font-ethiopic text-[13px] font-semibold text-ink">
              {crumb.labelAm}
            </span>
            <span className="font-ethiopic text-[9px] text-gold opacity-70">
              ✣
            </span>
            <span className="whitespace-nowrap text-[11px] text-gold-deep">
              {crumb.labelEn}
            </span>
          </>
        ) : (
          <>
            <span className="whitespace-nowrap font-ethiopic text-[11px] text-gold-deep">
              {crumb.labelAm}
            </span>
            <span className="font-ethiopic text-[9px] text-gold opacity-70">
              ✣
            </span>
            <span className="whitespace-nowrap text-[12.5px] font-semibold text-ink">
              {crumb.labelEn}
            </span>
          </>
        )}
      </nav>

      <div className="flex-1" />

      <GlobalSearch />

      <LangToggle />
      <ThemeToggle />

      <button
        type="button"
        aria-label={t('Notifications')}
        className="relative flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-parchment-deep"
      >
        <Bell className="h-4 w-4" />
        <span className="absolute right-[7px] top-1.5 h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_5px_#D4A843]" />
      </button>

      <span className="h-[22px] w-px bg-parchment-edge" />

      <UserMenu displayName={displayName} email={email} role={role} />
    </header>
  );
}
