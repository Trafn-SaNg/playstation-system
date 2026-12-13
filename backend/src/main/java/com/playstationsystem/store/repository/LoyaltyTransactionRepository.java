package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.LoyaltyTransaction;

public interface LoyaltyTransactionRepository extends MongoRepository<LoyaltyTransaction, String> {
    boolean existsBySourceKey(String sourceKey);
    Optional<LoyaltyTransaction> findBySourceKey(String sourceKey);
    List<LoyaltyTransaction> findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(String customerEmail);
}
