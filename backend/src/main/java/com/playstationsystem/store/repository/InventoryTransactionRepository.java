package com.playstationsystem.store.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.InventoryTransaction;

public interface InventoryTransactionRepository extends MongoRepository<InventoryTransaction, String> {
}
