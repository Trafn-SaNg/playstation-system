package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.PurchaseOrderCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.PurchaseReceiptRequest;
import static com.playstationsystem.store.dto.ApiDtos.SupplierSaveRequest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.PurchaseOrder;
import com.playstationsystem.store.model.Supplier;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.PurchaseOrderRepository;
import com.playstationsystem.store.repository.SupplierRepository;

@Service
public class ProcurementService {
    private static final DateTimeFormatter CODE_TIME = DateTimeFormatter.ofPattern("yyMMddHHmm").withZone(ZoneOffset.UTC);
    private final SupplierRepository suppliers;
    private final PurchaseOrderRepository purchaseOrders;
    private final ProductVariantRepository variants;
    private final InventoryService inventory;

    public ProcurementService(SupplierRepository suppliers, PurchaseOrderRepository purchaseOrders,
                              ProductVariantRepository variants, InventoryService inventory) {
        this.suppliers = suppliers;
        this.purchaseOrders = purchaseOrders;
        this.variants = variants;
        this.inventory = inventory;
    }

    public List<Supplier> suppliers() { return suppliers.findAllByOrderByNameAsc(); }

    public Supplier saveSupplier(String id, SupplierSaveRequest request) {
        Supplier supplier = id == null ? new Supplier() : suppliers.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp"));
        supplier.setCode(request.code().trim().toUpperCase()); supplier.setName(request.name());
        supplier.setContactName(request.contactName()); supplier.setEmail(request.email()); supplier.setPhone(request.phone());
        supplier.setAddress(request.address()); supplier.setActive(request.active()); supplier.setUpdatedAt(Instant.now());
        if (supplier.getCreatedAt() == null) supplier.setCreatedAt(Instant.now());
        return suppliers.save(supplier);
    }

    public List<PurchaseOrder> purchaseOrders() { return purchaseOrders.findAllByOrderByCreatedAtDesc(); }

    public PurchaseOrder createPurchaseOrder(PurchaseOrderCreateRequest request) {
        Supplier supplier = suppliers.findById(request.supplierId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp"));
        Map<String, PurchaseOrder.PurchaseItem> linesBySku = new LinkedHashMap<>();
        request.items().forEach(line -> {
            String sku = line.sku().trim().toUpperCase(Locale.ROOT);
            variants.findBySku(sku).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy SKU " + sku));
            PurchaseOrder.PurchaseItem existing = linesBySku.get(sku);
            if (existing == null) {
                linesBySku.put(sku, PurchaseOrder.PurchaseItem.builder().sku(sku)
                        .quantity(line.quantity()).receivedQuantity(0).unitCost(line.unitCost())
                        .lineTotal(line.unitCost().multiply(BigDecimal.valueOf(line.quantity()))).build());
                return;
            }
            if (existing.getUnitCost().compareTo(line.unitCost()) != 0) {
                throw new BusinessException(HttpStatus.BAD_REQUEST,
                        "SKU " + sku + " bị lặp với đơn giá khác nhau");
            }
            int combinedQuantity = existing.getQuantity() + line.quantity();
            existing.setQuantity(combinedQuantity);
            existing.setLineTotal(existing.getUnitCost().multiply(BigDecimal.valueOf(combinedQuantity)));
        });
        List<PurchaseOrder.PurchaseItem> lines = List.copyOf(linesBySku.values());
        BigDecimal total = lines.stream().map(PurchaseOrder.PurchaseItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Instant now = Instant.now();
        String code = "PO" + CODE_TIME.format(now) + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        return purchaseOrders.save(PurchaseOrder.builder().code(code).supplierId(supplier.getId())
                .supplierName(supplier.getName()).items(lines).totalCost(total).status(PurchaseOrder.PurchaseStatus.ORDERED)
                .expectedAt(request.expectedAt()).note(request.note()).createdAt(now).updatedAt(now).build());
    }

    public synchronized PurchaseOrder receive(String id, PurchaseReceiptRequest request) {
        PurchaseOrder order = purchaseOrders.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu nhập"));
        if (order.getStatus() == PurchaseOrder.PurchaseStatus.RECEIVED || order.getStatus() == PurchaseOrder.PurchaseStatus.CANCELLED) {
            throw new BusinessException(HttpStatus.CONFLICT, "Phiếu nhập không thể tiếp nhận thêm");
        }
        Map<String, Integer> receiptQuantities = new LinkedHashMap<>();
        request.items().forEach(receipt -> receiptQuantities.merge(
                receipt.sku().trim().toUpperCase(Locale.ROOT), receipt.quantity(), Integer::sum));
        Map<String, PurchaseOrder.PurchaseItem> linesBySku = new LinkedHashMap<>();
        order.getItems().forEach(line -> linesBySku.put(
                line.getSku().trim().toUpperCase(Locale.ROOT), line));

        receiptQuantities.forEach((sku, quantity) -> {
            PurchaseOrder.PurchaseItem line = linesBySku.get(sku);
            if (line == null) {
                throw new BusinessException(HttpStatus.NOT_FOUND, "SKU " + sku + " không có trong phiếu nhập");
            }
            if (line.getReceivedQuantity() + quantity > line.getQuantity()) {
                throw new BusinessException(HttpStatus.CONFLICT, "Số lượng nhận vượt quá số đã đặt cho " + line.getSku());
            }
        });

        receiptQuantities.forEach((sku, quantity) -> {
            PurchaseOrder.PurchaseItem line = linesBySku.get(sku);
            inventory.receive(line.getSku(), InventoryService.MAIN_WAREHOUSE, quantity, order.getCode());
            line.setReceivedQuantity(line.getReceivedQuantity() + quantity);
        });
        boolean complete = order.getItems().stream().allMatch(line -> line.getReceivedQuantity() == line.getQuantity());
        order.setStatus(complete ? PurchaseOrder.PurchaseStatus.RECEIVED : PurchaseOrder.PurchaseStatus.PARTIALLY_RECEIVED);
        order.setUpdatedAt(Instant.now());
        return purchaseOrders.save(order);
    }
}
