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
@Document("marketing_campaigns")
public class MarketingCampaign {
    @Id private String id;
    private String name;
    @Indexed private CampaignType type;
    @Builder.Default private List<String> productIds = new ArrayList<>();
    private BigDecimal discountPercent;
    private BigDecimal discountAmount;
    private String voucherCode;
    private String badge;
    private Instant startsAt;
    private Instant endsAt;
    @Indexed private boolean active;
    private Instant createdAt;
    private Instant updatedAt;

    public enum CampaignType { PRODUCT_DISCOUNT, FLASH_SALE, NEW_ARRIVAL, VOUCHER }
}
