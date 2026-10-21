package com.playstationsystem.store.model;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document("inventory")
@CompoundIndex(name = "sku_warehouse_unique", def = "{'sku': 1, 'warehouseCode': 1}", unique = true)
public class Inventory {
    @Id private String id;
    private String sku;
    private String warehouseCode;
    private int quantityOnHand;
    private int quantityReserved;
    private Instant updatedAt;
    @Version private Long version;

    public int getQuantityAvailable() {
        return quantityOnHand - quantityReserved;
    }
}
