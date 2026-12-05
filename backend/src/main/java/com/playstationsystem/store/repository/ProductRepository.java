package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Product;

public interface ProductRepository extends MongoRepository<Product, String> {
    Optional<Product> findBySlug(String slug);
    Optional<Product> findBySlugAndActiveTrue(String slug);
    List<Product> findByActiveTrueOrderByFeaturedDescCreatedAtDesc();
    List<Product> findAllByOrderByCreatedAtDesc();
}
