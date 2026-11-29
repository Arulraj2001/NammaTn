import React from 'react';
import nextDynamic from 'next/dynamic';
import Link from 'next/link';
import { getExplorePosts } from '@/lib/publicHubServer';
import { DISTRICTS } from '@/lib/seo-data';
import Breadcrumbs from '@/components/seo/Breadcrumbs';

export const dynamic = 'force-dynamic';

const InteractiveHomeMap = nextDynamic(() => import('@/components/home/InteractiveHomeMap'), { ssr: false });

export const metadata = {
  title: 'Tamil Nadu Interactive Civic Map | All 38 Districts | VizhiTN',
  description: 'Explore live power cuts, water issues, road complaints, and civic reports plotted across all 38 districts of Tamil Nadu.',
  alternates: { canonical: '/map' },
};

export default async function Page() {
  const posts = await getExplorePosts(60);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: 'Civic Map', href: '/map' }]} />

      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Tamil Nadu Live Civic Map
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Interactive district-wise map of verified citizen reports, TANGEDCO power alerts, and public utility updates across all 38 districts.
        </p>
      </header>

      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm min-h-[460px]">
        <InteractiveHomeMap posts={posts} />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
          Jump to District Hub
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {DISTRICTS.map((d) => (
            <Link
              key={d.slug}
              href={`/${d.slug}`}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors truncate"
            >
              {d.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
