package com.playstationsystem.store.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.PurchaseOrder;

public interface PurchaseOrderRepository extends MongoRepository<PurchaseOrder, String> {
    List<PurchaseOrder> findAllByOrderByCreatedAtDesc();
}
