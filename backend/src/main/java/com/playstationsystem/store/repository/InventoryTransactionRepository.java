package com.playstationsystem.store.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.InventoryTransaction;

public interface InventoryTransactionRepository extends MongoRepository<InventoryTransaction, String> {
    Page<InventoryTransaction> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<InventoryTransaction> findBySkuOrderByCreatedAtDesc(String sku, Pageable pageable);
    Page<InventoryTransaction> findByWarehouseCodeOrderByCreatedAtDesc(String warehouseCode, Pageable pageable);
    Page<InventoryTransaction> findBySkuAndWarehouseCodeOrderByCreatedAtDesc(
            String sku, String warehouseCode, Pageable pageable);
}
