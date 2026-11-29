'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { resetPageTurn } from '@/components/four-steps';
import { pageHref } from '@/lib/four-steps-pages';

const OPEN_MS = 900;

/**
 * The closed diary on /four-steps. Tapping it swings the cover open on its spine,
 * then the first page (Step 1) takes over.
 */
export function FourStepsCover() {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const first = pageHref('1');

  useEffect(() => {
    // Step 1 is reached by opening the cover, not by turning a page.
    resetPageTurn();
    router.prefetch?.(first);
  }, [router, first]);

  const open = () => {
    if (opening) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      router.push(first);
      return;
    }
    setOpening(true);
    window.setTimeout(() => router.push(first), OPEN_MS - 150);
  };

  return (
    <div className="fs-cover-wrap">
      <h1 className="sr-only">Sean&apos;s 4 Basic Steps</h1>
      <button
        type="button"
        className={`fs-cover ${opening ? 'opening' : ''}`}
        onClick={open}
        aria-label="Open Sean's 4 Basic Steps"
      >
        <span className="fs-cover-pages" aria-hidden="true" />
        <span className="fs-cover-front" aria-hidden="true">
          <span className="fs-cover-face">
            <span className="fs-cover-stitch" />
            <span className="fs-cover-title">Sean&apos;s 4 Basic Steps</span>
            <span className="fs-cover-rule" />
            <span className="fs-cover-sub">Before you buy a property</span>
            <span className="fs-cover-mark">iherng Journal</span>
          </span>
          <span className="fs-cover-inside" />
        </span>
        <span className="fs-cover-band" aria-hidden="true" />
      </button>
      <p className="fs-cover-hint">{opening ? 'Opening…' : 'Tap the cover to open'}</p>
    </div>
  );
}
