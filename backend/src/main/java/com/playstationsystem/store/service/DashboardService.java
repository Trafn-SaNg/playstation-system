package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.DashboardView;
import static com.playstationsystem.store.dto.ApiDtos.AnalyticsView;
import static com.playstationsystem.store.dto.ApiDtos.CategoryMetric;
import static com.playstationsystem.store.dto.ApiDtos.RevenuePoint;
import static com.playstationsystem.store.dto.ApiDtos.SkuMetric;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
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

    public AnalyticsView analytics(int requestedDays) {
        int days = Set.of(1, 7, 30, 60).contains(requestedDays) ? requestedDays : 30;
        ZoneId zone = ZoneId.of("Asia/Bangkok");
        LocalDate today = LocalDate.now(zone);
        Instant from = today.minusDays(days - 1L).atStartOfDay(zone).toInstant();
        List<Order> periodOrders = orders.findAllByOrderByCreatedAtDesc().stream()
                .filter(order -> order.getCreatedAt() != null && !order.getCreatedAt().isBefore(from))
                .toList();
        List<Order> fulfilled = periodOrders.stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.DELIVERED
                        || order.getStatus() == Order.OrderStatus.COMPLETED)
                .toList();

        BigDecimal revenue = fulfilled.stream().map(Order::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int soldUnits = fulfilled.stream().flatMap(order -> order.getItems().stream())
                .mapToInt(Order.OrderItem::getQuantity).sum();
        BigDecimal average = fulfilled.isEmpty() ? BigDecimal.ZERO
                : revenue.divide(BigDecimal.valueOf(fulfilled.size()), 0, RoundingMode.HALF_UP);
        long cancelled = periodOrders.stream().filter(order -> order.getStatus() == Order.OrderStatus.CANCELLED).count();
        double cancellationRate = periodOrders.isEmpty() ? 0
                : Math.round(cancelled * 1000.0 / periodOrders.size()) / 10.0;

        Map<LocalDate, BigDecimal> revenueByDate = new LinkedHashMap<>();
        Map<LocalDate, Long> ordersByDate = new LinkedHashMap<>();
        for (int offset = days - 1; offset >= 0; offset--) {
            LocalDate date = today.minusDays(offset);
            revenueByDate.put(date, BigDecimal.ZERO);
            ordersByDate.put(date, 0L);
        }
        for (Order order : periodOrders) {
            LocalDate date = order.getCreatedAt().atZone(zone).toLocalDate();
            ordersByDate.computeIfPresent(date, (key, count) -> count + 1);
        }
        for (Order order : fulfilled) {
            LocalDate date = order.getCreatedAt().atZone(zone).toLocalDate();
            revenueByDate.computeIfPresent(date, (key, amount) -> amount.add(order.getTotal()));
        }
        List<RevenuePoint> timeline = new ArrayList<>();
        revenueByDate.forEach((date, amount) -> timeline.add(
                new RevenuePoint(date.toString(), amount, ordersByDate.getOrDefault(date, 0L))));

        Map<String, String> categoryByProduct = new LinkedHashMap<>();
        products.findAll().forEach(product -> categoryByProduct.put(product.getId(), product.getCategory()));
        Map<String, MetricAccumulator> categoryTotals = new LinkedHashMap<>();
        Map<String, SkuAccumulator> skuTotals = new LinkedHashMap<>();
        for (Order order : fulfilled) {
            for (Order.OrderItem item : order.getItems()) {
                String category = categoryByProduct.getOrDefault(item.getProductId(), "Khác");
                categoryTotals.computeIfAbsent(category, ignored -> new MetricAccumulator())
                        .add(item.getQuantity(), item.getLineTotal());
                skuTotals.computeIfAbsent(item.getSku(), ignored -> new SkuAccumulator(item.getProductName()))
                        .add(item.getQuantity(), item.getLineTotal());
            }
        }
        List<CategoryMetric> categories = categoryTotals.entrySet().stream()
                .map(entry -> new CategoryMetric(entry.getKey(), entry.getValue().units, entry.getValue().revenue))
                .sorted(Comparator.comparing(CategoryMetric::revenue).reversed()).toList();
        List<SkuMetric> topSkus = skuTotals.entrySet().stream()
                .map(entry -> new SkuMetric(entry.getKey(), entry.getValue().productName,
                        entry.getValue().units, entry.getValue().revenue))
                .sorted(Comparator.comparingInt(SkuMetric::units).reversed()).limit(8).toList();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (Order.OrderStatus status : Order.OrderStatus.values()) {
            long count = periodOrders.stream().filter(order -> order.getStatus() == status).count();
            byStatus.put(status.name(), count);
        }
        return new AnalyticsView(days, revenue, periodOrders.size(), soldUnits, average,
                cancellationRate, timeline, categories, topSkus, byStatus);
    }

    private static class MetricAccumulator {
        int units;
        BigDecimal revenue = BigDecimal.ZERO;
        void add(int quantity, BigDecimal amount) { units += quantity; revenue = revenue.add(amount); }
    }

    private static final class SkuAccumulator extends MetricAccumulator {
        final String productName;
        SkuAccumulator(String productName) { this.productName = productName; }
    }
}
