package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.NewsArticleView;

import java.util.List;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.NewsService;

@RestController
@RequestMapping("/api/news")
@Validated
public class NewsController {
    private final NewsService newsService;

    public NewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    public List<NewsArticleView> list(
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int limit) {
        return newsService.publicArticles(limit);
    }
}
