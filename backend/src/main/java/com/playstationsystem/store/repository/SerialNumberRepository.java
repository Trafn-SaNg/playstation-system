package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.SerialNumber;

public interface SerialNumberRepository extends MongoRepository<SerialNumber, String> {
    Optional<SerialNumber> findBySerialNumberIgnoreCase(String serialNumber);
    List<SerialNumber> findBySkuOrderByCreatedAtDesc(String sku);
    List<SerialNumber> findBySkuAndStatusOrderByCreatedAtAsc(String sku, SerialNumber.SerialStatus status);
}
