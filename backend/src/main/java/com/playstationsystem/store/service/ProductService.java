package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ProductSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.ProductView;
import static com.playstationsystem.store.dto.ApiDtos.VariantSaveRequest;
import static com.playstationsystem.store.dto.ApiDtos.VariantView;

import java.text.Normalizer;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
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
            ProductVariant variant = input.id() == null ? new ProductVariant() : variants.findById(input.id()).orElse(new ProductVariant());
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
            ProductVariant savedVariant = variants.save(variant);
            inventory.findBySkuAndWarehouseCode(savedVariant.getSku(), InventoryService.MAIN_WAREHOUSE)
                    .orElseGet(() -> inventory.save(Inventory.builder().sku(savedVariant.getSku())
                            .warehouseCode(InventoryService.MAIN_WAREHOUSE).quantityOnHand(input.openingStock())
                            .quantityReserved(0).updatedAt(Instant.now()).build()));
        }
        return toView(saved);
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
