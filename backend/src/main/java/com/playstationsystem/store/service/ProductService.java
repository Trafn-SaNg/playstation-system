package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ProductSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductView;
import static com.playstationsystem.store.dto.ApiDtos.VariantSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.VariantView;

import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.InventoryRepository;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.ReviewRepository;

@Service
public class ProductService {
    private static final Pattern DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final InventoryRepository inventory;
    private final InventoryService inventoryService;
    private final ReviewRepository reviews;
    private final OrderRepository orders;

    @Autowired
    public ProductService(ProductRepository products, ProductVariantRepository variants,
                          InventoryRepository inventory, InventoryService inventoryService,
                          ReviewRepository reviews, OrderRepository orders) {
        this.products = products;
        this.variants = variants;
        this.inventory = inventory;
        this.inventoryService = inventoryService;
        this.reviews = reviews;
        this.orders = orders;
    }

    public ProductService(ProductRepository products, ProductVariantRepository variants,
                          InventoryRepository inventory, InventoryService inventoryService,
                          ReviewRepository reviews) {
        this(products, variants, inventory, inventoryService, reviews, null);
    }

    public List<ProductView> findAll(String search, String category) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String normalizedCategory = category == null ? "" : category.trim().toLowerCase(Locale.ROOT);
        Map<String, Long> soldUnits = soldUnitsByProduct();
        return products.findByActiveTrueOrderByFeaturedDescCreatedAtDesc().stream()
                .filter(p -> normalizedSearch.isBlank()
                        || p.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || p.getDescription().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .filter(p -> normalizedCategory.isBlank()
                        || p.getCategory().toLowerCase(Locale.ROOT).equals(normalizedCategory))
                .map(product -> toView(product, soldUnits.getOrDefault(product.getId(), 0L)))
                .toList();
    }

    public List<ProductView> findAllAdmin(String search, Boolean active) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        Map<String, Long> soldUnits = soldUnitsByProduct();
        return products.findAllByOrderByCreatedAtDesc().stream()
                .filter(product -> active == null || product.isActive() == active)
                .filter(product -> normalizedSearch.isBlank()
                        || product.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || product.getSlug().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || variants.findByProductId(product.getId()).stream()
                        .anyMatch(variant -> variant.getSku().toLowerCase(Locale.ROOT).contains(normalizedSearch)))
                .map(product -> toView(product, soldUnits.getOrDefault(product.getId(), 0L)))
                .toList();
    }

    public ProductView findBySlug(String slug) {
        Product product = products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        return toView(product, soldUnitsFor(product.getId()));
    }

    public ProductView save(String id, ProductSaveRequest request) {
        Product product = id == null ? new Product() : products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        List<ProductVariant> existingVariants = id == null ? List.of() : variants.findByProductId(product.getId());
        Map<String, ProductVariant> existingById = existingVariants.stream().collect(Collectors.toMap(
                ProductVariant::getId, item -> item, (left, right) -> left, LinkedHashMap::new));
        validateVariantOwnership(request, existingById);
        validateSkuMigrations(request, existingById);
        validateStockLevels(request, existingById);

        product.setName(request.name());
        product.setSlug(request.slug() == null || request.slug().isBlank() ? slugify(request.name()) : request.slug());
        product.setCategory(request.category());
        product.setDescription(request.description() == null ? "" : request.description());
        List<String> imageUrls = normalizeImageUrls(product, request);
        int mainImageIndex = normalizeMainImageIndex(product, request, imageUrls.size());
        product.setImageUrls(imageUrls);
        product.setMainImageIndex(mainImageIndex);
        product.setImageUrl(imageUrls.get(mainImageIndex));
        product.setFeatured(request.featured());
        product.setActive(request.active());
        if (product.getCreatedAt() == null) product.setCreatedAt(Instant.now());
        Product saved = products.save(product);

        for (VariantSaveRequest input : request.variants()) {
            ProductVariant variant = input.id() == null ? new ProductVariant() : existingById.get(input.id());
            String previousSku = variant.getSku();
            variant.setProductId(saved.getId());
            variant.setSku(input.sku());
            variant.setName(input.name());
            variant.setEdition(input.edition());
            variant.setRegion(input.region());
            variant.setStorage(input.storage());
            variant.setPrice(input.price());
            variant.setCompareAtPrice(input.compareAtPrice());
            variant.setLowStockThreshold(input.lowStockThreshold());
            variant.setSerialTracked(input.serialTracked());
            variant.setArchived(false);
            ProductVariant savedVariant = variants.save(variant);
            migrateInventorySku(previousSku, savedVariant.getSku());
            syncMainInventory(savedVariant.getSku(), input.openingStock());
        }
        Set<String> retainedIds = request.variants().stream().map(VariantSaveRequest::id)
                .filter(value -> value != null).collect(Collectors.toSet());
        existingVariants.stream().filter(item -> !retainedIds.contains(item.getId())).forEach(item -> {
            item.setArchived(true);
            variants.save(item);
        });
        return toView(saved, soldUnitsFor(saved.getId()));
    }

    private void validateVariantOwnership(ProductSaveRequest request,
                                          Map<String, ProductVariant> existingById) {
        Set<String> requestedIds = request.variants().stream().map(VariantSaveRequest::id)
                .filter(Objects::nonNull).collect(Collectors.toSet());
        long suppliedIdCount = request.variants().stream().map(VariantSaveRequest::id)
                .filter(Objects::nonNull).count();
        if (requestedIds.size() != suppliedIdCount || !existingById.keySet().containsAll(requestedIds)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Biến thể không thuộc sản phẩm đang chỉnh sửa");
        }
    }

    private void validateSkuMigrations(ProductSaveRequest request,
                                       Map<String, ProductVariant> existingById) {
        Set<String> requestedSkus = request.variants().stream().map(VariantSaveRequest::sku)
                .collect(Collectors.toSet());
        if (requestedSkus.size() != request.variants().size()) {
            throw new BusinessException(HttpStatus.CONFLICT, "SKU của các biến thể không được trùng nhau");
        }
        for (VariantSaveRequest input : request.variants()) {
            ProductVariant existing = input.id() == null ? null : existingById.get(input.id());
            variants.findBySku(input.sku())
                    .filter(owner -> existing == null || !Objects.equals(owner.getId(), existing.getId()))
                    .ifPresent(owner -> {
                        throw new BusinessException(HttpStatus.CONFLICT, "SKU đã thuộc một biến thể khác");
                    });
            if (existing == null || Objects.equals(existing.getSku(), input.sku())) continue;

            List<Inventory> sourceInventory = inventory.findBySku(existing.getSku());
            if (sourceInventory.stream().anyMatch(item -> item.getQuantityReserved() > 0)) {
                throw new BusinessException(HttpStatus.CONFLICT,
                        "Không thể đổi SKU khi sản phẩm đang được giữ cho đơn hàng");
            }
            if (!inventory.findBySku(input.sku()).isEmpty()) {
                throw new BusinessException(HttpStatus.CONFLICT,
                        "SKU mới đã có dữ liệu tồn kho");
            }
        }
    }

    private void validateStockLevels(ProductSaveRequest request,
                                     Map<String, ProductVariant> existingById) {
        for (VariantSaveRequest input : request.variants()) {
            ProductVariant existing = input.id() == null ? null : existingById.get(input.id());
            String currentSku = existing != null && !Objects.equals(existing.getSku(), input.sku())
                    ? existing.getSku() : input.sku();
            inventory.findBySkuAndWarehouseCode(currentSku, InventoryService.MAIN_WAREHOUSE)
                    .filter(stock -> input.openingStock() < stock.getQuantityReserved())
                    .ifPresent(stock -> {
                        throw new BusinessException(HttpStatus.CONFLICT,
                                "Tồn kho không thể nhỏ hơn số lượng đang giữ cho đơn hàng");
                    });
        }
    }

    private void migrateInventorySku(String previousSku, String nextSku) {
        if (previousSku == null || Objects.equals(previousSku, nextSku)) return;
        List<Inventory> sourceInventory = inventory.findBySku(previousSku);
        if (sourceInventory.isEmpty()) return;
        Instant now = Instant.now();
        sourceInventory.forEach(item -> {
            item.setSku(nextSku);
            item.setUpdatedAt(now);
        });
        inventory.saveAll(sourceInventory);
    }

    private void syncMainInventory(String sku, int requestedOnHand) {
        Inventory current = inventory.findBySkuAndWarehouseCode(sku, InventoryService.MAIN_WAREHOUSE)
                .orElse(null);
        if (current == null) {
            inventory.save(Inventory.builder().sku(sku)
                    .warehouseCode(InventoryService.MAIN_WAREHOUSE)
                    .quantityOnHand(requestedOnHand)
                    .quantityReserved(0)
                    .updatedAt(Instant.now())
                    .build());
            return;
        }
        if (requestedOnHand < current.getQuantityReserved()) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Tồn kho không thể nhỏ hơn số lượng đang giữ cho đơn hàng");
        }
        current.setQuantityOnHand(requestedOnHand);
        current.setUpdatedAt(Instant.now());
        inventory.save(current);
    }

    public void archive(String id) {
        setActive(id, false);
    }

    public ProductView setActive(String id, boolean active) {
        Product product = products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        product.setActive(active);
        Product saved = products.save(product);
        return toView(saved, soldUnitsFor(saved.getId()));
    }

    public Product getEntity(String id) {
        return products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    private ProductView toView(Product product, long soldUnits) {
        List<VariantView> variantViews = variants.findByProductId(product.getId()).stream()
                .filter(v -> !v.isArchived())
                .map(v -> new VariantView(v.getId(), v.getSku(), v.getName(), v.getEdition(), v.getRegion(),
                        v.getStorage(), v.getPrice(), v.getCompareAtPrice(), inventoryService.available(v.getSku()),
                        v.getLowStockThreshold(), v.isSerialTracked()))
                .toList();
        var productReviews = reviews.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(product.getId());
        double averageRating = productReviews.stream().mapToInt(review -> review.getRating()).average().orElse(0);
        List<String> imageUrls = product.getImageUrls() == null || product.getImageUrls().isEmpty()
                ? List.of(product.getImageUrl()) : List.copyOf(product.getImageUrls());
        int mainImageIndex = Math.max(0, Math.min(product.getMainImageIndex(), imageUrls.size() - 1));
        return new ProductView(product.getId(), product.getSlug(), product.getName(), product.getCategory(),
                product.getDescription(), imageUrls.get(mainImageIndex), imageUrls, mainImageIndex,
                product.isFeatured(), product.isActive(), soldUnits, averageRating,
                productReviews.size(), variantViews);
    }

    private List<String> normalizeImageUrls(Product product, ProductSaveRequest request) {
        List<String> requested = request.imageUrls() == null ? List.of() : request.imageUrls().stream()
                .filter(Objects::nonNull).map(String::trim).filter(value -> !value.isBlank())
                .distinct().toList();
        if (requested.isEmpty() && request.imageUrl() != null && !request.imageUrl().isBlank()) {
            String legacyImage = request.imageUrl().trim();
            if (product.getId() != null && Objects.equals(product.getImageUrl(), legacyImage)
                    && product.getImageUrls() != null && !product.getImageUrls().isEmpty()) {
                requested = product.getImageUrls();
            } else {
                requested = List.of(legacyImage);
            }
        }
        if (requested.isEmpty() && product.getImageUrls() != null && !product.getImageUrls().isEmpty()) {
            requested = product.getImageUrls();
        }
        if (requested.isEmpty() && product.getImageUrl() != null && !product.getImageUrl().isBlank()) {
            requested = List.of(product.getImageUrl());
        }
        if (requested.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Sản phẩm cần ít nhất một hình ảnh");
        }
        if (requested.size() > 9) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Mỗi sản phẩm chỉ được tối đa 9 hình ảnh");
        }
        return new ArrayList<>(requested);
    }

    private int normalizeMainImageIndex(Product product, ProductSaveRequest request, int imageCount) {
        int index = request.mainImageIndex() == null ? product.getMainImageIndex() : request.mainImageIndex();
        return Math.max(0, Math.min(index, imageCount - 1));
    }

    private Map<String, Long> soldUnitsByProduct() {
        if (orders == null) return Map.of();
        return orders.findAll().stream()
                .filter(order -> order.getStatus() == com.playstationsystem.store.model.Order.OrderStatus.DELIVERED
                        || order.getStatus() == com.playstationsystem.store.model.Order.OrderStatus.COMPLETED)
                .flatMap(order -> order.getItems().stream())
                .filter(item -> item.getProductId() != null)
                .collect(Collectors.groupingBy(item -> item.getProductId(),
                        Collectors.summingLong(item -> item.getQuantity())));
    }

    private long soldUnitsFor(String productId) {
        return soldUnitsByProduct().getOrDefault(productId, 0L);
    }

    private String slugify(String text) {
        String normalized = DIACRITICS.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("");
        return normalized.toLowerCase(Locale.ROOT).replace('đ', 'd')
                .replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }
}
