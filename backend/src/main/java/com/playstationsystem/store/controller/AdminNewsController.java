package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.NewsArticlePublishRequest;
import static com.playstationsystem.store.dto.ApiDtos.NewsArticleRequest;
import static com.playstationsystem.store.dto.ApiDtos.NewsArticleView;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.NewsService;

@RestController
@RequestMapping("/api/admin/news")
public class AdminNewsController {
    private final NewsService newsService;

    public AdminNewsController(NewsService newsService) {
        this.newsService = newsService;
    }

    @GetMapping
    public List<NewsArticleView> list() {
        return newsService.adminArticles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NewsArticleView create(@Valid @RequestBody NewsArticleRequest request) {
        return newsService.save(null, request);
    }

    @PutMapping("/{id}")
    public NewsArticleView update(@PathVariable String id, @Valid @RequestBody NewsArticleRequest request) {
        return newsService.save(id, request);
    }

    @PatchMapping("/{id}/published")
    public NewsArticleView publish(@PathVariable String id,
                                   @Valid @RequestBody NewsArticlePublishRequest request) {
        return newsService.setPublished(id, request.published());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        newsService.delete(id);
    }
}
