import { VIEWING_GOAL } from '@/lib/four-steps';

/**
 * The 4 Steps notebook, one page at a time. Steps 1 to 3 are one page each; Step 4 is
 * split into five short pages so the reader only answers one thing at a time.
 * Each page has its own URL under /four-steps/<id>.
 */
export interface FourStepsPage {
  id: string;
  step: 1 | 2 | 3 | 4;
  /** Position within Step 4 (1 to 5); 0 for Steps 1 to 3. */
  sub: number;
  /** Short name for tabs and the Next button. */
  short: string;
  /** The page's question or instruction, used as its heading and page title. */
  title: string;
}

export const FOUR_STEPS_PAGES: FourStepsPage[] = [
  { id: '1', step: 1, sub: 0, short: 'Know why', title: 'Why are you buying?' },
  { id: '2', step: 2, sub: 0, short: 'Loan eligibility', title: 'Find out your loan eligibility.' },
  { id: '3', step: 3, sub: 0, short: `View ${VIEWING_GOAL}`, title: `View ${VIEWING_GOAL} properties in your range.` },
  { id: '4-pick', step: 4, sub: 1, short: 'Pick the one', title: 'Pick the one.' },
  { id: '4-checks', step: 4, sub: 2, short: "Sean's two checks", title: "Run Sean's two checks." },
  { id: '4-worst', step: 4, sub: 3, short: 'The worst case', title: 'Prepare for the worst.' },
  { id: '4-risk', step: 4, sub: 4, short: 'Your risk', title: 'Can you take the risk?' },
  { id: '4-decide', step: 4, sub: 5, short: 'Your decision', title: 'Decide by your own standard.' },
  { id: '4-next', step: 4, sub: 6, short: 'What next', title: 'What to do next.' },
];

export const STEP_NAMES: Record<1 | 2 | 3 | 4, string> = {
  1: 'Know why',
  2: 'Loan eligibility',
  3: `View ${VIEWING_GOAL}`,
  4: 'Decide',
};

export const STEP_FOUR_PAGES = FOUR_STEPS_PAGES.filter((page) => page.step === 4);

export function findPage(id: string): FourStepsPage | undefined {
  return FOUR_STEPS_PAGES.find((page) => page.id === id);
}

/** The first page of a step, which its tab links to. */
export function firstPageOf(step: number): FourStepsPage {
  return FOUR_STEPS_PAGES.find((page) => page.step === step) ?? FOUR_STEPS_PAGES[0];
}

/** Step 1 lives at /four-steps itself, so the menu link opens straight on it. */
export const pageHref = (id: string) => (id === '1' ? '/four-steps' : `/four-steps/${id}`);
