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
@Document("reviews")
public class Review {
    @Id private String id;
    @Indexed private String productId;
    @Indexed private String sku;
    @Indexed private String orderCode;
    private String customerName;
    private String email;
    private int rating;
    private String title;
    private String comment;
    private boolean verifiedPurchase;
    private boolean approved;
    private Instant createdAt;
    private String shopReply;
    private Instant shopRepliedAt;
    private String shopRepliedBy;
}
