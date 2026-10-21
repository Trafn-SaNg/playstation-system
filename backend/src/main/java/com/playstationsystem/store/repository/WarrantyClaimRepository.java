package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.WarrantyClaim;

public interface WarrantyClaimRepository extends MongoRepository<WarrantyClaim, String> {
    Optional<WarrantyClaim> findByCodeIgnoreCase(String code);
    List<WarrantyClaim> findAllByOrderByCreatedAtDesc();
    List<WarrantyClaim> findByEmailIgnoreCaseOrderByCreatedAtDesc(String email);
}
