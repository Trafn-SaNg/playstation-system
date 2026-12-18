package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ReviewCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.ReviewView;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.ReviewService;

@RestController
@RequestMapping("/api/products/{slug}/reviews")
public class ReviewController {
    private final ReviewService reviews;

    public ReviewController(ReviewService reviews) { this.reviews = reviews; }

    @GetMapping
    public List<ReviewView> list(@PathVariable String slug) { return reviews.list(slug); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewView create(@PathVariable String slug, @Valid @RequestBody ReviewCreateRequest request,
                             @AuthenticationPrincipal Jwt jwt) {
        return reviews.create(slug, request, jwt.getSubject(), jwt.getClaimAsString("name"));
    }
}
