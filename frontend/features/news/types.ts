export type NewsArticle = {
  id: string;
  title: string;
  summary: string;
  category: string;
  imageUrl: string;
  sourceUrl: string;
  publishedAt: string;
  published: boolean;
  sortOrder: number;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type NewsArticlePayload = Omit<NewsArticle, 'id' | 'createdAt' | 'updatedAt'>;
