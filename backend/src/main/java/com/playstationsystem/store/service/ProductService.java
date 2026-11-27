package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ProductSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductView;
import static com.playstationsystem.store.dto.ApiDtos.VariantSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.VariantView;

import java.text.Normalizer;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.repository.InventoryRepository;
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

    public ProductService(ProductRepository products, ProductVariantRepository variants,
                          InventoryRepository inventory, InventoryService inventoryService,
                          ReviewRepository reviews) {
        this.products = products;
        this.variants = variants;
        this.inventory = inventory;
        this.inventoryService = inventoryService;
        this.reviews = reviews;
    }

    public List<ProductView> findAll(String search, String category) {
        String normalizedSearch = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        String normalizedCategory = category == null ? "" : category.trim().toLowerCase(Locale.ROOT);
        return products.findByActiveTrueOrderByFeaturedDescCreatedAtDesc().stream()
                .filter(p -> normalizedSearch.isBlank()
                        || p.getName().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || p.getDescription().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .filter(p -> normalizedCategory.isBlank()
                        || p.getCategory().toLowerCase(Locale.ROOT).equals(normalizedCategory))
                .map(this::toView)
                .toList();
    }

    public ProductView findBySlug(String slug) {
        Product product = products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        return toView(product);
    }

    public ProductView save(String id, ProductSaveRequest request) {
        Product product = id == null ? new Product() : products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        List<ProductVariant> existingVariants = id == null ? List.of() : variants.findByProductId(product.getId());
        Map<String, ProductVariant> existingById = existingVariants.stream().collect(Collectors.toMap(
                ProductVariant::getId, item -> item, (left, right) -> left, LinkedHashMap::new));
        validateVariantOwnership(request, existingById);
        validateSkuMigrations(request, existingById);

        product.setName(request.name());
        product.setSlug(request.slug() == null || request.slug().isBlank() ? slugify(request.name()) : request.slug());
        product.setCategory(request.category());
        product.setDescription(request.description() == null ? "" : request.description());
        product.setImageUrl(request.imageUrl());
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
            inventory.findBySkuAndWarehouseCode(savedVariant.getSku(), InventoryService.MAIN_WAREHOUSE)
                    .orElseGet(() -> inventory.save(Inventory.builder().sku(savedVariant.getSku())
                            .warehouseCode(InventoryService.MAIN_WAREHOUSE).quantityOnHand(input.openingStock())
                            .quantityReserved(0).updatedAt(Instant.now()).build()));
        }
        Set<String> retainedIds = request.variants().stream().map(VariantSaveRequest::id)
                .filter(value -> value != null).collect(Collectors.toSet());
        existingVariants.stream().filter(item -> !retainedIds.contains(item.getId())).forEach(item -> {
            item.setArchived(true);
            variants.save(item);
        });
        return toView(saved);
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

    public void archive(String id) {
        Product product = products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        product.setActive(false);
        products.save(product);
    }

    public Product getEntity(String id) {
        return products.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    private ProductView toView(Product product) {
        List<VariantView> variantViews = variants.findByProductId(product.getId()).stream()
                .filter(v -> !v.isArchived())
                .map(v -> new VariantView(v.getId(), v.getSku(), v.getName(), v.getEdition(), v.getRegion(),
                        v.getStorage(), v.getPrice(), v.getCompareAtPrice(), inventoryService.available(v.getSku()),
                        v.getLowStockThreshold(), v.isSerialTracked()))
                .toList();
        var productReviews = reviews.findByProductIdAndApprovedTrueOrderByCreatedAtDesc(product.getId());
        double averageRating = productReviews.stream().mapToInt(review -> review.getRating()).average().orElse(0);
        return new ProductView(product.getId(), product.getSlug(), product.getName(), product.getCategory(),
                product.getDescription(), product.getImageUrl(), product.isFeatured(), averageRating,
                productReviews.size(), variantViews);
    }

    private String slugify(String text) {
        String normalized = DIACRITICS.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("");
        return normalized.toLowerCase(Locale.ROOT).replace('đ', 'd')
                .replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }
}
