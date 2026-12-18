'use client';

import { type ChangeEvent, type SyntheticEvent, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { CalendarDays, Check, Eye, EyeOff, ImagePlus, Loader2, Newspaper, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { api, API_URL } from '@/lib/api';
import { newsApi } from '@/features/news/api';
import type { NewsArticle, NewsArticlePayload } from '@/features/news/types';

type EditorState = {
  title: string;
  summary: string;
  category: string;
  imageUrl: string;
  sourceUrl: string;
  publishedAt: string;
  published: boolean;
  sortOrder: string;
};

const localDateTime = (value: string | Date = new Date()) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const emptyEditor = (): EditorState => ({
  title: '',
  summary: '',
  category: 'Công nghệ PlayStation',
  imageUrl: '',
  sourceUrl: 'https://blog.playstation.com/',
  publishedAt: localDateTime(),
  published: true,
  sortOrder: '0',
});

const displayImageUrl = (url: string) => {
  if (!url.startsWith('/uploads/')) return url;
  return `${API_URL.replace(/\/api\/?$/, '')}${url}`;
};

const articleToEditor = (article: NewsArticle): EditorState => ({
  title: article.title,
  summary: article.summary,
  category: article.category,
  imageUrl: article.imageUrl,
  sourceUrl: article.sourceUrl,
  publishedAt: localDateTime(article.publishedAt),
  published: article.published,
  sortOrder: String(article.sortOrder),
});

const formatDate = (value: string) => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value));

export function NewsPanel({ token }: { token: string }) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [editor, setEditor] = useState<EditorState>(emptyEditor);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const publishedCount = useMemo(() => articles.filter((item) => item.published).length, [articles]);

  useEffect(() => {
    let active = true;
    newsApi.adminList(token)
      .then((data) => { if (active) setArticles(data); })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải danh sách bài viết'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const resetEditor = () => {
    setEditingId(null);
    setEditor(emptyEditor());
    setError('');
  };

  const edit = (article: NewsArticle) => {
    setEditingId(article.id);
    setEditor(articleToEditor(article));
    setError('');
    setNotice('');
    document.querySelector('#news-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const result = await api.uploadProductImage(token, file);
      setEditor((current) => ({ ...current, imageUrl: displayImageUrl(result.url) }));
      setNotice('Ảnh đã được tải lên. Hãy lưu bài viết để áp dụng.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải ảnh lên');
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload: NewsArticlePayload = {
      title: editor.title.trim(),
      summary: editor.summary.trim(),
      category: editor.category.trim(),
      imageUrl: editor.imageUrl.trim(),
      sourceUrl: editor.sourceUrl.trim(),
      publishedAt: new Date(editor.publishedAt).toISOString(),
      published: editor.published,
      sortOrder: Number(editor.sortOrder) || 0,
    };
    try {
      const wasEditing = Boolean(editingId);
      const saved = editingId
        ? await newsApi.update(token, editingId, payload)
        : await newsApi.create(token, payload);
      setArticles((current) => {
        const next = editingId
          ? current.map((item) => item.id === saved.id ? saved : item)
          : [saved, ...current];
        return next.sort((a, b) => a.sortOrder - b.sortOrder || new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      });
      setEditingId(null);
      setEditor(emptyEditor());
      setNotice(wasEditing ? 'Đã cập nhật bài viết.' : 'Đã tạo bài viết mới.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể lưu bài viết');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (article: NewsArticle) => {
    setError('');
    setNotice('');
    try {
      const updated = await newsApi.setPublished(token, article.id, !article.published);
      setArticles((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(updated.published ? 'Bài viết đã được xuất bản.' : 'Bài viết đã được ẩn khỏi trang chủ.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể đổi trạng thái bài viết');
    }
  };

  const remove = async (article: NewsArticle) => {
    if (!window.confirm(`Xóa bài “${article.title}”? Thao tác này không thể hoàn tác.`)) return;
    setError('');
    setNotice('');
    try {
      await newsApi.remove(token, article.id);
      setArticles((current) => current.filter((item) => item.id !== article.id));
      if (editingId === article.id) resetEditor();
      setNotice('Đã xóa bài viết.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể xóa bài viết');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">Nội dung cửa hàng</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight">Tin công nghệ</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ảnh và nội dung đã xuất bản sẽ hiển thị ngay tại “Tin công nghệ mới nhất” trên trang chủ.</p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl border bg-white px-4 py-2 text-sm shadow-sm"><strong>{articles.length}</strong> bài viết</div>
          <div className="rounded-xl border bg-emerald-50 px-4 py-2 text-sm text-emerald-700 shadow-sm"><strong>{publishedCount}</strong> đang hiện</div>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">{error}</p>}
      {notice && <output className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"><Check className="size-4" /> {notice}</output>}

      <form id="news-editor" onSubmit={save} className="rounded-3xl border bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-lg font-black">{editingId ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}</h3><p className="mt-1 text-xs text-muted-foreground">Điền đầy đủ tiêu đề, ảnh, nội dung tóm tắt và đường dẫn nguồn.</p></div>
          {editingId && <Button type="button" variant="outline" onClick={resetEditor}><X className="size-4" /> Hủy chỉnh sửa</Button>}
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_340px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <label htmlFor="news-title" className="sm:col-span-2"><span className="mb-1.5 block text-xs font-bold">Tiêu đề</span><Input id="news-title" required maxLength={180} value={editor.title} onChange={(event) => setEditor((current) => ({ ...current, title: event.target.value }))} placeholder="Ví dụ: Công nghệ PSSR mới trên PS5 Pro" /></label>
            <label htmlFor="news-category"><span className="mb-1.5 block text-xs font-bold">Chuyên mục</span><Input id="news-category" required maxLength={60} value={editor.category} onChange={(event) => setEditor((current) => ({ ...current, category: event.target.value }))} /></label>
            <label htmlFor="news-sort"><span className="mb-1.5 block text-xs font-bold">Thứ tự ưu tiên</span><Input id="news-sort" type="number" min="0" value={editor.sortOrder} onChange={(event) => setEditor((current) => ({ ...current, sortOrder: event.target.value }))} /></label>
            <label htmlFor="news-summary" className="sm:col-span-2"><span className="mb-1.5 block text-xs font-bold">Mô tả ngắn</span><Textarea id="news-summary" required maxLength={500} rows={4} value={editor.summary} onChange={(event) => setEditor((current) => ({ ...current, summary: event.target.value }))} placeholder="Nội dung tóm tắt hiển thị bên dưới tiêu đề..." /></label>
            <label htmlFor="news-source" className="sm:col-span-2"><span className="mb-1.5 block text-xs font-bold">Đường dẫn bài viết nguồn</span><Input id="news-source" required type="url" value={editor.sourceUrl} onChange={(event) => setEditor((current) => ({ ...current, sourceUrl: event.target.value }))} /></label>
            <label htmlFor="news-published-at"><span className="mb-1.5 block text-xs font-bold">Ngày xuất bản</span><Input id="news-published-at" required type="datetime-local" value={editor.publishedAt} onChange={(event) => setEditor((current) => ({ ...current, publishedAt: event.target.value }))} /></label>
            <label htmlFor="news-published" className="flex items-end"><span className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl border bg-slate-50 px-3 text-sm font-semibold"><input id="news-published" type="checkbox" checked={editor.published} onChange={(event) => setEditor((current) => ({ ...current, published: event.target.checked }))} className="size-4 accent-blue-600" /> Xuất bản trên trang chủ</span></label>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold">Ảnh đại diện 16:9</span>
            <div className="relative aspect-video overflow-hidden rounded-2xl border bg-slate-100">
              {editor.imageUrl ? <Image src={displayImageUrl(editor.imageUrl)} alt="Xem trước ảnh bài viết" fill unoptimized className="object-cover" /> : <div className="grid h-full place-items-center text-center text-xs text-slate-400"><div><ImagePlus className="mx-auto mb-2 size-8" />Chưa có ảnh đại diện</div></div>}
            </div>
            <label className="motion-press mt-3 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border bg-white text-sm font-bold text-primary hover:bg-blue-50">
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {uploading ? 'Đang tải ảnh...' : 'Tải ảnh từ máy'}
              <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={uploadImage} />
            </label>
            <Input required className="mt-3" value={editor.imageUrl} onChange={(event) => setEditor((current) => ({ ...current, imageUrl: event.target.value }))} placeholder="Hoặc nhập /news/ten-anh.jpg" />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button type="submit" disabled={saving || uploading}>{saving ? <Loader2 className="size-4 animate-spin" /> : editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />} {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo bài viết'}</Button>
        </div>
      </form>

      <div className="rounded-3xl border bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-2"><Newspaper className="size-5 text-primary" /><h3 className="text-lg font-black">Danh sách bài viết</h3></div>
        {loading ? <div className="grid min-h-48 place-items-center text-sm text-muted-foreground"><Loader2 className="mb-2 size-6 animate-spin text-primary" />Đang tải bài viết...</div> : articles.length === 0 ? <div className="mt-5 rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">Chưa có bài viết. Hãy tạo bài đầu tiên ở biểu mẫu phía trên.</div> : (
          <div className="mt-5 space-y-3">
            {articles.map((article) => (
              <article key={article.id} className="grid gap-4 rounded-2xl border p-3 transition hover:border-blue-200 hover:shadow-sm sm:grid-cols-[150px_1fr_auto] sm:items-center">
                <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-100"><Image src={displayImageUrl(article.imageUrl)} alt={article.title} fill unoptimized className="object-cover" /></div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><Badge variant={article.published ? 'default' : 'secondary'}>{article.published ? 'Đang xuất bản' : 'Bản nháp'}</Badge><span className="text-[11px] font-bold uppercase tracking-wide text-primary">{article.category}</span></div>
                  <h4 className="mt-2 truncate font-bold">{article.title}</h4>
                  <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{article.summary}</p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500"><CalendarDays className="size-3" /> {formatDate(article.publishedAt)} · Ưu tiên {article.sortOrder}</p>
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <Button type="button" size="sm" variant="outline" onClick={() => edit(article)}><Pencil className="size-3.5" /> Sửa</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => void togglePublished(article)}>{article.published ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}{article.published ? 'Ẩn' : 'Đăng'}</Button>
                  <Button type="button" size="sm" variant="outline" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => void remove(article)}><Trash2 className="size-3.5" /> Xóa</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
