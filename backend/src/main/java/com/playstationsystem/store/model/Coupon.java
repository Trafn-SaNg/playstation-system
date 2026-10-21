package com.playstationsystem.store.model;

import java.math.BigDecimal;
import java.time.Instant;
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
@Document("coupons")
public class Coupon {
    @Id private String id;
    @Indexed(unique = true) private String code;
    private String description;
    private DiscountType discountType;
    private BigDecimal value;
    private BigDecimal minimumOrder;
    private BigDecimal maximumDiscount;
    private Instant startsAt;
    private Instant endsAt;
    private int usageLimit;
    private int usedCount;
    private boolean active;

    public enum DiscountType { PERCENT, FIXED }
}
