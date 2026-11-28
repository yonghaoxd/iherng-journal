import { pageArticles } from '@/lib/articles';
import pricesData from '@/content/review-prices.json';
import sponsoredData from '@/content/sponsored.json';

/** A reviewed project, trimmed to what the 'What next' page shows. */
export interface ReviewPick {
  slug: string;
  name: string;
  title: string;
  location: string;
  state: string;
  propertyType: string;
  stage: string;
  date: string;
  priceFrom: number;
  priceTo: number | null;
  restricted: string | null;
}

/** A developer's paid placement (content/sponsored.json). */
export interface SponsoredPick {
  id: string;
  developer: string;
  project: string;
  location: string;
  state: string;
  propertyType: string;
  priceFrom: number;
  priceTo: number | null;
  blurb: string;
  url: string;
  start: string;
  end: string;
}

type PriceEntry = { from: number; to?: number; restricted?: string };
const prices = pricesData.prices as Record<string, PriceEntry>;

/** Every property review with a stated home price, newest first. Server side only. */
export function reviewPicks(): ReviewPick[] {
  return pageArticles
    .filter((article) => article.series === 'property-reviews' && prices[article.slug])
    .map((article) => {
      const price = prices[article.slug];
      const review = article as typeof article & {
        shortTitle?: string;
        location?: string;
        state?: string;
        propertyType?: string;
        stage?: string;
      };
      return {
        slug: article.slug,
        name: review.shortTitle ?? article.title,
        title: article.title,
        location: review.location ?? '',
        state: review.state ?? '',
        propertyType: review.propertyType ?? '',
        stage: review.stage ?? '',
        date: article.date,
        priceFrom: price.from,
        priceTo: price.to ?? null,
        restricted: price.restricted ?? null,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Placements that are well formed; the page itself checks the dates and the reader's range. */
export function sponsoredPicks(): SponsoredPick[] {
  const items = (sponsoredData as { items: unknown[] }).items;
  return items.filter((item): item is SponsoredPick => {
    const s = item as Partial<SponsoredPick>;
    return Boolean(
      s && s.id && s.project && s.developer && s.url?.startsWith('https://') && s.priceFrom && s.start && s.end,
    );
  }).map((s) => ({ ...s, priceTo: s.priceTo ?? null }));
}
