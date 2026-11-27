package com.playstationsystem.store.model;

import java.math.BigDecimal;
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
@Document("product_variants")
public class ProductVariant {
    @Id private String id;
    @Indexed private String productId;
    @Indexed(unique = true) private String sku;
    private String name;
    private String edition;
    private String region;
    private String storage;
    private BigDecimal price;
    private BigDecimal compareAtPrice;
    private int lowStockThreshold;
    private boolean serialTracked;
    private boolean archived;
}
