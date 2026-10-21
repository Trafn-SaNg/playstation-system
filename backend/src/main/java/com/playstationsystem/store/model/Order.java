package com.playstationsystem.store.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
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
@Document("orders")
public class Order {
    @Id private String id;
    @Indexed(unique = true) private String code;
    private String customerName;
    private String email;
    private String phone;
    private String shippingAddress;
    @Builder.Default private List<OrderItem> items = new ArrayList<>();
    private BigDecimal subtotal;
    private BigDecimal shippingFee;
    private BigDecimal discount;
    private BigDecimal total;
    private String couponCode;
    private String customerNote;
    private PaymentMethod paymentMethod;
    private OrderStatus status;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItem {
        private String productId;
        private String variantId;
        private String sku;
        private String productName;
        private String variantName;
        private String imageUrl;
        private int quantity;
        private BigDecimal unitPrice;
        private BigDecimal lineTotal;
        @Builder.Default private List<String> serialNumbers = new ArrayList<>();
    }

    public enum PaymentMethod { COD, BANK_TRANSFER }
    public enum OrderStatus { PENDING, CONFIRMED, PACKING, SHIPPING, DELIVERED, COMPLETED, CANCELLED }
}
