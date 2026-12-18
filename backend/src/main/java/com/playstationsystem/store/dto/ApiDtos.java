package com.playstationsystem.store.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.ChatConversation;
import com.playstationsystem.store.model.InventoryTransaction;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ApiDtos {
    private ApiDtos() {}

    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}
    public record LoginResponse(String accessToken, long expiresIn, String fullName, List<String> roles) {}
    public record RegisterRequest(@NotBlank String fullName, @Email @NotBlank String email,
                                  @Size(min = 8) String password, @NotBlank String phone) {}
    public record ProfileUpdateRequest(@NotBlank String fullName, @NotBlank String phone,
                                       List<@NotBlank String> addresses) {}
    public record UserView(String id, String email, String fullName, String phone, List<String> addresses,
                           int loyaltyPoints, String customerTier, boolean active, Instant createdAt) {}
    public record LoyaltyTransactionView(
            String id, String type, int points, int balanceAfter,
            String orderId, String orderCode, String description, Instant createdAt) {}
    public record LoyaltySummaryView(
            int balance, int lifetimePoints, String tier, String nextTier,
            int nextTierThreshold, int pointsToNextTier, int progressPercent,
            int earnRateAmount, int earnRatePoints,
            List<LoyaltyTransactionView> transactions) {}

    public record VariantView(
            String id, String sku, String name, String edition, String region, String storage,
            BigDecimal price, BigDecimal compareAtPrice, int available, int lowStockThreshold,
            boolean serialTracked) {}

    public record ProductView(
            String id, String slug, String name, String category, String description,
            String imageUrl, List<String> imageUrls, int mainImageIndex,
            boolean featured, boolean active, long soldUnits,
            double averageRating, long reviewCount,
            List<VariantView> variants) {}

    public record CartLine(@NotBlank String variantId, @Min(1) int quantity) {}

    public record CreateOrderRequest(
            @NotBlank String customerName,
            @Email @NotBlank String email,
            @NotBlank String phone,
            @NotBlank String shippingAddress,
            @NotEmpty List<@Valid CartLine> items,
            @NotNull Order.PaymentMethod paymentMethod,
            String couponCode,
            String customerNote) {}

    public record CouponValidationRequest(@NotBlank String code, @NotNull BigDecimal subtotal) {}
    public record CouponValidationResponse(String code, String description, BigDecimal discount, BigDecimal payable) {}
    public record CouponView(String code, String description, String discountType, BigDecimal value,
                             BigDecimal minimumOrder, BigDecimal maximumDiscount, Instant endsAt) {}

    public record ReviewCreateRequest(
            @NotBlank String customerName, @Email @NotBlank String email,
            @Min(1) @Max(5) int rating, @NotBlank String title, @NotBlank String comment) {}
    public record ReviewView(String id, String customerName, int rating, String title,
                             String comment, boolean verifiedPurchase, Instant createdAt,
                             String shopReply, Instant shopRepliedAt) {}
    public record CustomerOrderReviewRequest(
            @NotBlank String sku, @Min(1) @Max(5) int rating,
            @NotBlank String title, @NotBlank String comment) {}
    public record AdminReviewView(
            String id, String productId, String productName, String sku, String orderCode,
            String customerName, String email, int rating, String title, String comment,
            boolean verifiedPurchase, boolean approved, Instant createdAt,
            String shopReply, Instant shopRepliedAt, String shopRepliedBy) {}
    public record ReviewReplyRequest(@NotBlank @Size(max = 1000) String reply) {}

    public record OrderStatusRequest(@NotNull Order.OrderStatus status) {}
    public record InventoryAdjustmentRequest(
            @NotBlank String sku, @NotBlank String warehouseCode,
            int quantityChange, @NotBlank @Size(max = 500) String note) {}

    public record SerialBatchRequest(@NotBlank String sku, @NotBlank String warehouseCode,
                                     @NotEmpty List<@NotBlank String> serialNumbers) {}

    public record SupplierSaveRequest(@NotBlank String code, @NotBlank String name, String contactName,
                                      @Email String email, String phone, String address, boolean active) {}
    public record PurchaseItemRequest(@NotBlank String sku, @Min(1) int quantity, @NotNull BigDecimal unitCost) {}
    public record PurchaseOrderCreateRequest(@NotBlank String supplierId,
                                             @NotEmpty List<@Valid PurchaseItemRequest> items,
                                             Instant expectedAt, String note) {}
    public record ReceiptLine(@NotBlank String sku, @Min(1) int quantity) {}
    public record PurchaseReceiptRequest(@NotEmpty List<@Valid ReceiptLine> items) {}

    public record WarrantyClaimCreateRequest(@NotBlank String serialNumber, @NotBlank String orderCode,
                                             @NotBlank String customerName, @Email @NotBlank String email,
                                             @NotBlank String phone, @NotBlank String issueDescription) {}
    public record WarrantyLookupView(String serialNumber, String sku, String status, Instant warrantyUntil) {}
    public record WarrantyClaimStatusRequest(@NotNull com.playstationsystem.store.model.WarrantyClaim.ClaimStatus status,
                                             String technicianNote, Instant appointmentAt) {}
    public record SupportTicketCreateRequest(@NotBlank String category, @NotBlank String subject,
                                             @NotBlank String message, @Email @NotBlank String email,
                                             @NotBlank String phone) {}
    public record SupportTicketStatusRequest(@NotNull com.playstationsystem.store.model.SupportTicket.TicketStatus status,
                                             String assignedTo, String resolution) {}

    public record ChatStartRequest(String productId, String productName, String productSlug,
                                   String productImageUrl, @NotBlank @Size(max = 2000) String message) {}
    public record ChatMessageRequest(@NotBlank @Size(max = 2000) String message) {}
    public record ChatStatusRequest(@NotNull ChatConversation.ConversationStatus status) {}

    public record ProductSaveRequest(
            @NotBlank String name, String slug, @NotBlank String category, String description,
            String imageUrl, @Size(max = 9) List<@NotBlank String> imageUrls, Integer mainImageIndex,
            boolean featured, boolean active,
            @NotEmpty List<@Valid VariantSaveRequest> variants) {
        public ProductSaveRequest(String name, String slug, String category, String description,
                                  String imageUrl, boolean featured, boolean active,
                                  List<VariantSaveRequest> variants) {
            this(name, slug, category, description, imageUrl, null, null,
                    featured, active, variants);
        }
    }

    public record ProductStatusRequest(boolean active) {}

    public record MarketingCampaignRequest(
            @NotBlank String name,
            @NotNull com.playstationsystem.store.model.MarketingCampaign.CampaignType type,
            List<@NotBlank String> productIds,
            @DecimalMin("0") @DecimalMax("100") BigDecimal discountPercent,
            @DecimalMin("0") BigDecimal discountAmount,
            String voucherCode, String badge, Instant startsAt, Instant endsAt,
            boolean active) {}

    public record AffiliateProgramRequest(
            @NotBlank String productId, @NotBlank String kocName, @NotBlank String kocCode,
            @NotNull @DecimalMin("0") @DecimalMax("100") BigDecimal commissionRate,
            boolean active) {}

    public record AffiliateQuoteView(
            String productId, boolean enabled, BigDecimal commissionRate,
            BigDecimal estimatedCommission, String currency) {}

    public record NewsArticleRequest(
            @NotNull Instant publishedAt,
            @NotBlank @Size(max = 80) String category,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 700) String summary,
            @NotBlank @Size(max = 2000) String sourceUrl,
            @NotBlank @Size(max = 2000) String imageUrl,
            boolean published,
            @Min(0) int sortOrder) {}
    public record NewsArticlePublishRequest(boolean published) {}
    public record NewsArticleView(
            String id, String title, String summary, String category, String imageUrl,
            String sourceUrl, Instant publishedAt, boolean published, int sortOrder,
            Instant createdAt, Instant updatedAt) {}

    public record VariantSaveRequest(
            String id, @NotBlank String sku, @NotBlank String name, String edition, String region,
            String storage, @NotNull BigDecimal price, BigDecimal compareAtPrice,
            @Min(0) int openingStock, @Min(0) int lowStockThreshold, boolean serialTracked) {}

    public record InventoryView(
            String id, String sku, String variantName, String warehouseCode,
            int quantityOnHand, int quantityReserved, int quantityAvailable,
            int lowStockThreshold, boolean lowStock, Instant updatedAt) {}

    public record InventoryMovementView(
            String id, String sku, String warehouseCode,
            InventoryTransaction.TransactionType type, int quantity,
            Integer quantityOnHandAfter, Integer quantityReservedAfter, Integer quantityAvailableAfter,
            String reference, String note, Instant createdAt) {}

    public record DashboardView(
            long totalProducts, long totalOrders, long pendingOrders, long lowStockItems,
            BigDecimal completedRevenue, Map<String, Long> ordersByStatus) {}
    public record RevenuePoint(String date, BigDecimal revenue, long orders) {}
    public record CategoryMetric(String category, int units, BigDecimal revenue) {}
    public record SkuMetric(String sku, String productName, int units, BigDecimal revenue) {}
    public record AnalyticsView(
            int days, BigDecimal revenue, long orders, int soldUnits, BigDecimal averageOrderValue,
            double cancellationRate, List<RevenuePoint> revenueByDay,
            List<CategoryMetric> categories, List<SkuMetric> topSkus,
            Map<String, Long> ordersByStatus) {}

    public record ErrorResponse(Instant timestamp, int status, String error, String message, Map<String, String> fieldErrors) {}
}
