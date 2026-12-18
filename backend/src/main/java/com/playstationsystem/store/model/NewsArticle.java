package com.playstationsystem.store.model;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document("news_articles")
public class NewsArticle {
    @Id private String id;
    @Indexed private Instant publishedAt;
    private int sortOrder;
    private String category;
    private String title;
    private String summary;
    private String sourceUrl;
    private String imageUrl;
    private boolean published;
    private Instant createdAt;
    private Instant updatedAt;
}
