import { notFound, redirect } from 'next/navigation';
import { FourSteps } from '@/components/four-steps';
import { FOUR_STEPS_PAGES, findPage } from '@/lib/four-steps-pages';
import { SITE_NAME } from '@/lib/seo';
import { reviewPicks, sponsoredPicks } from '@/lib/recommend';

/** One page of the 4 Steps notebook. Step 1 is /four-steps itself, the indexed page. */
export function generateStaticParams() {
  return FOUR_STEPS_PAGES.filter((page) => page.id !== '1').map((page) => ({ page: page.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const { page: id } = await params;
  const page = findPage(id);
  if (!page) return { title: 'Page not found' };
  const title = `Step ${page.step}${page.sub ? `.${page.sub}` : ''}: ${page.title.replace(/\.$/, '')}`;
  return {
    title: `${title} · Sean's 4 Basic Steps`,
    description: `Sean's 4 basic steps before buying a property, one page at a time. ${page.title}`,
    alternates: { canonical: '/four-steps' },
    robots: { index: false, follow: true },
    openGraph: { siteName: SITE_NAME, url: `/four-steps/${page.id}`, title },
  };
}

export default async function FourStepsNotebookPage({ params }: { params: Promise<{ page: string }> }) {
  const { page: id } = await params;
  if (id === '1') redirect('/four-steps');
  if (!findPage(id)) notFound();
  return (
    <main id="main" className="fs-page">
      {id === '4-next' ? (
        <FourSteps page={id} reviews={reviewPicks()} sponsored={sponsoredPicks()} />
      ) : (
        <FourSteps page={id} />
      )}
    </main>
  );
}
