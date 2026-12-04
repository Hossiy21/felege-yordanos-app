'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import {
  CalendarDays,
  LoaderCircle,
  Music2,
  Search,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useLocale, useT } from '@/lib/i18n/client';
import { searchGlobal, type GlobalSearchResult } from './global-search-actions';

const emptyResults = (): GlobalSearchResult => ({
  songs: [],
  events: [],
  members: [],
});

const resultCount = (results: GlobalSearchResult | null) =>
  results
    ? results.songs.length + results.events.length + results.members.length
    : 0;

export function GlobalSearch() {
  const t = useT();
  const locale = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResult | null>(null);
  const [inlineOpen, setInlineOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setInlineOpen(false);
        setDialogOpen(true);
      } else if (event.key === 'Escape' && dialogOpen) {
        setDialogOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen]);

  useEffect(() => {
    if (dialogOpen) window.setTimeout(() => dialogInputRef.current?.focus(), 0);
  }, [dialogOpen]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!dialogOpen && !containerRef.current?.contains(event.target as Node)) {
        setInlineOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [dialogOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      return;
    }

    const requestId = ++requestRef.current;
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        const response = await searchGlobal(trimmed);
        if (requestId !== requestRef.current) return;
        setResults(response.ok ? response.data : emptyResults());
      });
    }, 220);

    return () => window.clearTimeout(timer);
  }, [query]);

  const closeDialog = () => setDialogOpen(false);
  const eventDate = (date: string) =>
    new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
      dateStyle: 'medium',
    }).format(new Date(`${date}T00:00:00`));

  return (
    <>
      <div ref={containerRef} className="relative hidden w-[280px] lg:block">
        <SearchField
          inputRef={inputRef}
          value={query}
          placeholder={t('Search songs, members, events…')}
          ariaLabel={t('Search songs, members, events…')}
          onChange={(value) => {
            setQuery(value);
            setInlineOpen(true);
          }}
          onFocus={() => setInlineOpen(true)}
        />

        {inlineOpen && query.trim().length >= 2 && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(420px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-parchment-edge bg-parchment shadow-[0_18px_45px_-18px_rgba(10,60,54,0.42)] dark:bg-parchment-deep">
            <SearchResults
              results={results}
              isPending={isPending}
              t={t}
              eventDate={eventDate}
              onClose={() => setInlineOpen(false)}
            />
          </div>
        )}
      </div>

      {dialogOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center bg-brand-deep/35 px-4 pt-[12vh] backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('Global search')}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-parchment-edge bg-parchment shadow-[0_28px_80px_-24px_rgba(10,60,54,0.62)] dark:bg-parchment-deep"
          >
            <div className="flex items-center gap-2 border-b border-parchment-edge px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-gold-deep" />
              <input
                ref={dialogInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search songs, members, events…')}
                aria-label={t('Search songs, members, events…')}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
              />
              <button
                type="button"
                onClick={closeDialog}
                aria-label={t('Close')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-parchment-deep dark:hover:bg-parchment"
              >
                <X className="h-4 w-4" />
              </button>
              <kbd className="hidden rounded-[5px] border border-parchment-edge px-1.5 py-0.5 font-mono text-[10px] text-ink-faint sm:inline">
                Esc
              </kbd>
            </div>
            <div className="max-h-[min(65vh,520px)] overflow-y-auto p-2">
              {query.trim().length < 2 ? (
                <p className="px-3 py-8 text-center text-xs text-ink-muted">
                  {t('Type at least 2 characters')}
                </p>
              ) : (
                <SearchResults
                  results={results}
                  isPending={isPending}
                  t={t}
                  eventDate={eventDate}
                  onClose={closeDialog}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function SearchField({
  inputRef,
  value,
  placeholder,
  ariaLabel,
  onChange,
  onFocus,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  placeholder: string;
  ariaLabel: string;
  onChange: (value: string) => void;
  onFocus: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-[10px] border border-parchment-edge bg-parchment px-2.5 py-[7px] shadow-[inset_0_1px_2px_rgba(10,60,54,0.04)] dark:bg-parchment-deep">
      <Search className="h-[13px] w-[13px] shrink-0 text-ink-faint" />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-faint"
      />
      <kbd className="rounded-[5px] border border-parchment-edge px-[5px] py-px font-mono text-[9.5px] text-ink-faint">
        ⌘K
      </kbd>
    </div>
  );
}

function SearchResults({
  results,
  isPending,
  t,
  eventDate,
  onClose,
}: {
  results: GlobalSearchResult | null;
  isPending: boolean;
  t: (text: string) => string;
  eventDate: (date: string) => string;
  onClose: () => void;
}) {
  const hasResults = resultCount(results) > 0;
  if (isPending) {
    return (
      <div className="flex items-center gap-2 px-4 py-4 text-xs text-ink-muted">
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
        {t('Searching…')}
      </div>
    );
  }
  if (!hasResults) {
    return <div className="px-4 py-4 text-xs text-ink-muted">{t('No results')}</div>;
  }

  return (
    <div aria-live="polite">
      {results?.songs.length ? (
        <ResultGroup icon={Music2} label={t('Songs')}>
          {results.songs.map((song) => (
            <ResultLink
              key={song.id}
              href={`/songbook/${song.id}`}
              onClick={onClose}
              title={song.title}
              detail={song.titleEn ?? (song.number ? `#${song.number}` : undefined)}
            />
          ))}
        </ResultGroup>
      ) : null}

      {results?.events.length ? (
        <ResultGroup icon={CalendarDays} label={t('Events')}>
          {results.events.map((event) => (
            <ResultLink
              key={event.id}
              href={event.href}
              onClick={onClose}
              title={event.title}
              detail={eventDate(event.eventDate)}
            />
          ))}
        </ResultGroup>
      ) : null}

      {results?.members.length ? (
        <ResultGroup icon={Users} label={t('Members')}>
          {results.members.map((member) => (
            <ResultLink
              key={member.id}
              href={`/admin/people/m/${member.id}`}
              onClick={onClose}
              title={[member.name, member.fatherName].filter(Boolean).join(' ')}
              detail={member.memberId}
            />
          ))}
        </ResultGroup>
      ) : null}
    </div>
  );
}

function ResultGroup({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="first:mt-0 mt-1.5">
      <div className="flex items-center gap-1.5 px-2.5 pb-1 pt-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-gold-deep">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      {children}
    </section>
  );
}

function ResultLink({
  href,
  title,
  detail,
  onClick,
}: {
  href: string;
  title: string;
  detail?: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-parchment-deep focus-visible:bg-parchment-deep focus-visible:outline-none dark:hover:bg-parchment"
    >
      <span className="min-w-0 truncate text-[12px] font-medium text-ink">{title}</span>
      {detail && (
        <span className="shrink-0 truncate text-[10px] text-ink-muted">{detail}</span>
      )}
    </Link>
  );
}
