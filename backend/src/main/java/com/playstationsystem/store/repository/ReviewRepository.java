package com.playstationsystem.store.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Review;

public interface ReviewRepository extends MongoRepository<Review, String> {
    List<Review> findByProductIdAndApprovedTrueOrderByCreatedAtDesc(String productId);
    List<Review> findAllByOrderByCreatedAtDesc();
    List<Review> findByEmailIgnoreCaseOrderByCreatedAtDesc(String email);
    boolean existsByEmailIgnoreCaseAndOrderCodeAndSku(String email, String orderCode, String sku);
}
