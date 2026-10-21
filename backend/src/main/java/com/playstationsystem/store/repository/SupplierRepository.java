package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Supplier;

public interface SupplierRepository extends MongoRepository<Supplier, String> {
    Optional<Supplier> findByCodeIgnoreCase(String code);
    List<Supplier> findAllByOrderByNameAsc();
}
