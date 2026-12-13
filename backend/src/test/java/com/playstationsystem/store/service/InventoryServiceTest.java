package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.InventoryTransaction;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.InventoryRepository;
import com.playstationsystem.store.repository.InventoryTransactionRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {
    @Mock InventoryRepository inventory;
    @Mock InventoryTransactionRepository transactions;
    @Mock ProductVariantRepository variants;
    private InventoryService service;

    @BeforeEach
    void setup() {
        service = new InventoryService(inventory, transactions, variants);
    }

    @Test
    void availableReflectsOnlyTheSellableMainWarehouse() {
        Inventory main = stock("PS5-PRO", 20, 7);
        when(inventory.findBySkuAndWarehouseCode("PS5-PRO", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(main));

        assertThat(service.available(" ps5-pro ")).isEqualTo(13);
    }

    @Test
    void reserveUpdatesReservedBalanceAndWritesTraceableMovement() {
        Inventory item = stock("PS5-PRO", 20, 7);
        when(inventory.findBySkuAndWarehouseCode("PS5-PRO", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(item));
        when(inventory.save(any(Inventory.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.reserve("ps5-pro", 3, "PS-ORDER-01");

        assertThat(item.getQuantityOnHand()).isEqualTo(20);
        assertThat(item.getQuantityReserved()).isEqualTo(10);
        assertThat(item.getQuantityAvailable()).isEqualTo(10);
        ArgumentCaptor<InventoryTransaction> movement = ArgumentCaptor.forClass(InventoryTransaction.class);
        verify(transactions).save(movement.capture());
        assertThat(movement.getValue().getType()).isEqualTo(InventoryTransaction.TransactionType.RESERVE);
        assertThat(movement.getValue().getQuantity()).isEqualTo(3);
        assertThat(movement.getValue().getReference()).isEqualTo("PS-ORDER-01");
        assertThat(movement.getValue().getQuantityOnHandAfter()).isEqualTo(20);
        assertThat(movement.getValue().getQuantityReservedAfter()).isEqualTo(10);
        assertThat(movement.getValue().getQuantityAvailableAfter()).isEqualTo(10);
    }

    @Test
    void releaseRejectsQuantityAboveActualReservationInsteadOfSilentlyClamping() {
        Inventory item = stock("PS5-PRO", 20, 1);
        when(inventory.findBySkuAndWarehouseCode("PS5-PRO", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(item));

        assertThatThrownBy(() -> service.release("PS5-PRO", 2, "PS-ORDER-01"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("chỉ có 1 đang được giữ");

        verify(inventory, never()).save(any(Inventory.class));
        verify(transactions, never()).save(any(InventoryTransaction.class));
        assertThat(item.getQuantityReserved()).isEqualTo(1);
    }

    @Test
    void shipConsumesOnHandAndReservationExactlyOnce() {
        Inventory item = stock("PS5-PRO", 20, 3);
        when(inventory.findBySkuAndWarehouseCode("PS5-PRO", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(item));
        when(inventory.save(any(Inventory.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.ship("PS5-PRO", 3, "PS-ORDER-01");

        assertThat(item.getQuantityOnHand()).isEqualTo(17);
        assertThat(item.getQuantityReserved()).isZero();
        ArgumentCaptor<InventoryTransaction> movement = ArgumentCaptor.forClass(InventoryTransaction.class);
        verify(transactions).save(movement.capture());
        assertThat(movement.getValue().getType()).isEqualTo(InventoryTransaction.TransactionType.SALE);
        assertThat(movement.getValue().getQuantity()).isEqualTo(-3);
        assertThat(movement.getValue().getQuantityAvailableAfter()).isEqualTo(17);
    }

    @Test
    void adjustmentRequiresReasonAndCannotReduceBelowReserved() {
        ProductVariant variant = ProductVariant.builder().sku("PS5-PRO").build();
        Inventory item = stock("PS5-PRO", 10, 3);
        when(variants.findBySku("PS5-PRO")).thenReturn(Optional.of(variant));
        when(inventory.findBySkuAndWarehouseCode("PS5-PRO", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(item));

        assertThatThrownBy(() -> service.adjust("PS5-PRO", InventoryService.MAIN_WAREHOUSE, -8, "Kiểm kê"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("đang giữ");
        assertThatThrownBy(() -> service.adjust("PS5-PRO", InventoryService.MAIN_WAREHOUSE, 1, " "))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("lý do");
        assertThatThrownBy(() -> service.adjust("PS5-PRO", InventoryService.MAIN_WAREHOUSE, 0, "Kiểm kê"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("khác 0");
    }

    @Test
    void movementHistoryIsNewestFirstFilterableAndIncludesBalances() {
        InventoryTransaction transaction = InventoryTransaction.builder()
                .id("m1").sku("PS5-PRO").warehouseCode(InventoryService.MAIN_WAREHOUSE)
                .type(InventoryTransaction.TransactionType.RESERVE).quantity(2)
                .quantityOnHandAfter(20).quantityReservedAfter(7).quantityAvailableAfter(13)
                .reference("PS-ORDER-01").note("Giữ hàng cho đơn").createdAt(Instant.now()).build();
        when(transactions.findBySkuOrderByCreatedAtDesc(eq("PS5-PRO"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(transaction)));

        var result = service.movements("ps5-pro", null, 50);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().reference()).isEqualTo("PS-ORDER-01");
        assertThat(result.getFirst().quantityAvailableAfter()).isEqualTo(13);
        verify(transactions).findBySkuOrderByCreatedAtDesc(eq("PS5-PRO"), any(Pageable.class));
    }

    private Inventory stock(String sku, int onHand, int reserved) {
        return Inventory.builder().id("inventory-1").sku(sku).warehouseCode(InventoryService.MAIN_WAREHOUSE)
                .quantityOnHand(onHand).quantityReserved(reserved).updatedAt(Instant.now()).build();
    }
}
