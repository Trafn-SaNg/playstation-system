package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.AdminReviewView;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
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
}
