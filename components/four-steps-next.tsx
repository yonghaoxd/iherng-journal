'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2, Lock, Sparkles } from 'lucide-react';
import { AnswerView } from '@/components/ask-sean-chat';
import { askSeanStream, splitDraft, type AskAnswer, type AskSituation } from '@/lib/ask-api';
import { formatMYR } from '@/lib/calculator';
import { VIEWING_GOAL, type Eligibility } from '@/lib/four-steps';
import type { FourStepsState, Viewing } from '@/lib/four-steps-store';
import type { ReviewPick, SponsoredPick } from '@/lib/recommend';
import type { Decision } from '@/components/four-steps';

const rm = (value: number) => formatMYR(Math.round(value)).replace(/^RM\s?/, 'RM ');
const SHOWN = 6;
/** The Worker refuses situation fields over 1,500 characters. */
const cap = (text: string) => (text.length > 1450 ? text.slice(0, 1447) + '…' : text);

const QUESTION =
  "I have gone through Sean's 4 basic steps before buying a property. Given my situation, what should I do next, and what should I watch out for before I commit?";

interface Props {
  state: FourStepsState;
  elig: Eligibility;
  pick: (Viewing & { upfront: number; instalment: number }) | null;
  decision: Decision | null;
  isInvest: boolean;
  viewedCount: number;
  readyCount: number;
  pitchCount: number;
  reviews: ReviewPick[];
  sponsored: SponsoredPick[];
}

/** The reader's four steps, written out for AIherng's private answer. Nothing here is stored. */
function situationFor({ state, elig, pick, decision, isInvest, viewedCount, readyCount, pitchCount }: Props): AskSituation {
  const goal = [
    `Buying for ${isInvest ? 'investment (to rent out from day one)' : 'own stay'}.`,
    pick
      ? `The property I am deciding on: ${pick.name} (${pick.channel}) at ${rm(pick.price)}, nearby rent about ${rm(pick.rent)} a month.`
      : 'I have not picked a property yet.',
    pick?.why ? `Why this one: ${pick.why}` : '',
  ];
  const current = [
    `Age ${state.age}, ${state.kids === 0 ? 'no children' : state.kids >= 3 ? '3 or more children' : `${state.kids} ${state.kids === 1 ? 'child' : 'children'}`}.`,
    `Gross income ${rm(state.income)} a month, existing repayments ${rm(state.debts)} a month, ${state.housingLoans >= 2 ? '2 or more' : state.housingLoans} housing loans already.`,
    `Estimated loan eligibility about ${rm(elig.loan)}, so looking at properties up to about ${rm(elig.maxPrice)}.`,
    `Savings: ${rm(state.savings)} in cash, ${rm(state.stocks)} in stocks, ${rm(state.funds)} in unit trusts and funds.`,
  ];
  const tried = [`Viewed ${viewedCount} of the ${VIEWING_GOAL} properties Sean suggests.`];
  if (pick && decision) {
    tried.push(
      ...decision.checks.map((check) => `${check.title}: ${check.headline}.`),
      `Instalment about ${rm(pick.instalment)} a month and ${rm(pick.upfront)} cash to get the keys.`,
      decision.carries
        ? `I can carry ${state.emptyMonths} months ${isInvest ? 'without a tenant' : 'without income'} from my own cash.`
        : `I cannot yet carry ${state.emptyMonths} months ${isInvest ? 'without a tenant' : 'without income'} from my own cash.`,
    );
  }
  tried.push(`Readiness checks ticked: ${readyCount} of 4. Not-a-sales-pitch checks ticked: ${pitchCount} of 3.`);
  if (pick?.wrong) tried.push(`What would prove me wrong: ${pick.wrong}`);
  return {
    goal: cap(goal.filter(Boolean).join(' ')),
    current: cap(current.join(' ')),
    tried: cap(tried.join(' ')),
  };
}

function priceLabel(from: number, to: number | null) {
  return to ? `${rm(from)} – ${rm(to)}` : `About ${rm(from)}`;
}

const monthYear = (date: string) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Today in Malaysia, as YYYY-MM-DD, for sponsored placements' start and end dates. */
const todayMyt = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);

export function WhatNext(props: Props) {
  const { elig, reviews, sponsored } = props;
  const [answer, setAnswer] = useState<AskAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [shown, setShown] = useState(SHOWN);

  const budget = elig.maxPrice;

  const askAIherng = async () => {
    setBusy(true);
    setError('');
    const now = new Date().toISOString();
    let draft: AskAnswer | null = null;
    const render = (patch: Partial<AskAnswer>) => {
      draft = {
        ...(draft ?? {
          id: 'draft',
          question: QUESTION,
          parentId: null,
          status: 'answered',
          tldr: '',
          body: '',
          message: null,
          sources: [],
          related: [],
          askCount: 1,
          createdAt: now,
          lastAskedAt: now,
          private: true,
          streaming: true,
          followUps: [],
        }),
        ...patch,
      };
      setAnswer(draft);
    };
    try {
      const result = await askSeanStream(
        QUESTION,
        { situation: situationFor(props) },
        {
          onSources: (sources, related) => render({ sources, related }),
          onText: (text) => render(splitDraft(text)),
        },
      );
      setAnswer({ ...result, followUps: [] });
    } catch (problem) {
      setAnswer(null);
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const inRange = reviews.filter((review) => review.priceFrom <= budget);
  const states = [...new Set(inRange.map((review) => review.state).filter(Boolean))].sort();
  const matches = inRange.filter(
    (review) => (!stateFilter || review.state === stateFilter) && (!typeFilter || review.propertyType === typeFilter),
  );
  const cheapest = reviews.reduce((low, review) => Math.min(low, review.priceFrom), Infinity);

  const today = todayMyt();
  const ads = sponsored.filter(
    (item) =>
      item.start <= today &&
      today <= item.end &&
      item.priceFrom <= budget &&
      (!stateFilter || item.state === stateFilter) &&
      (!typeFilter || item.propertyType === typeFilter),
  );

  return (
    <>
      {/* 1. AIherng's suggestions, independent of any placement below */}
      <div className="fs-block fs-ai">
        <div className="fs-block-head">
          <h2 className="fs-h3">
            <Sparkles size={16} aria-hidden="true" /> Ask AIherng what to do next
          </h2>
          <span>Based on your four steps and Sean&apos;s videos</span>
        </div>
        {!answer && (
          <div className="fs-ai-start">
            <p>
              AIherng reads everything you filled in, from your reason and loan eligibility to the property you picked,
              your savings and your children, and suggests your next moves from what Sean has said in his videos.
            </p>
            <button type="button" className="fs-cta" onClick={askAIherng} disabled={busy}>
              {busy ? <Loader2 size={16} className="askbot-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
              {busy ? 'Asking AIherng…' : "Get AIherng's suggestions"}
            </button>
            <p className="fs-hint fs-ai-privacy">
              <Lock size={12} aria-hidden="true" /> Your answers are sent once to write this suggestion. They are not
              saved, shown to anyone else or used for the sponsored listings.
            </p>
          </div>
        )}
        {error && (
          <p className="fs-gate" role="alert">
            {error}
          </p>
        )}
        {answer && (
          <div className="fs-ai-answer">
            <AnswerView answer={answer} />
            {!answer.streaming && (
              <button type="button" className="fs-text-link fs-ai-again" onClick={askAIherng} disabled={busy}>
                Changed something? Ask again
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Projects Sean has reviewed within the reader's range */}
      <div className="fs-block">
        <div className="fs-block-head">
          <h2 className="fs-h3">Projects Sean reviewed in your range</h2>
          <span>Up to {rm(budget)}, your range from Step 2</span>
        </div>
        {budget <= 0 ? (
          <p className="fs-empty">
            Fill in your income in <Link href="/four-steps/2">Step 2</Link> to see projects in your range.
          </p>
        ) : inRange.length === 0 ? (
          <p className="fs-empty">
            None of Sean&apos;s reviewed projects starts within {rm(budget)}. The lowest starts at about {rm(cheapest)}.
          </p>
        ) : (
          <>
            <div className="fs-rec-filters">
              <select
                aria-label="State"
                value={stateFilter}
                onChange={(event) => {
                  setStateFilter(event.target.value);
                  setShown(SHOWN);
                }}
              >
                <option value="">All states</option>
                {states.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <div className="fs-pills" role="radiogroup" aria-label="Property type">
                {[
                  ['', 'Any type'],
                  ['High-Rise', 'High-rise'],
                  ['Landed', 'Landed'],
                ].map(([value, label]) => (
                  <button
                    key={value || 'any'}
                    type="button"
                    role="radio"
                    aria-checked={typeFilter === value}
                    className={typeFilter === value ? 'on' : ''}
                    onClick={() => {
                      setTypeFilter(value);
                      setShown(SHOWN);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {matches.length === 0 ? (
              <p className="fs-empty">No reviewed project in your range matches these filters.</p>
            ) : (
              <ul className="fs-recs">
                {matches.slice(0, shown).map((review) => (
                  <li key={review.slug}>
                    <Link href={`/articles/${review.slug}`} className="fs-rec">
                      <span className="fs-rec-top">
                        <span>
                          {review.propertyType} · {review.stage === 'completed' ? 'Completed' : 'Show unit'}
                        </span>
                        <span>Reviewed {monthYear(review.date)}</span>
                      </span>
                      <strong>{review.name}</strong>
                      <span className="fs-rec-loc">{review.location}</span>
                      <span className="fs-rec-price">
                        {priceLabel(review.priceFrom, review.priceTo)}
                        {review.priceTo && review.priceTo > budget && (
                          <span className="fs-rec-note"> · some units above your range</span>
                        )}
                      </span>
                      {review.restricted && <span className="fs-rec-restricted">{review.restricted}</span>}
                      <span className="fs-rec-go">
                        Read Sean&apos;s review <ArrowUpRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {matches.length > shown && (
              <button type="button" className="fs-clear fs-rec-more" onClick={() => setShown(shown + SHOWN)}>
                Show more ({matches.length - shown})
              </button>
            )}
            <p className="fs-hint">
              Prices are as stated in each video at the time it was filmed, so check today&apos;s price before you view.
            </p>
          </>
        )}
      </div>

      {/* 3. Paid placements, only when a developer has one running that fits */}
      {ads.length > 0 && (
        <div className="fs-block fs-sponsored">
          <div className="fs-block-head">
            <h2 className="fs-h3">
              <span className="fs-sponsored-tag">Sponsored</span> Developer listings in your range
            </h2>
            <span>Paid placements, not reviewed by Sean</span>
          </div>
          <ul className="fs-recs">
            {ads.map((item) => (
              <li key={item.id}>
                <a href={item.url} className="fs-rec" target="_blank" rel="sponsored noopener noreferrer">
                  <span className="fs-rec-top">
                    <span>
                      {item.propertyType} · {item.developer}
                    </span>
                    <span className="fs-sponsored-tag small">Sponsored</span>
                  </span>
                  <strong>{item.project}</strong>
                  <span className="fs-rec-loc">{item.location}</span>
                  <span className="fs-rec-price">{priceLabel(item.priceFrom, item.priceTo)}</span>
                  <span className="fs-rec-blurb">{item.blurb}</span>
                  <span className="fs-rec-go">
                    Visit the developer&apos;s page <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="fs-hint">
            The developer pays to be listed here. Run any listing through the four steps like any other property.
          </p>
        </div>
      )}

      {/* 4. Financing, once decided */}
      <div className="fs-next">
        <h3>Decided? Arrange the financing</h3>
        <ol>
          <li>
            Run its exact upfront costs and instalment in the <Link href="/calculator">calculator</Link>.
          </li>
          <li>Check your CCRIS report, then ask two or three banks for the loan and compare their rates.</li>
          <li>Arrange the down payment, including any family help, before you sign the booking form.</li>
        </ol>
      </div>
    </>
  );
}
