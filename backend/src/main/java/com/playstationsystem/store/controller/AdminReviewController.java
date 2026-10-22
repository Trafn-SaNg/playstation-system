package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.AdminReviewView;
import static com.playstationsystem.store.dto.ApiDtos.ReviewReplyRequest;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import jakarta.validation.Valid;
import com.playstationsystem.store.service.ReviewService;

@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {
    private final ReviewService reviews;

    public AdminReviewController(ReviewService reviews) {
        this.reviews = reviews;
    }

    @GetMapping
    public List<AdminReviewView> list() {
        return reviews.listAll();
    }

    @PatchMapping("/{id}/reply")
    public AdminReviewView reply(@PathVariable String id, @AuthenticationPrincipal Jwt jwt,
                                 @Valid @RequestBody ReviewReplyRequest request) {
        return reviews.reply(id, jwt.getClaimAsString("name"), request);
    }
}
