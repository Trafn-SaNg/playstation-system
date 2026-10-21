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
@Document("purchase_orders")
public class PurchaseOrder {
    @Id private String id;
    @Indexed(unique = true) private String code;
    private String supplierId;
    private String supplierName;
    @Builder.Default private List<PurchaseItem> items = new ArrayList<>();
    private BigDecimal totalCost;
    private PurchaseStatus status;
    private Instant expectedAt;
    private String note;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PurchaseItem {
        private String sku;
        private int quantity;
        private int receivedQuantity;
        private BigDecimal unitCost;
        private BigDecimal lineTotal;
    }

    public enum PurchaseStatus { ORDERED, PARTIALLY_RECEIVED, RECEIVED, CANCELLED }
}
