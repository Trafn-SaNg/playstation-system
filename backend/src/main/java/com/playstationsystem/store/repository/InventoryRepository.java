package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Inventory;

public interface InventoryRepository extends MongoRepository<Inventory, String> {
    Optional<Inventory> findBySkuAndWarehouseCode(String sku, String warehouseCode);
    List<Inventory> findBySku(String sku);
}
