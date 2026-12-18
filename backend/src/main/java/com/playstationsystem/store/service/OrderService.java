package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.CreateOrderRequest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;

@Service
public class OrderService {
    private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("2000000");
    private static final BigDecimal SHIPPING_FEE = new BigDecimal("50000");
    private static final DateTimeFormatter CODE_TIME = DateTimeFormatter.ofPattern("yyMMddHHmmss").withZone(ZoneOffset.UTC);
    private final OrderRepository orders;
    private final ProductVariantRepository variants;
    private final ProductService productService;
    private final InventoryService inventoryService;
    private final CouponService couponService;
    private final SerialService serialService;
    private final LoyaltyService loyaltyService;

    public OrderService(OrderRepository orders, ProductVariantRepository variants,
                        ProductService productService, InventoryService inventoryService,
                        CouponService couponService, SerialService serialService,
                        LoyaltyService loyaltyService) {
        this.orders = orders;
        this.variants = variants;
        this.productService = productService;
        this.inventoryService = inventoryService;
        this.couponService = couponService;
        this.serialService = serialService;
        this.loyaltyService = loyaltyService;
    }

    public Order create(CreateOrderRequest request, String authenticatedEmail, String authenticatedName) {
        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để thanh toán");
        }
        Instant now = Instant.now();
        String code = "PS" + CODE_TIME.format(now)
                + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);
        List<Order.OrderItem> orderItems = new ArrayList<>();
        List<ReservedItem> reserved = new ArrayList<>();
        String consumedCoupon = null;

        try {
            for (var line : request.items()) {
                ProductVariant variant = variants.findById(line.variantId())
                        .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Biến thể sản phẩm không tồn tại"));
                if (variant.isArchived()) {
                    throw new BusinessException(HttpStatus.CONFLICT, "Biến thể sản phẩm đã ngừng kinh doanh");
                }
                Product product = productService.getEntity(variant.getProductId());
                if (!product.isActive()) {
                    throw new BusinessException(HttpStatus.CONFLICT, "Sản phẩm đã ngừng kinh doanh");
                }
                inventoryService.reserve(variant.getSku(), line.quantity(), code);
                reserved.add(new ReservedItem(variant.getSku(), line.quantity()));
                BigDecimal lineTotal = variant.getPrice().multiply(BigDecimal.valueOf(line.quantity()));
                orderItems.add(Order.OrderItem.builder().productId(product.getId()).variantId(variant.getId())
                        .sku(variant.getSku()).productName(product.getName()).variantName(variant.getName())
                        .imageUrl(product.getImageUrl()).quantity(line.quantity()).unitPrice(variant.getPrice())
                        .lineTotal(lineTotal).build());
            }
            BigDecimal subtotal = orderItems.stream().map(Order.OrderItem::getLineTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal shipping = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0 ? BigDecimal.ZERO : SHIPPING_FEE;
            BigDecimal discount = BigDecimal.ZERO;
            String couponCode = null;
            if (request.couponCode() != null && !request.couponCode().isBlank()) {
                var quote = couponService.consume(request.couponCode(), subtotal);
                discount = quote.discount();
                couponCode = quote.code();
                consumedCoupon = couponCode;
            }
            String orderEmail = authenticatedEmail.trim().toLowerCase(Locale.ROOT);
            String orderCustomerName = authenticatedName == null || authenticatedName.isBlank()
                    ? request.customerName().trim() : authenticatedName.trim();
            Order saved = orders.save(Order.builder().code(code).customerName(orderCustomerName).email(orderEmail)
                    .phone(request.phone()).shippingAddress(request.shippingAddress()).items(orderItems)
                    .subtotal(subtotal).shippingFee(shipping).discount(discount)
                    .total(subtotal.add(shipping).subtract(discount).max(BigDecimal.ZERO))
                    .couponCode(couponCode).customerNote(request.customerNote())
                    .paymentMethod(request.paymentMethod()).status(Order.OrderStatus.PENDING)
                    .createdAt(now).updatedAt(now).build());
            return saved;
        } catch (RuntimeException exception) {
            for (ReservedItem item : reserved) {
                try {
                    inventoryService.release(item.sku(), item.quantity(), code);
                } catch (RuntimeException rollbackError) {
                    exception.addSuppressed(rollbackError);
                }
            }
            try {
                couponService.release(consumedCoupon);
            } catch (RuntimeException rollbackError) {
                exception.addSuppressed(rollbackError);
            }
            throw exception;
        }
    }

    public Order findByCode(String code, String email) {
        return orders.findByCodeAndEmailIgnoreCase(code.trim().toUpperCase(), email.trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
    }

    public List<Order> findAll() {
        return orders.findAllByOrderByCreatedAtDesc();
    }

    public synchronized Order updateStatus(String id, Order.OrderStatus next) {
        Order order = orders.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        validateTransition(order.getStatus(), next);
        if (next == Order.OrderStatus.CANCELLED) {
            order.getItems().forEach(item -> inventoryService.release(item.getSku(), item.getQuantity(), order.getCode()));
        }
        if (next == Order.OrderStatus.SHIPPING) {
            preflightShipping(order);
            order.getItems().forEach(item -> {
                ProductVariant variant = variants.findBySku(item.getSku()).orElse(null);
                if (variant != null && variant.isSerialTracked()) {
                    item.setSerialNumbers(serialService.assign(item.getSku(), item.getQuantity(), order.getCode()));
                }
                inventoryService.ship(item.getSku(), item.getQuantity(), order.getCode());
            });
        }
        order.setStatus(next);
        order.setUpdatedAt(Instant.now());
        if (next == Order.OrderStatus.DELIVERED) {
            loyaltyService.awardForDeliveredOrder(order);
        }
        return orders.save(order);
    }

    private void preflightShipping(Order order) {
        Map<String, Integer> quantitiesBySku = new LinkedHashMap<>();
        order.getItems().forEach(item -> quantitiesBySku.merge(
                item.getSku(), item.getQuantity(), Integer::sum));
        quantitiesBySku.forEach((sku, quantity) -> {
            inventoryService.ensureCanShip(sku, quantity);
            ProductVariant variant = variants.findBySku(sku).orElse(null);
            if (variant != null && variant.isSerialTracked()) {
                serialService.ensureAvailable(sku, quantity);
            }
        });
    }

    public synchronized Order cancelByCustomer(String id, String email) {
        Order order = orders.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        if (!order.getEmail().equalsIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền hủy đơn hàng này");
        }
        if (order.getStatus() != Order.OrderStatus.PENDING) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Đơn hàng đã được xác nhận nên không thể hủy");
        }
        order.getItems().forEach(item ->
                inventoryService.release(item.getSku(), item.getQuantity(), order.getCode()));
        order.setStatus(Order.OrderStatus.CANCELLED);
        order.setUpdatedAt(Instant.now());
        return orders.save(order);
    }

    private void validateTransition(Order.OrderStatus current, Order.OrderStatus next) {
        Map<Order.OrderStatus, EnumSet<Order.OrderStatus>> transitions = Map.of(
                Order.OrderStatus.PENDING, EnumSet.of(Order.OrderStatus.CONFIRMED, Order.OrderStatus.CANCELLED),
                Order.OrderStatus.CONFIRMED, EnumSet.of(Order.OrderStatus.PACKING, Order.OrderStatus.SHIPPING, Order.OrderStatus.CANCELLED),
                Order.OrderStatus.PACKING, EnumSet.of(Order.OrderStatus.SHIPPING, Order.OrderStatus.CANCELLED),
                Order.OrderStatus.SHIPPING, EnumSet.of(Order.OrderStatus.DELIVERED),
                Order.OrderStatus.DELIVERED, EnumSet.of(Order.OrderStatus.COMPLETED),
                Order.OrderStatus.COMPLETED, EnumSet.noneOf(Order.OrderStatus.class),
                Order.OrderStatus.CANCELLED, EnumSet.noneOf(Order.OrderStatus.class));
        if (!transitions.getOrDefault(current, EnumSet.noneOf(Order.OrderStatus.class)).contains(next)) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Không thể chuyển đơn từ " + current + " sang " + next);
        }
    }

    private record ReservedItem(String sku, int quantity) {}
}
