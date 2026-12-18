package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.dto.ApiDtos.CartLine;
import com.playstationsystem.store.dto.ApiDtos.CreateOrderRequest;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orders;
    @Mock ProductVariantRepository variants;
    @Mock ProductService productService;
    @Mock InventoryService inventoryService;
    @Mock CouponService couponService;
    @Mock SerialService serialService;
    @Mock LoyaltyService loyaltyService;
    private OrderService service;

    @BeforeEach
    void setup() {
        service = new OrderService(orders, variants, productService, inventoryService, couponService, serialService,
                loyaltyService);
    }

    @Test
    void createUsesServerPriceAndReservesStock() {
        Product product = Product.builder().id("p1").name("PS5 Slim").imageUrl("image").active(true).build();
        ProductVariant variant = ProductVariant.builder().id("v1").productId("p1").sku("PS5-SLIM")
                .name("Standard").price(new BigDecimal("13990000")).build();
        when(variants.findById("v1")).thenReturn(Optional.of(variant));
        when(productService.getEntity("p1")).thenReturn(product);
        when(orders.save(org.mockito.ArgumentMatchers.any(Order.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Order result = service.create(new CreateOrderRequest("Nguyen Van A", "a@example.com", "0901234567",
                "Quan 3, TP HCM", List.of(new CartLine("v1", 1)), Order.PaymentMethod.COD, null, null),
                "a@example.com", "Nguyen Van A");

        assertThat(result.getSubtotal()).isEqualByComparingTo("13990000");
        assertThat(result.getShippingFee()).isZero();
        assertThat(result.getStatus()).isEqualTo(Order.OrderStatus.PENDING);
        verify(inventoryService).reserve("PS5-SLIM", 1, result.getCode());
    }

    @Test
    void rejectsUnauthenticatedCheckoutBeforeReservingStock() {
        CreateOrderRequest request = new CreateOrderRequest("Nguyen Van A", "a@example.com", "0901234567",
                "Quan 3, TP HCM", List.of(new CartLine("v1", 1)), Order.PaymentMethod.COD, null, null);

        assertThatThrownBy(() -> service.create(request, null, null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("đăng nhập");

        verify(variants, never()).findById(anyString());
        verify(inventoryService, never()).reserve(anyString(), anyInt(), anyString());
        verify(orders, never()).save(any(Order.class));
    }

    @Test
    void authenticatedCheckoutUsesJwtIdentityInsteadOfSubmittedEmail() {
        Product product = Product.builder().id("p1").name("PS5 Slim").imageUrl("image").active(true).build();
        ProductVariant variant = ProductVariant.builder().id("v1").productId("p1").sku("PS5-SLIM")
                .name("Standard").price(new BigDecimal("13990000")).build();
        when(variants.findById("v1")).thenReturn(Optional.of(variant));
        when(productService.getEntity("p1")).thenReturn(product);
        when(orders.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Order result = service.create(new CreateOrderRequest("Tên giả", "victim@example.com", "0901234567",
                "Quan 3, TP HCM", List.of(new CartLine("v1", 1)), Order.PaymentMethod.COD, null, null),
                "owner@example.com", "Chủ tài khoản");

        assertThat(result.getEmail()).isEqualTo("owner@example.com");
        assertThat(result.getCustomerName()).isEqualTo("Chủ tài khoản");
    }

    @Test
    void rejectsInvalidStatusTransition() {
        Order order = Order.builder().id("o1").code("PS01").status(Order.OrderStatus.PENDING).build();
        when(orders.findById("o1")).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.updateStatus("o1", Order.OrderStatus.SHIPPING))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Không thể chuyển đơn");
    }

    @Test
    void publicOrderLookupRequiresMatchingEmail() {
        Order order = Order.builder().id("o1").code("PS01").email("buyer@example.com").build();
        when(orders.findByCodeAndEmailIgnoreCase("PS01", "buyer@example.com")).thenReturn(Optional.of(order));

        assertThat(service.findByCode("ps01", "buyer@example.com")).isSameAs(order);
        assertThatThrownBy(() -> service.findByCode("PS01", "other@example.com"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Không tìm thấy");
    }

    @Test
    void customerCanCancelOnlyOwnPendingOrder() {
        Order order = Order.builder().id("o1").code("PS01").email("buyer@example.com")
                .status(Order.OrderStatus.PENDING)
                .items(List.of(Order.OrderItem.builder().sku("PS5-SLIM").quantity(1).build()))
                .build();
        when(orders.findById("o1")).thenReturn(Optional.of(order));
        when(orders.save(order)).thenReturn(order);

        Order result = service.cancelByCustomer("o1", "buyer@example.com");

        assertThat(result.getStatus()).isEqualTo(Order.OrderStatus.CANCELLED);
        verify(inventoryService).release("PS5-SLIM", 1, "PS01");
    }

    @Test
    void customerCannotCancelConfirmedOrder() {
        Order order = Order.builder().id("o1").code("PS01").email("buyer@example.com")
                .status(Order.OrderStatus.CONFIRMED).build();
        when(orders.findById("o1")).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.cancelByCustomer("o1", "buyer@example.com"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("đã được xác nhận");
    }

    @Test
    void deliveredOrderAwardsLoyaltyOnceThroughStatusTransition() {
        Order order = Order.builder().id("o1").code("PS01").email("buyer@example.com")
                .status(Order.OrderStatus.SHIPPING).items(List.of()).build();
        when(orders.findById("o1")).thenReturn(Optional.of(order));
        when(orders.save(order)).thenReturn(order);

        Order result = service.updateStatus("o1", Order.OrderStatus.DELIVERED);

        assertThat(result.getStatus()).isEqualTo(Order.OrderStatus.DELIVERED);
        verify(loyaltyService).awardForDeliveredOrder(order);
    }

    @Test
    void shippingPreflightPreventsPartialStockOrSerialMutation() {
        ProductVariant first = ProductVariant.builder().sku("GAME-A").serialTracked(false).build();
        ProductVariant second = ProductVariant.builder().sku("CONSOLE-B").serialTracked(true).build();
        Order order = Order.builder().id("o1").code("PS01").status(Order.OrderStatus.CONFIRMED)
                .items(List.of(
                        Order.OrderItem.builder().sku("GAME-A").quantity(1).build(),
                        Order.OrderItem.builder().sku("CONSOLE-B").quantity(2).build()))
                .build();
        when(orders.findById("o1")).thenReturn(Optional.of(order));
        when(variants.findBySku("GAME-A")).thenReturn(Optional.of(first));
        when(variants.findBySku("CONSOLE-B")).thenReturn(Optional.of(second));
        doThrow(new BusinessException(org.springframework.http.HttpStatus.CONFLICT,
                "Không đủ serial sẵn sàng cho SKU CONSOLE-B"))
                .when(serialService).ensureAvailable("CONSOLE-B", 2);

        assertThatThrownBy(() -> service.updateStatus("o1", Order.OrderStatus.SHIPPING))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Không đủ serial");

        verify(inventoryService, never()).ship(anyString(), anyInt(), anyString());
        verify(serialService, never()).assign(anyString(), anyInt(), anyString());
        verify(orders, never()).save(any(Order.class));
        assertThat(order.getStatus()).isEqualTo(Order.OrderStatus.CONFIRMED);
    }
}
