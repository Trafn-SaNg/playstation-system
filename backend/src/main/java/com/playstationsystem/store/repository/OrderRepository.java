package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Order;

public interface OrderRepository extends MongoRepository<Order, String> {
    Optional<Order> findByCode(String code);
    Optional<Order> findByCodeAndEmailIgnoreCase(String code, String email);
    List<Order> findAllByOrderByCreatedAtDesc();
    long countByStatus(Order.OrderStatus status);
    boolean existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(
            String email, String productId, Collection<Order.OrderStatus> statuses);
    List<Order> findByEmailIgnoreCaseOrderByCreatedAtDesc(String email);
}
