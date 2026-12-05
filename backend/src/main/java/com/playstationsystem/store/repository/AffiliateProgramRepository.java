package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.AffiliateProgram;

public interface AffiliateProgramRepository extends MongoRepository<AffiliateProgram, String> {
    List<AffiliateProgram> findAllByOrderByUpdatedAtDesc();
    List<AffiliateProgram> findByProductIdAndActiveTrue(String productId);
    Optional<AffiliateProgram> findByProductIdAndKocCodeIgnoreCase(String productId, String kocCode);
}
