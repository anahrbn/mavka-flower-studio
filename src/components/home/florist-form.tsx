'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { askFlorist, type FloristState } from '@/app/florist/actions';
import { FloristPickCard } from '@/components/home/florist-pick-card';

const examples = ['An apology', 'An anniversary', 'Cheer up a friend'];
const initialState: FloristState = { status: 'idle' };

export function FloristForm() {
  const [request, setRequest] = useState('');
  const [state, formAction, isPending] = useActionState(
    askFlorist,
    initialState,
  );
  const resultsRef = useRef<HTMLParagraphElement>(null);

  // Moves focus to the answer, so keyboard and screen reader users land on the results.
  useEffect(() => {
    if (state.status !== 'idle') resultsRef.current?.focus();
  }, [state]);

  return (
    <>
      <form action={formAction} className="mx-auto mt-10 max-w-3xl text-left">
        <label htmlFor="florist-request" className="block font-medium">
          Who is the bouquet for?
        </label>
        <textarea
          id="florist-request"
          name="request"
          rows={3}
          required
          maxLength={500}
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          placeholder="My mom's birthday. She loves soft colors. Around $80."
          className="bg-cream text-deep-olive placeholder:text-moss-gray mt-2 w-full resize-y rounded-sm border border-white p-4"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Example requests"
            className="flex flex-wrap gap-2"
          >
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setRequest(example)}
                className="hover:text-olive min-h-11 rounded-full border border-white px-4 text-[15px] hover:bg-white"
              >
                {example}
              </button>
            ))}
          </div>

          <button
            type="submit"
            aria-disabled={isPending}
            className="bg-cream text-deep-olive h-13 rounded-sm px-7 font-medium tracking-wide hover:bg-white aria-disabled:opacity-70"
          >
            {isPending ? 'Choosing bouquets…' : 'Suggest bouquets'}
          </button>
        </div>
      </form>

      {isPending ? (
        <ResultsSkeleton />
      ) : (
        state.status !== 'idle' && (
          <div className="mt-14">
            <p
              ref={resultsRef}
              tabIndex={-1}
              className="font-heading text-2xl md:text-3xl"
            >
              {state.status === 'error'
                ? state.message
                : state.picks.length > 0
                  ? 'Here is what our florist suggests'
                  : 'We could not find a good match. Try describing the occasion differently.'}
            </p>

            {state.status === 'success' && state.picks.length > 0 && (
              <ul className="mt-8 grid gap-6 text-left sm:grid-cols-3">
                {state.picks.map((pick) => (
                  <li key={pick.slug}>
                    <FloristPickCard pick={pick} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      )}
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status" className="mt-14">
      <span className="sr-only">Choosing bouquets…</span>
      <ul
        aria-hidden="true"
        className="grid gap-6 motion-safe:animate-pulse sm:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} className="bg-cream/20 aspect-[4/7] rounded-t-full" />
        ))}
      </ul>
    </div>
  );
}
