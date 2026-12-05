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
@Document("affiliate_programs")
public class AffiliateProgram {
    @Id private String id;
    @Indexed private String productId;
    private String productName;
    private String kocName;
    @Indexed private String kocCode;
    private BigDecimal commissionRate;
    private long totalClicks;
    private long totalOrders;
    @Builder.Default private BigDecimal totalCommission = BigDecimal.ZERO;
    @Indexed private boolean active;
    private Instant createdAt;
    private Instant updatedAt;
}
