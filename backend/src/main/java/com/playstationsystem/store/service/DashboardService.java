package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.DashboardView;

import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductRepository;

@Service
public class DashboardService {
    private final ProductRepository products;
    private final OrderRepository orders;
    private final InventoryService inventory;

    public DashboardService(ProductRepository products, OrderRepository orders, InventoryService inventory) {
        this.products = products;
        this.orders = orders;
        this.inventory = inventory;
    }

    public DashboardView dashboard() {
        Map<String, Long> byStatus = new java.util.LinkedHashMap<>();
        for (Order.OrderStatus status : Order.OrderStatus.values()) {
            byStatus.put(status.name(), orders.countByStatus(status));
        }
        BigDecimal revenue = orders.findAll().stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.COMPLETED)
                .map(Order::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        long lowStock = inventory.list().stream().filter(view -> view.lowStock()).count();
        return new DashboardView(products.count(), orders.count(), orders.countByStatus(Order.OrderStatus.PENDING),
                lowStock, revenue, byStatus);
    }
}
