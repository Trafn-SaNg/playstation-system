package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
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
import com.playstationsystem.store.dto.ApiDtos.PurchaseItemRequest;
import com.playstationsystem.store.dto.ApiDtos.PurchaseOrderCreateRequest;
import com.playstationsystem.store.dto.ApiDtos.PurchaseReceiptRequest;
import com.playstationsystem.store.dto.ApiDtos.ReceiptLine;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.model.PurchaseOrder;
import com.playstationsystem.store.model.Supplier;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.PurchaseOrderRepository;
import com.playstationsystem.store.repository.SupplierRepository;

@ExtendWith(MockitoExtension.class)
class ProcurementServiceTest {
    @Mock SupplierRepository suppliers;
    @Mock PurchaseOrderRepository purchaseOrders;
    @Mock ProductVariantRepository variants;
    @Mock InventoryService inventory;
    private ProcurementService service;

    @BeforeEach
    void setup() {
        service = new ProcurementService(suppliers, purchaseOrders, variants, inventory);
    }

    @Test
    void duplicateReceiptLinesAreAggregatedBeforeUpdatingInventory() {
        PurchaseOrder order = orderWithLine(5, 0);
        when(purchaseOrders.findById("po-1")).thenReturn(Optional.of(order));
        when(purchaseOrders.save(order)).thenReturn(order);

        PurchaseOrder result = service.receive("po-1", new PurchaseReceiptRequest(List.of(
                new ReceiptLine("ps5-pro", 2), new ReceiptLine("PS5-PRO", 3))));

        verify(inventory).receive("PS5-PRO", InventoryService.MAIN_WAREHOUSE, 5, "PO-001");
        assertThat(result.getItems().getFirst().getReceivedQuantity()).isEqualTo(5);
        assertThat(result.getStatus()).isEqualTo(PurchaseOrder.PurchaseStatus.RECEIVED);
    }

    @Test
    void validatesWholeReceiptBeforeAnyInventoryMutation() {
        PurchaseOrder order = orderWithLine(5, 1);
        when(purchaseOrders.findById("po-1")).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> service.receive("po-1", new PurchaseReceiptRequest(List.of(
                new ReceiptLine("PS5-PRO", 3), new ReceiptLine("PS5-PRO", 2)))))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("vượt quá");

        verify(inventory, never()).receive(any(), any(), anyInt(), any());
        verify(purchaseOrders, never()).save(any(PurchaseOrder.class));
        assertThat(order.getItems().getFirst().getReceivedQuantity()).isEqualTo(1);
    }

    @Test
    void duplicatePurchaseLinesWithSameCostAreAggregated() {
        Supplier supplier = Supplier.builder().id("supplier-1").name("Sony").build();
        ProductVariant variant = ProductVariant.builder().sku("PS5-PRO").build();
        when(suppliers.findById("supplier-1")).thenReturn(Optional.of(supplier));
        when(variants.findBySku("PS5-PRO")).thenReturn(Optional.of(variant));
        when(purchaseOrders.save(any(PurchaseOrder.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        PurchaseOrder result = service.createPurchaseOrder(new PurchaseOrderCreateRequest(
                "supplier-1",
                List.of(
                        new PurchaseItemRequest("ps5-pro", 2, new BigDecimal("10000000")),
                        new PurchaseItemRequest("PS5-PRO", 3, new BigDecimal("10000000"))),
                null, "Nhập bổ sung"));

        assertThat(result.getItems()).singleElement().satisfies(line -> {
            assertThat(line.getSku()).isEqualTo("PS5-PRO");
            assertThat(line.getQuantity()).isEqualTo(5);
            assertThat(line.getLineTotal()).isEqualByComparingTo("50000000");
        });
        assertThat(result.getTotalCost()).isEqualByComparingTo("50000000");
    }

    private PurchaseOrder orderWithLine(int quantity, int received) {
        return PurchaseOrder.builder().id("po-1").code("PO-001")
                .status(received == 0 ? PurchaseOrder.PurchaseStatus.ORDERED
                        : PurchaseOrder.PurchaseStatus.PARTIALLY_RECEIVED)
                .items(List.of(PurchaseOrder.PurchaseItem.builder().sku("PS5-PRO")
                        .quantity(quantity).receivedQuantity(received).build()))
                .build();
    }
}
