'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Newspaper, RefreshCw } from 'lucide-react';
import { newsApi } from '../api';
import type { NewsArticle } from '../types';

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
};

export function HomeNewsSection() {
  const [stories, setStories] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStories = () => {
    setLoading(true);
    setError('');
    newsApi.published(3)
      .then(setStories)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải tin công nghệ'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    newsApi.published(3)
      .then((data) => { if (active) setStories(data); })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải tin công nghệ'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section id="stories" className="overflow-hidden py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div data-reveal="up" className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="section-kicker">PlayStation Stories</p>
            <h2 className="mt-3 text-4xl font-black tracking-[-.05em] sm:text-5xl">Tin công nghệ mới nhất</h2>
          </div>
          <a href="https://blog.playstation.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-primary transition hover:gap-3">
            Đọc PlayStation Blog <ArrowRight className="size-4" />
          </a>
        </div>

        {loading ? (
          <div aria-label="Đang tải tin mới" className="mt-10 grid gap-5 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="overflow-hidden rounded-[1.75rem] border bg-white"><div className="h-56 animate-pulse bg-slate-200" /><div className="space-y-3 p-6"><div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" /><div className="h-4 animate-pulse rounded bg-slate-100" /><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" /></div></div>)}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-[1.75rem] border border-rose-200 bg-rose-50 p-8 text-center">
            <Newspaper className="mx-auto size-8 text-rose-500" />
            <h3 className="mt-3 font-bold text-rose-800">Chưa thể tải tin công nghệ</h3>
            <p className="mt-2 text-sm text-rose-700">{error}</p>
            <button type="button" onClick={loadStories} className="motion-press mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white"><RefreshCw className="size-4" /> Thử lại</button>
          </div>
        ) : stories.length === 0 ? (
          <div className="mt-10 rounded-[1.75rem] border border-dashed p-10 text-center text-muted-foreground"><Newspaper className="mx-auto mb-3 size-8" /><p>Chưa có bài viết nào được xuất bản.</p></div>
        ) : (
          <div className="motion-stagger mt-10 grid gap-5 lg:grid-cols-3">
            {stories.map((story, index) => (
              <a key={story.id} href={story.sourceUrl} target="_blank" rel="noreferrer" data-reveal="up" data-reveal-delay={String(index + 1)} data-spotlight data-tilt="3.2" className="news-card story-card tech-card group relative flex min-h-full flex-col overflow-hidden rounded-[1.75rem] border bg-white shadow-sm">
                <div className="news-cover relative h-56 overflow-hidden bg-[#07132f]">
                  <Image src={story.imageUrl} alt={story.title} fill unoptimized sizes="(max-width: 1024px) 100vw, 33vw" className="news-cover-image object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050b1d]/90 via-[#050b1d]/10 to-transparent" />
                  <div className="news-pointer-glow absolute inset-0" />
                  <div className="story-grid news-grid absolute inset-0 opacity-20" />
                  <span className="news-scan-line absolute inset-x-0" aria-hidden="true" />
                  <span className="news-corner news-corner-top absolute left-4 top-4" aria-hidden="true" />
                  <span className="news-corner news-corner-bottom absolute bottom-4 right-4" aria-hidden="true" />
                  <span className="absolute left-6 top-6 z-10 rounded-full border border-white/20 bg-black/25 px-3 py-1 font-mono text-[11px] text-white/85 backdrop-blur-md">{formatDate(story.publishedAt)}</span>
                  <span className="absolute bottom-6 left-6 z-10 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">{story.category}</span>
                </div>
                <div className="news-card-body relative flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-black leading-7 tracking-[-.03em] transition-colors group-hover:text-primary">{story.title}</h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{story.summary}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-bold text-primary">Đọc bài viết <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-2" /></span>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
