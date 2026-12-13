package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.DashboardView;
import static com.playstationsystem.store.dto.ApiDtos.AnalyticsView;
import static com.playstationsystem.store.dto.ApiDtos.InventoryAdjustmentRequest;
import static com.playstationsystem.store.dto.ApiDtos.InventoryMovementView;
import static com.playstationsystem.store.dto.ApiDtos.InventoryView;
import static com.playstationsystem.store.dto.ApiDtos.OrderStatusRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductStatusRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductView;
import static com.playstationsystem.store.dto.ApiDtos.PurchaseOrderCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.PurchaseReceiptRequest;
import static com.playstationsystem.store.dto.ApiDtos.SerialBatchRequest;
import static com.playstationsystem.store.dto.ApiDtos.SupplierSaveRequest;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.PurchaseOrder;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.model.Supplier;
import com.playstationsystem.store.service.DashboardService;
import com.playstationsystem.store.service.InventoryService;
import com.playstationsystem.store.service.OrderService;
import com.playstationsystem.store.service.ProductService;
import com.playstationsystem.store.service.ProcurementService;
import com.playstationsystem.store.service.SerialService;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final DashboardService dashboardService;
    private final InventoryService inventoryService;
    private final OrderService orderService;
    private final ProductService productService;
    private final ProcurementService procurementService;
    private final SerialService serialService;

    public AdminController(DashboardService dashboardService, InventoryService inventoryService,
                           OrderService orderService, ProductService productService,
                           ProcurementService procurementService, SerialService serialService) {
        this.dashboardService = dashboardService;
        this.inventoryService = inventoryService;
        this.orderService = orderService;
        this.productService = productService;
        this.procurementService = procurementService;
        this.serialService = serialService;
    }

    @GetMapping("/dashboard")
    public DashboardView dashboard() {
        return dashboardService.dashboard();
    }

    @GetMapping("/analytics")
    public AnalyticsView analytics(@RequestParam(defaultValue = "30") int days) {
        return dashboardService.analytics(days);
    }

    @GetMapping("/inventory")
    public List<InventoryView> inventory() {
        return inventoryService.list();
    }

    @PatchMapping("/inventory")
    public Inventory adjust(@Valid @RequestBody InventoryAdjustmentRequest request) {
        return inventoryService.adjust(request.sku(), request.warehouseCode(), request.quantityChange(), request.note());
    }

    @GetMapping("/inventory/movements")
    public List<InventoryMovementView> inventoryMovements(
            @RequestParam(required = false) String sku,
            @RequestParam(required = false) String warehouseCode,
            @RequestParam(defaultValue = "50") int limit) {
        return inventoryService.movements(sku, warehouseCode, limit);
    }

    @GetMapping("/orders")
    public List<Order> orders() {
        return orderService.findAll();
    }

    @PatchMapping("/orders/{id}/status")
    public Order updateOrderStatus(@PathVariable String id, @Valid @RequestBody OrderStatusRequest request) {
        return orderService.updateStatus(id, request.status());
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductView createProduct(@Valid @RequestBody ProductSaveRequest request) {
        return productService.save(null, request);
    }

    @GetMapping("/products")
    public List<ProductView> products(@RequestParam(required = false) String search,
                                      @RequestParam(required = false) Boolean active) {
        return productService.findAllAdmin(search, active);
    }

    @PutMapping("/products/{id}")
    public ProductView updateProduct(@PathVariable String id, @Valid @RequestBody ProductSaveRequest request) {
        return productService.save(id, request);
    }

    @PatchMapping("/products/{id}/status")
    public ProductView updateProductStatus(@PathVariable String id,
                                           @RequestBody ProductStatusRequest request) {
        return productService.setActive(id, request.active());
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archiveProduct(@PathVariable String id) {
        productService.archive(id);
    }

    @GetMapping("/serials")
    public List<SerialNumber> serials(@RequestParam(required = false) String sku) {
        return serialService.list(sku);
    }

    @PostMapping("/serials")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SerialNumber> addSerials(@Valid @RequestBody SerialBatchRequest request) {
        return serialService.register(request.sku(), request.warehouseCode(), request.serialNumbers());
    }

    @GetMapping("/suppliers")
    public List<Supplier> suppliers() { return procurementService.suppliers(); }

    @PostMapping("/suppliers")
    @ResponseStatus(HttpStatus.CREATED)
    public Supplier createSupplier(@Valid @RequestBody SupplierSaveRequest request) {
        return procurementService.saveSupplier(null, request);
    }

    @PutMapping("/suppliers/{id}")
    public Supplier updateSupplier(@PathVariable String id, @Valid @RequestBody SupplierSaveRequest request) {
        return procurementService.saveSupplier(id, request);
    }

    @GetMapping("/purchase-orders")
    public List<PurchaseOrder> purchaseOrders() { return procurementService.purchaseOrders(); }

    @PostMapping("/purchase-orders")
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseOrder createPurchaseOrder(@Valid @RequestBody PurchaseOrderCreateRequest request) {
        return procurementService.createPurchaseOrder(request);
    }

    @PatchMapping("/purchase-orders/{id}/receive")
    public PurchaseOrder receivePurchaseOrder(@PathVariable String id,
                                               @Valid @RequestBody PurchaseReceiptRequest request) {
        return procurementService.receive(id, request);
    }
}
