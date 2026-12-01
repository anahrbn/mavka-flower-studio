'use client';

import Form from 'next/form';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type HeaderSearchProps = {
  maxLength: number;
};

export function HeaderSearch({ maxLength }: HeaderSearchProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The field gets focus as soon as it opens, so people can start typing right away.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close({ returnFocus }: { returnFocus: boolean }) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape' && open) close({ returnFocus: true });
  }

  function handleBlur(event: React.FocusEvent) {
    // Clicking away closes an empty field, but keeps a half-typed search.
    const next = event.relatedTarget as Node | null;
    if (!wrapperRef.current?.contains(next) && !inputRef.current?.value) {
      close({ returnFocus: false });
    }
  }

  return (
    <div ref={wrapperRef} className="relative flex items-center">
      <Form
        id="header-search"
        action="/shop"
        role="search"
        aria-label="Bouquets"
        onSubmit={(event) => {
          if (!inputRef.current?.value.trim()) {
            event.preventDefault();
            return;
          }
          setOpen(false);
        }}
        // Overlays the header instead of pushing the navigation around.
        className={cn(
          'absolute top-1/2 right-full mr-1 -translate-y-1/2',
          'w-[min(14rem,calc(100vw-8rem))] md:w-36 lg:w-56',
          'ease-out motion-safe:transition-[clip-path,opacity,visibility] motion-safe:duration-300',
          open
            ? 'visible opacity-100 [clip-path:inset(0)]'
            : 'invisible opacity-0 [clip-path:inset(0_0_0_100%)]',
        )}
      >
        <label htmlFor="header-search-input" className="sr-only">
          Search bouquets
        </label>
        <input
          ref={inputRef}
          id="header-search-input"
          type="search"
          name="q"
          maxLength={maxLength}
          enterKeyHint="search"
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder="Peonies, roses…"
          className="border-input bg-background text-deep-olive placeholder:text-moss-gray h-9 w-full rounded-sm border px-3 text-sm focus-visible:outline-1 focus-visible:outline-offset-2 [&::-webkit-search-cancel-button]:appearance-none"
        />
      </Form>

      <button
        ref={buttonRef}
        type="button"
        aria-label="Search bouquets"
        aria-expanded={open}
        aria-controls="header-search"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className="text-deep-olive hover:text-olive relative flex size-11 items-center justify-center"
      >
        <Search
          aria-hidden="true"
          strokeWidth={1.6}
          className={cn(
            'absolute size-5 motion-safe:transition motion-safe:duration-300',
            open ? 'scale-50 rotate-90 opacity-0' : 'opacity-100',
          )}
        />
        <X
          aria-hidden="true"
          strokeWidth={1.6}
          className={cn(
            'absolute size-5 motion-safe:transition motion-safe:duration-300',
            open ? 'opacity-100' : 'scale-50 -rotate-90 opacity-0',
          )}
        />
      </button>
    </div>
  );
}
