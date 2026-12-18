package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.dto.ApiDtos.CustomerOrderReviewRequest;
import com.playstationsystem.store.dto.ApiDtos.ReviewReplyRequest;
import com.playstationsystem.store.dto.ApiDtos.ReviewCreateRequest;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.Review;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ReviewRepository;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {
    @Mock ReviewRepository reviews;
    @Mock ProductRepository products;
    @Mock OrderRepository orders;
    private ReviewService service;

    @BeforeEach
    void setup() {
        service = new ReviewService(reviews, products, orders);
    }

    @Test
    void deliveredOrderOwnerCanReviewPurchasedSku() {
        Order order = deliveredOrder();
        when(orders.findById("o1")).thenReturn(Optional.of(order));
        when(reviews.existsByEmailIgnoreCaseAndOrderCodeAndSku("buyer@example.com", "PS01", "PS5-SLIM"))
                .thenReturn(false);
        when(reviews.save(any(Review.class))).thenAnswer(invocation -> {
            Review review = invocation.getArgument(0);
            review.setId("r1");
            return review;
        });

        var result = service.createForOrder("buyer@example.com", "o1",
                new CustomerOrderReviewRequest("PS5-SLIM", 5, "Rất tốt", "Giao nhanh, máy hoạt động ổn định"));

        assertThat(result.sku()).isEqualTo("PS5-SLIM");
        assertThat(result.orderCode()).isEqualTo("PS01");
        assertThat(result.verifiedPurchase()).isTrue();
    }

    @Test
    void pendingOrderCannotBeReviewed() {
        Order order = deliveredOrder();
        order.setStatus(Order.OrderStatus.PENDING);
        when(orders.findById("o1")).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.createForOrder("buyer@example.com", "o1",
                new CustomerOrderReviewRequest("PS5-SLIM", 5, "Rất tốt", "Nội dung đánh giá")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("sau khi đã nhận hàng");
    }

    @Test
    void adminReplyIsSavedAndReturnedToCustomer() {
        Review review = Review.builder().id("r1").productId("p1")
                .customerName("Nguyễn Văn A").email("buyer@example.com")
                .rating(5).title("Rất tốt").comment("Sản phẩm ổn định").build();
        when(reviews.findById("r1")).thenReturn(Optional.of(review));
        when(reviews.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(products.findById("p1")).thenReturn(Optional.of(Product.builder().id("p1").name("PlayStation 5 Slim").build()));

        var result = service.reply("r1", "Quản trị viên", new ReviewReplyRequest("Cảm ơn bạn đã ủng hộ shop."));

        assertThat(result.shopReply()).isEqualTo("Cảm ơn bạn đã ủng hộ shop.");
        assertThat(result.shopRepliedBy()).isEqualTo("Quản trị viên");
        assertThat(result.shopRepliedAt()).isNotNull();
    }

    @Test
    void publicProductReviewUsesAuthenticatedIdentityAndRequiresPurchase() {
        Product product = Product.builder().id("p1").slug("ps5-slim").name("PlayStation 5 Slim").active(true).build();
        when(products.findBySlugAndActiveTrue("ps5-slim")).thenReturn(Optional.of(product));
        when(orders.existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(
                org.mockito.ArgumentMatchers.eq("buyer@example.com"), org.mockito.ArgumentMatchers.eq("p1"), any()))
                .thenReturn(true);
        when(reviews.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.create("ps5-slim",
                new ReviewCreateRequest("Tên giả", "attacker@example.com", 5, "Rất tốt", "Sản phẩm tốt"),
                "buyer@example.com", "Người mua thật");

        assertThat(result.customerName()).isEqualTo("Người mua thật");
        assertThat(result.verifiedPurchase()).isTrue();
    }

    @Test
    void rejectsReviewWithoutDeliveredPurchase() {
        Product product = Product.builder().id("p1").slug("ps5-slim").name("PlayStation 5 Slim").active(true).build();
        when(products.findBySlugAndActiveTrue("ps5-slim")).thenReturn(Optional.of(product));
        when(orders.existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(
                org.mockito.ArgumentMatchers.eq("buyer@example.com"), org.mockito.ArgumentMatchers.eq("p1"), any()))
                .thenReturn(false);

        assertThatThrownBy(() -> service.create("ps5-slim",
                new ReviewCreateRequest("Buyer", "buyer@example.com", 5, "Rất tốt", "Sản phẩm tốt"),
                "buyer@example.com", "Buyer"))
                .isInstanceOf(BusinessException.class).hasMessageContaining("đã nhận sản phẩm");
    }

    private Order deliveredOrder() {
        return Order.builder().id("o1").code("PS01").customerName("Nguyễn Văn A")
                .email("buyer@example.com").status(Order.OrderStatus.DELIVERED)
                .items(List.of(Order.OrderItem.builder().productId("p1").sku("PS5-SLIM")
                        .productName("PlayStation 5 Slim").quantity(1).build()))
                .build();
    }
}
