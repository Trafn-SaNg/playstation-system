package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.PurchaseOrderCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.PurchaseReceiptRequest;
import static com.playstationsystem.store.dto.ApiDtos.SupplierSaveRequest;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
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
        List<PurchaseOrder.PurchaseItem> lines = request.items().stream().map(line -> {
            variants.findBySku(line.sku()).orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy SKU " + line.sku()));
            return PurchaseOrder.PurchaseItem.builder().sku(line.sku()).quantity(line.quantity()).receivedQuantity(0)
                    .unitCost(line.unitCost()).lineTotal(line.unitCost().multiply(BigDecimal.valueOf(line.quantity()))).build();
        }).toList();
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
        request.items().forEach(receipt -> {
            PurchaseOrder.PurchaseItem line = order.getItems().stream().filter(item -> item.getSku().equals(receipt.sku()))
                    .findFirst().orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "SKU không có trong phiếu nhập"));
            if (line.getReceivedQuantity() + receipt.quantity() > line.getQuantity()) {
                throw new BusinessException(HttpStatus.CONFLICT, "Số lượng nhận vượt quá số đã đặt cho " + line.getSku());
            }
            inventory.receive(line.getSku(), InventoryService.MAIN_WAREHOUSE, receipt.quantity(), order.getCode());
            line.setReceivedQuantity(line.getReceivedQuantity() + receipt.quantity());
        });
        boolean complete = order.getItems().stream().allMatch(line -> line.getReceivedQuantity() == line.getQuantity());
        order.setStatus(complete ? PurchaseOrder.PurchaseStatus.RECEIVED : PurchaseOrder.PurchaseStatus.PARTIALLY_RECEIVED);
        order.setUpdatedAt(Instant.now());
        return purchaseOrders.save(order);
    }
}
