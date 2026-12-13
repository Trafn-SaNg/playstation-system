package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.InventoryView;
import static com.playstationsystem.store.dto.ApiDtos.InventoryMovementView;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.InventoryTransaction;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.InventoryRepository;
import com.playstationsystem.store.repository.InventoryTransactionRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;

@Service
public class InventoryService {
    public static final String MAIN_WAREHOUSE = "HCM-01";
    private final InventoryRepository inventory;
    private final InventoryTransactionRepository transactions;
    private final ProductVariantRepository variants;

    public InventoryService(InventoryRepository inventory, InventoryTransactionRepository transactions,
                            ProductVariantRepository variants) {
        this.inventory = inventory;
        this.transactions = transactions;
        this.variants = variants;
    }

    public int available(String sku) {
        return inventory.findBySkuAndWarehouseCode(normalizeSku(sku), MAIN_WAREHOUSE)
                .map(Inventory::getQuantityAvailable)
                .orElse(0);
    }

    public synchronized void reserve(String sku, int quantity, String reference) {
        String normalizedSku = normalizeSku(sku);
        validatePositiveQuantity(quantity);
        Inventory item = getInventory(normalizedSku, MAIN_WAREHOUSE);
        if (quantity < 1 || item.getQuantityAvailable() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Sản phẩm " + normalizedSku + " chỉ còn " + item.getQuantityAvailable() + " trong kho");
        }
        item.setQuantityReserved(item.getQuantityReserved() + quantity);
        item.setUpdatedAt(Instant.now());
        Inventory saved = inventory.save(item);
        log(saved, InventoryTransaction.TransactionType.RESERVE, quantity, reference, "Giữ hàng cho đơn");
    }

    public synchronized void release(String sku, int quantity, String reference) {
        String normalizedSku = normalizeSku(sku);
        validatePositiveQuantity(quantity);
        Inventory item = getInventory(normalizedSku, MAIN_WAREHOUSE);
        if (item.getQuantityReserved() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Không thể giải phóng " + quantity + " sản phẩm " + normalizedSku
                            + " vì chỉ có " + item.getQuantityReserved() + " đang được giữ");
        }
        item.setQuantityReserved(item.getQuantityReserved() - quantity);
        item.setUpdatedAt(Instant.now());
        Inventory saved = inventory.save(item);
        log(saved, InventoryTransaction.TransactionType.RELEASE, quantity, reference, "Giải phóng hàng giữ");
    }

    public synchronized void ship(String sku, int quantity, String reference) {
        String normalizedSku = normalizeSku(sku);
        validatePositiveQuantity(quantity);
        Inventory item = requireShippable(normalizedSku, quantity);
        item.setQuantityReserved(item.getQuantityReserved() - quantity);
        item.setQuantityOnHand(item.getQuantityOnHand() - quantity);
        item.setUpdatedAt(Instant.now());
        Inventory saved = inventory.save(item);
        log(saved, InventoryTransaction.TransactionType.SALE, -quantity, reference, "Xuất bán");
    }

    public synchronized void ensureCanShip(String sku, int quantity) {
        String normalizedSku = normalizeSku(sku);
        validatePositiveQuantity(quantity);
        requireShippable(normalizedSku, quantity);
    }

    public synchronized Inventory adjust(String sku, String warehouseCode, int change, String note) {
        String normalizedSku = normalizeSku(sku);
        if (change == 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Số lượng điều chỉnh phải khác 0");
        }
        variants.findBySku(normalizedSku).orElseThrow(() ->
                new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy SKU " + normalizedSku));
        return changeStock(normalizedSku, normalizeWarehouse(warehouseCode), change,
                InventoryTransaction.TransactionType.ADJUSTMENT, "ADMIN", normalizeAdjustmentNote(note));
    }

    public synchronized Inventory receive(String sku, String warehouseCode, int quantity, String reference) {
        validatePositiveQuantity(quantity);
        return changeStock(normalizeSku(sku), normalizeWarehouse(warehouseCode), quantity,
                InventoryTransaction.TransactionType.PURCHASE,
                reference, "Nhập hàng từ nhà cung cấp");
    }

    private Inventory changeStock(String sku, String warehouseCode, int change,
                                  InventoryTransaction.TransactionType type, String reference, String note) {
        Inventory item = inventory.findBySkuAndWarehouseCode(sku, warehouseCode)
                .orElseGet(() -> Inventory.builder().sku(sku).warehouseCode(warehouseCode)
                        .quantityOnHand(0).quantityReserved(0).build());
        int nextOnHand = item.getQuantityOnHand() + change;
        if (nextOnHand < 0 || nextOnHand < item.getQuantityReserved()) {
            throw new BusinessException(HttpStatus.CONFLICT, "Không thể giảm thấp hơn số lượng đang giữ");
        }
        item.setQuantityOnHand(nextOnHand);
        item.setUpdatedAt(Instant.now());
        Inventory saved = inventory.save(item);
        log(saved, type, change, reference, note);
        return saved;
    }

    public List<InventoryView> list() {
        return inventory.findAll().stream()
                .sorted(Comparator.comparing(Inventory::getSku)
                        .thenComparing(Inventory::getWarehouseCode))
                .map(item -> {
            ProductVariant variant = variants.findBySku(item.getSku()).orElse(null);
            int threshold = variant == null ? 5 : variant.getLowStockThreshold();
            return new InventoryView(item.getId(), item.getSku(), variant == null ? item.getSku() : variant.getName(),
                    item.getWarehouseCode(), item.getQuantityOnHand(), item.getQuantityReserved(),
                    item.getQuantityAvailable(), threshold, item.getQuantityAvailable() <= threshold, item.getUpdatedAt());
        }).toList();
    }

    public List<InventoryMovementView> movements(String sku, String warehouseCode, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        String normalizedSku = sku == null || sku.isBlank() ? null : normalizeSku(sku);
        String normalizedWarehouse = warehouseCode == null || warehouseCode.isBlank()
                ? null : normalizeWarehouse(warehouseCode);
        var pageable = PageRequest.of(0, safeLimit);
        var page = normalizedSku != null && normalizedWarehouse != null
                ? transactions.findBySkuAndWarehouseCodeOrderByCreatedAtDesc(
                        normalizedSku, normalizedWarehouse, pageable)
                : normalizedSku != null
                        ? transactions.findBySkuOrderByCreatedAtDesc(normalizedSku, pageable)
                        : normalizedWarehouse != null
                                ? transactions.findByWarehouseCodeOrderByCreatedAtDesc(normalizedWarehouse, pageable)
                                : transactions.findAllByOrderByCreatedAtDesc(pageable);
        return page.getContent().stream().map(item -> new InventoryMovementView(
                item.getId(), item.getSku(), item.getWarehouseCode(), item.getType(), item.getQuantity(),
                item.getQuantityOnHandAfter(), item.getQuantityReservedAfter(), item.getQuantityAvailableAfter(),
                item.getReference(), item.getNote(), item.getCreatedAt())).toList();
    }

    private Inventory getInventory(String sku, String warehouseCode) {
        return inventory.findBySkuAndWarehouseCode(sku, warehouseCode)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tồn kho cho " + sku));
    }

    private Inventory requireShippable(String normalizedSku, int quantity) {
        Inventory item = getInventory(normalizedSku, MAIN_WAREHOUSE);
        if (item.getQuantityReserved() < quantity || item.getQuantityOnHand() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT, "Tồn kho không hợp lệ cho SKU " + normalizedSku);
        }
        return item;
    }

    private void log(Inventory item, InventoryTransaction.TransactionType type,
                     int quantity, String reference, String note) {
        transactions.save(InventoryTransaction.builder().sku(item.getSku())
                .warehouseCode(item.getWarehouseCode()).type(type).quantity(quantity)
                .quantityOnHandAfter(item.getQuantityOnHand())
                .quantityReservedAfter(item.getQuantityReserved())
                .quantityAvailableAfter(item.getQuantityAvailable())
                .reference(reference).note(note).createdAt(Instant.now()).build());
    }

    private void validatePositiveQuantity(int quantity) {
        if (quantity < 1) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Số lượng phải lớn hơn 0");
        }
    }

    private String normalizeSku(String sku) {
        if (sku == null || sku.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "SKU không được để trống");
        }
        return sku.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeWarehouse(String warehouseCode) {
        if (warehouseCode == null || warehouseCode.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Mã kho không được để trống");
        }
        return warehouseCode.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeAdjustmentNote(String note) {
        if (note == null || note.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Cần nhập lý do điều chỉnh tồn kho");
        }
        return note.trim();
    }
}
