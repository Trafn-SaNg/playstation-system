package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.NewsArticleRequest;
import static com.playstationsystem.store.dto.ApiDtos.NewsArticleView;

import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.NewsArticle;
import com.playstationsystem.store.repository.NewsArticleRepository;

@Service
public class NewsService {
    private final NewsArticleRepository articles;

    public NewsService(NewsArticleRepository articles) {
        this.articles = articles;
    }

    public List<NewsArticleView> publicArticles(int limit) {
        return articles.findByPublishedTrueOrderBySortOrderAscPublishedAtDesc(PageRequest.of(0, limit))
                .stream().map(this::view).toList();
    }

    public List<NewsArticleView> adminArticles() {
        return articles.findAllByOrderBySortOrderAscPublishedAtDesc().stream().map(this::view).toList();
    }

    public NewsArticleView save(String id, NewsArticleRequest request) {
        NewsArticle article = id == null ? new NewsArticle() : find(id);
        Instant now = Instant.now();
        if (article.getCreatedAt() == null) article.setCreatedAt(now);
        article.setCategory(request.category().trim());
        article.setTitle(request.title().trim());
        article.setSummary(request.summary().trim());
        article.setSourceUrl(request.sourceUrl().trim());
        article.setImageUrl(request.imageUrl().trim());
        article.setPublishedAt(request.publishedAt());
        article.setPublished(request.published());
        article.setSortOrder(request.sortOrder());
        article.setUpdatedAt(now);
        return view(articles.save(article));
    }

    public NewsArticleView setPublished(String id, boolean published) {
        NewsArticle article = find(id);
        article.setPublished(published);
        article.setUpdatedAt(Instant.now());
        return view(articles.save(article));
    }

    public void delete(String id) {
        NewsArticle article = find(id);
        articles.delete(article);
    }

    private NewsArticle find(String id) {
        return articles.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy bài viết"));
    }

    private NewsArticleView view(NewsArticle article) {
        return new NewsArticleView(article.getId(), article.getTitle(), article.getSummary(),
                article.getCategory(), article.getImageUrl(), article.getSourceUrl(), article.getPublishedAt(),
                article.isPublished(), article.getSortOrder(), article.getCreatedAt(), article.getUpdatedAt());
    }
}
