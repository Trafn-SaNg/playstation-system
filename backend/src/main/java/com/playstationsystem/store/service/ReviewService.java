package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ReviewCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.ReviewView;
import static com.playstationsystem.store.dto.ApiDtos.CustomerOrderReviewRequest;
import static com.playstationsystem.store.dto.ApiDtos.AdminReviewView;
import static com.playstationsystem.store.dto.ApiDtos.ReviewReplyRequest;

import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.Review;
import com.playstationsystem.store.model.Order;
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
        return create(slug, request, request.email(), request.customerName());
    }

    public ReviewView create(String slug, ReviewCreateRequest request, String authenticatedEmail,
                             String authenticatedName) {
        Product product = product(slug);
        boolean verified = orders.existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(authenticatedEmail, product.getId(),
                List.of(com.playstationsystem.store.model.Order.OrderStatus.DELIVERED,
                        com.playstationsystem.store.model.Order.OrderStatus.COMPLETED));
        if (!verified) {
            throw new BusinessException(HttpStatus.FORBIDDEN,
                    "Chỉ khách đã nhận sản phẩm mới có thể gửi đánh giá");
        }
        String customerName = authenticatedName == null || authenticatedName.isBlank()
                ? request.customerName().trim() : authenticatedName.trim();
        Review saved = reviews.save(Review.builder().productId(product.getId()).customerName(customerName)
                .email(authenticatedEmail.trim().toLowerCase()).rating(request.rating()).title(request.title())
                .comment(request.comment()).verifiedPurchase(true).approved(true).createdAt(Instant.now()).build());
        return toView(saved);
    }

    public AdminReviewView createForOrder(String email, String orderId, CustomerOrderReviewRequest request) {
        Order order = orders.findById(orderId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        if (!order.getEmail().equalsIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền đánh giá đơn hàng này");
        }
        if (order.getStatus() != Order.OrderStatus.DELIVERED
                && order.getStatus() != Order.OrderStatus.COMPLETED) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Chỉ có thể đánh giá sản phẩm sau khi đã nhận hàng");
        }
        Order.OrderItem item = order.getItems().stream()
                .filter(candidate -> candidate.getSku().equalsIgnoreCase(request.sku()))
                .findFirst()
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND,
                        "Sản phẩm không thuộc đơn hàng này"));
        if (reviews.existsByEmailIgnoreCaseAndOrderCodeAndSku(email, order.getCode(), item.getSku())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Sản phẩm này đã được đánh giá");
        }
        Review saved = reviews.save(Review.builder()
                .productId(item.getProductId()).sku(item.getSku()).orderCode(order.getCode())
                .customerName(order.getCustomerName()).email(email.toLowerCase())
                .rating(request.rating()).title(request.title()).comment(request.comment())
                .verifiedPurchase(true).approved(true).createdAt(Instant.now()).build());
        return toAdminView(saved, item.getProductName());
    }

    public List<AdminReviewView> listAll() {
        return reviews.findAllByOrderByCreatedAtDesc().stream()
                .map(review -> {
                    String productName = products.findById(review.getProductId())
                            .map(Product::getName).orElse("Sản phẩm không còn kinh doanh");
                    return toAdminView(review, productName);
                })
                .toList();
    }

    public List<AdminReviewView> listForCustomer(String email) {
        return reviews.findByEmailIgnoreCaseOrderByCreatedAtDesc(email).stream()
                .map(review -> toAdminView(review, products.findById(review.getProductId())
                        .map(Product::getName).orElse("Sản phẩm không còn kinh doanh")))
                .toList();
    }

    public AdminReviewView reply(String id, String adminName, ReviewReplyRequest request) {
        Review review = reviews.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá"));
        review.setShopReply(request.reply().trim());
        review.setShopRepliedAt(Instant.now());
        review.setShopRepliedBy(adminName);
        Review saved = reviews.save(review);
        String productName = products.findById(saved.getProductId())
                .map(Product::getName).orElse("Sản phẩm không còn kinh doanh");
        return toAdminView(saved, productName);
    }

    private Product product(String slug) {
        return products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    private ReviewView toView(Review review) {
        return new ReviewView(review.getId(), review.getCustomerName(), review.getRating(), review.getTitle(),
                review.getComment(), review.isVerifiedPurchase(), review.getCreatedAt(),
                review.getShopReply(), review.getShopRepliedAt());
    }

    private AdminReviewView toAdminView(Review review, String productName) {
        return new AdminReviewView(review.getId(), review.getProductId(), productName,
                review.getSku(), review.getOrderCode(), review.getCustomerName(), review.getEmail(),
                review.getRating(), review.getTitle(), review.getComment(),
                review.isVerifiedPurchase(), review.isApproved(), review.getCreatedAt(),
                review.getShopReply(), review.getShopRepliedAt(), review.getShopRepliedBy());
    }
}
