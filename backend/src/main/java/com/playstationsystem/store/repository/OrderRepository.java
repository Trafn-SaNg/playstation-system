package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;
import java.time.Instant;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.Order;

public interface OrderRepository extends MongoRepository<Order, String> {
    Optional<Order> findByCode(String code);
    Optional<Order> findByCodeAndEmailIgnoreCase(String code, String email);
    List<Order> findAllByOrderByCreatedAtDesc();
    List<Order> findByStatus(Order.OrderStatus status);
    List<Order> findByCreatedAtGreaterThanEqualOrderByCreatedAtDesc(Instant from);
    long countByStatus(Order.OrderStatus status);
    boolean existsByEmailIgnoreCaseAndItemsProductIdAndStatusIn(
            String email, String productId, Collection<Order.OrderStatus> statuses);
    List<Order> findByEmailIgnoreCaseOrderByCreatedAtDesc(String email);
}
