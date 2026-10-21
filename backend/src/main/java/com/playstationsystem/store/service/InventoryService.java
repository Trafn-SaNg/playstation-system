package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.InventoryView;

import java.time.Instant;
import java.util.List;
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
        return inventory.findBySku(sku).stream().mapToInt(Inventory::getQuantityAvailable).sum();
    }

    public synchronized void reserve(String sku, int quantity, String reference) {
        Inventory item = getInventory(sku, MAIN_WAREHOUSE);
        if (quantity < 1 || item.getQuantityAvailable() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Sản phẩm " + sku + " chỉ còn " + item.getQuantityAvailable() + " trong kho");
        }
        item.setQuantityReserved(item.getQuantityReserved() + quantity);
        item.setUpdatedAt(Instant.now());
        inventory.save(item);
        log(sku, MAIN_WAREHOUSE, InventoryTransaction.TransactionType.RESERVE, quantity, reference, "Giữ hàng cho đơn");
    }

    public synchronized void release(String sku, int quantity, String reference) {
        Inventory item = getInventory(sku, MAIN_WAREHOUSE);
        item.setQuantityReserved(Math.max(0, item.getQuantityReserved() - quantity));
        item.setUpdatedAt(Instant.now());
        inventory.save(item);
        log(sku, MAIN_WAREHOUSE, InventoryTransaction.TransactionType.RELEASE, quantity, reference, "Giải phóng hàng giữ");
    }

    public synchronized void ship(String sku, int quantity, String reference) {
        Inventory item = getInventory(sku, MAIN_WAREHOUSE);
        if (item.getQuantityReserved() < quantity || item.getQuantityOnHand() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT, "Tồn kho không hợp lệ cho SKU " + sku);
        }
        item.setQuantityReserved(item.getQuantityReserved() - quantity);
        item.setQuantityOnHand(item.getQuantityOnHand() - quantity);
        item.setUpdatedAt(Instant.now());
        inventory.save(item);
        log(sku, MAIN_WAREHOUSE, InventoryTransaction.TransactionType.SALE, -quantity, reference, "Xuất bán");
    }

    public synchronized Inventory adjust(String sku, String warehouseCode, int change, String note) {
        return changeStock(sku, warehouseCode, change, InventoryTransaction.TransactionType.ADJUSTMENT, "ADMIN", note);
    }

    public synchronized Inventory receive(String sku, String warehouseCode, int quantity, String reference) {
        if (quantity < 1) throw new BusinessException(HttpStatus.BAD_REQUEST, "Số lượng nhận phải lớn hơn 0");
        return changeStock(sku, warehouseCode, quantity, InventoryTransaction.TransactionType.PURCHASE,
                reference, "Nhập hàng từ nhà cung cấp");
    }

    private Inventory changeStock(String sku, String warehouseCode, int change,
                                  InventoryTransaction.TransactionType type, String reference, String note) {
        Inventory item = inventory.findBySkuAndWarehouseCode(sku, warehouseCode)
                .orElseGet(() -> Inventory.builder().sku(sku).warehouseCode(warehouseCode)
                        .quantityOnHand(0).quantityReserved(0).build());
        if (item.getQuantityOnHand() + change < item.getQuantityReserved()) {
            throw new BusinessException(HttpStatus.CONFLICT, "Không thể giảm thấp hơn số lượng đang giữ");
        }
        item.setQuantityOnHand(item.getQuantityOnHand() + change);
        item.setUpdatedAt(Instant.now());
        Inventory saved = inventory.save(item);
        log(sku, warehouseCode, type, change, reference, note);
        return saved;
    }

    public List<InventoryView> list() {
        return inventory.findAll().stream().map(item -> {
            ProductVariant variant = variants.findBySku(item.getSku()).orElse(null);
            int threshold = variant == null ? 5 : variant.getLowStockThreshold();
            return new InventoryView(item.getId(), item.getSku(), variant == null ? item.getSku() : variant.getName(),
                    item.getWarehouseCode(), item.getQuantityOnHand(), item.getQuantityReserved(),
                    item.getQuantityAvailable(), threshold, item.getQuantityAvailable() <= threshold, item.getUpdatedAt());
        }).toList();
    }

    private Inventory getInventory(String sku, String warehouseCode) {
        return inventory.findBySkuAndWarehouseCode(sku, warehouseCode)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tồn kho cho " + sku));
    }

    private void log(String sku, String warehouse, InventoryTransaction.TransactionType type,
                     int quantity, String reference, String note) {
        transactions.save(InventoryTransaction.builder().sku(sku).warehouseCode(warehouse).type(type)
                .quantity(quantity).reference(reference).note(note).createdAt(Instant.now()).build());
    }
}
