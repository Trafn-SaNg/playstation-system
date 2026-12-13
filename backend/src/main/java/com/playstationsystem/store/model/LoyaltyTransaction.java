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
@Document("loyalty_transactions")
public class LoyaltyTransaction {
    @Id private String id;
    @Indexed private String customerEmail;
    @Indexed(unique = true) private String sourceKey;
    private TransactionType type;
    private int points;
    private int balanceAfter;
    private int lifetimeAfter;
    private String orderId;
    private String orderCode;
    private String description;
    @Indexed private Instant createdAt;

    public enum TransactionType { EARNED, REDEEMED, ADJUSTMENT, WELCOME }
}
