package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.dto.ApiDtos.NewsArticleRequest;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.NewsArticle;
import com.playstationsystem.store.repository.NewsArticleRepository;

@ExtendWith(MockitoExtension.class)
class NewsServiceTest {
    @Mock NewsArticleRepository articles;
    private NewsService service;

    @BeforeEach
    void setup() {
        service = new NewsService(articles);
    }

    @Test
    void publicArticlesUsesPublishedOrderedQuery() {
        NewsArticle article = NewsArticle.builder().id("n1").published(true).sortOrder(1)
                .publishedAt(Instant.parse("2026-11-13T08:00:00Z")).title("QSSR")
                .category("Công nghệ").summary("Mô tả").sourceUrl("https://example.com")
                .imageUrl("/news/qssr.jpg").build();
        when(articles.findByPublishedTrueOrderBySortOrderAscPublishedAtDesc(any(Pageable.class)))
                .thenReturn(List.of(article));

        assertThat(service.publicArticles(3)).singleElement()
                .satisfies(view -> assertThat(view.title()).isEqualTo("QSSR"));
    }

    @Test
    void saveNormalizesEditableFields() {
        Instant publishedAt = Instant.parse("2026-11-13T08:00:00Z");
        when(articles.save(any(NewsArticle.class))).thenAnswer(invocation -> {
            NewsArticle article = invocation.getArgument(0);
            article.setId("n1");
            return article;
        });

        var saved = service.save(null, new NewsArticleRequest(publishedAt, " Công nghệ ",
                " Tiêu đề ", " Mô tả ", " https://example.com ", " /news/story.jpg ", true, 4));

        assertThat(saved.category()).isEqualTo("Công nghệ");
        assertThat(saved.title()).isEqualTo("Tiêu đề");
        assertThat(saved.imageUrl()).isEqualTo("/news/story.jpg");
        assertThat(saved.published()).isTrue();
        assertThat(saved.sortOrder()).isEqualTo(4);
    }

    @Test
    void deletingUnknownArticleReturnsNotFound() {
        when(articles.findById("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete("missing"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Không tìm thấy");
        verify(articles).findById("missing");
    }
}
