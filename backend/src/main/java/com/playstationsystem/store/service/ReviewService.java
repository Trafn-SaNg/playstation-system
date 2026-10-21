package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ReviewCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.ReviewView;

import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.Review;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ReviewRepository;
import com.playstationsystem.store.exception.BusinessException;
import org.springframework.http.HttpStatus;

@Service
public class ReviewService {
    private final ReviewRepository reviews;
    private final ProductRepository products;
    private final OrderRepository orders;

    public ReviewService(ReviewRepository reviews, ProductRepository products, OrderRepository orders) {
        this.reviews = reviews;
        this.products = products;
        this.orders = orders;
    }

    public List<ReviewView> list(String slug) {
        Product product = product(slug);
        return reviews.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(product.getId()).stream()
                .map(this::toView).toList();
    }

    public ReviewView create(String slug, ReviewCreateRequest request) {
        Product product = product(slug);
        boolean verified = orders.existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(request.email(), product.getId(),
                List.of(com.playstationsystem.store.model.Order.OrderStatus.DELIVERED,
                        com.playstationsystem.store.model.Order.OrderStatus.COMPLETED));
        Review saved = reviews.save(Review.builder().productId(product.getId()).customerName(request.customerName())
                .email(request.email().toLowerCase()).rating(request.rating()).title(request.title())
                .comment(request.comment()).verifiedPurchase(verified).approved(true).createdAt(Instant.now()).build());
        return toView(saved);
    }

    private Product product(String slug) {
        return products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    private ReviewView toView(Review review) {
        return new ReviewView(review.getId(), review.getCustomerName(), review.getRating(), review.getTitle(),
                review.getComment(), review.isVerifiedPurchase(), review.getCreatedAt());
    }
}
