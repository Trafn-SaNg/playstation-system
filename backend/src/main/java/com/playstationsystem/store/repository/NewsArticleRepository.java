package com.playstationsystem.store.repository;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.NewsArticle;

public interface NewsArticleRepository extends MongoRepository<NewsArticle, String> {
    List<NewsArticle> findByPublishedTrueOrderBySortOrderAscPublishedAtDesc(Pageable pageable);
    List<NewsArticle> findAllByOrderBySortOrderAscPublishedAtDesc();
}
