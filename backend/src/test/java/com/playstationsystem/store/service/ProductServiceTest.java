package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.dto.ApiDtos.ProductSaveRequest;
import com.playstationsystem.store.dto.ApiDtos.VariantSaveRequest;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.InventoryRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.ReviewRepository;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {
    @Mock ProductRepository products;
    @Mock ProductVariantRepository variants;
    @Mock InventoryRepository inventory;
    @Mock InventoryService inventoryService;
    @Mock ReviewRepository reviews;
    private ProductService service;

    @BeforeEach
    void setup() {
        service = new ProductService(products, variants, inventory, inventoryService, reviews);
    }

    @Test
    void validatesEveryVariantIdBeforeSavingProduct() {
        Product product = Product.builder().id("p1").name("Tên cũ").active(true).build();
        ProductVariant owned = ProductVariant.builder().id("v1").productId("p1").sku("SKU-OLD").build();
        when(products.findById("p1")).thenReturn(Optional.of(product));
        when(variants.findByProductId("p1")).thenReturn(List.of(owned));

        ProductSaveRequest request = request(new VariantSaveRequest(
                "foreign-variant", "SKU-NEW", "Bản mới", null, null, null,
                new BigDecimal("1000000"), null, 0, 5, false));

        assertThatThrownBy(() -> service.save("p1", request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("không thuộc sản phẩm");
        verify(products, never()).save(any(Product.class));
        assertThat(product.getName()).isEqualTo("Tên cũ");
    }

    @Test
    void migratesInventoryAndAppliesEditedStockWhenExistingVariantSkuChanges() {
        Product product = Product.builder().id("p1").name("Máy chơi game").category("Console")
                .description("").imageUrl("/products/console.svg").active(true).createdAt(Instant.now()).build();
        ProductVariant owned = ProductVariant.builder().id("v1").productId("p1").sku("SKU-OLD")
                .name("Bản cũ").price(new BigDecimal("1000000")).build();
        Inventory stock = Inventory.builder().id("i1").sku("SKU-OLD")
                .warehouseCode(InventoryService.MAIN_WAREHOUSE).quantityOnHand(8).quantityReserved(0).build();
        when(products.findById("p1")).thenReturn(Optional.of(product));
        when(products.save(product)).thenReturn(product);
        when(variants.findByProductId("p1")).thenReturn(List.of(owned));
        when(variants.findBySku("SKU-NEW")).thenReturn(Optional.empty());
        when(variants.save(any(ProductVariant.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(inventory.findBySku("SKU-OLD")).thenReturn(List.of(stock));
        when(inventory.findBySku("SKU-NEW")).thenReturn(List.of());
        when(inventory.findBySkuAndWarehouseCode("SKU-OLD", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(stock));
        when(inventory.findBySkuAndWarehouseCode("SKU-NEW", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(stock));
        when(reviews.findByProductIdAndApprovedTrueOrderByCreatedAtDesc("p1")).thenReturn(List.of());

        service.save("p1", request(new VariantSaveRequest(
                "v1", "SKU-NEW", "Bản mới", null, null, null,
                new BigDecimal("1200000"), null, 10, 5, false)));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<Inventory>> captor = ArgumentCaptor.forClass(Iterable.class);
        verify(inventory).saveAll(captor.capture());
        Inventory migrated = captor.getValue().iterator().next();
        assertThat(migrated.getSku()).isEqualTo("SKU-NEW");
        assertThat(migrated.getQuantityOnHand()).isEqualTo(10);
        verify(inventory).save(stock);
    }

    @Test
    void rejectsEditedStockBelowReservedQuantityBeforeSavingProduct() {
        Product product = Product.builder().id("p1").name("Máy chơi game").category("Console")
                .description("").imageUrl("/products/console.svg").active(true).createdAt(Instant.now()).build();
        ProductVariant owned = ProductVariant.builder().id("v1").productId("p1").sku("SKU-OLD")
                .name("Bản cũ").price(new BigDecimal("1000000")).build();
        Inventory stock = Inventory.builder().id("i1").sku("SKU-OLD")
                .warehouseCode(InventoryService.MAIN_WAREHOUSE).quantityOnHand(8).quantityReserved(3).build();
        when(products.findById("p1")).thenReturn(Optional.of(product));
        when(variants.findByProductId("p1")).thenReturn(List.of(owned));
        when(variants.findBySku("SKU-OLD")).thenReturn(Optional.of(owned));
        when(inventory.findBySkuAndWarehouseCode("SKU-OLD", InventoryService.MAIN_WAREHOUSE))
                .thenReturn(Optional.of(stock));

        assertThatThrownBy(() -> service.save("p1", request(new VariantSaveRequest(
                "v1", "SKU-OLD", "Bản mới", null, null, null,
                new BigDecimal("1200000"), null, 2, 5, false))))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("đang giữ");
        verify(products, never()).save(any(Product.class));
        verify(variants, never()).save(any(ProductVariant.class));
    }

    @Test
    void rejectsSkuChangeWhileStockIsReserved() {
        Product product = Product.builder().id("p1").name("Máy chơi game").active(true).build();
        ProductVariant owned = ProductVariant.builder().id("v1").productId("p1").sku("SKU-OLD").build();
        Inventory reserved = Inventory.builder().sku("SKU-OLD").warehouseCode(InventoryService.MAIN_WAREHOUSE)
                .quantityOnHand(8).quantityReserved(1).build();
        when(products.findById("p1")).thenReturn(Optional.of(product));
        when(variants.findByProductId("p1")).thenReturn(List.of(owned));
        when(variants.findBySku("SKU-NEW")).thenReturn(Optional.empty());
        when(inventory.findBySku("SKU-OLD")).thenReturn(List.of(reserved));

        assertThatThrownBy(() -> service.save("p1", request(new VariantSaveRequest(
                "v1", "SKU-NEW", "Bản mới", null, null, null,
                new BigDecimal("1200000"), null, 0, 5, false))))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("đang được giữ");
        verify(products, never()).save(any(Product.class));
    }

    private ProductSaveRequest request(VariantSaveRequest variant) {
        return new ProductSaveRequest("Tên mới", "ten-moi", "Console", "Mô tả",
                "/products/console.svg", true, true, List.of(variant));
    }
}
