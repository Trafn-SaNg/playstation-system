package com.playstationsystem.store.model;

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
@Document("inventory_transactions")
public class InventoryTransaction {
    @Id private String id;
    @Indexed private String sku;
    private String warehouseCode;
    private TransactionType type;
    private int quantity;
    private String reference;
    private String note;
    private Integer quantityOnHandAfter;
    private Integer quantityReservedAfter;
    private Integer quantityAvailableAfter;
    private Instant createdAt;

    public enum TransactionType { PURCHASE, RESERVE, RELEASE, SALE, ADJUSTMENT }
}
