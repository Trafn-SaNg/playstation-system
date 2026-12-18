package com.playstationsystem.store.config;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import com.playstationsystem.store.model.Inventory;
import com.playstationsystem.store.model.AffiliateProgram;
import com.playstationsystem.store.model.Coupon;
import com.playstationsystem.store.model.MarketingCampaign;
import com.playstationsystem.store.model.NewsArticle;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.model.Review;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.model.Supplier;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.repository.InventoryRepository;
import com.playstationsystem.store.repository.AffiliateProgramRepository;
import com.playstationsystem.store.repository.CouponRepository;
import com.playstationsystem.store.repository.MarketingCampaignRepository;
import com.playstationsystem.store.repository.NewsArticleRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.ReviewRepository;
import com.playstationsystem.store.repository.SerialNumberRepository;
import com.playstationsystem.store.repository.SupplierRepository;
import com.playstationsystem.store.repository.SupportTicketRepository;
import com.playstationsystem.store.repository.UserRepository;
import com.playstationsystem.store.repository.WarrantyClaimRepository;
import com.playstationsystem.store.service.InventoryService;

@Component
public class DataInitializer implements CommandLineRunner {
    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final InventoryRepository inventory;
    private final UserRepository users;
    private final CouponRepository coupons;
    private final ReviewRepository reviews;
    private final SerialNumberRepository serials;
    private final SupplierRepository suppliers;
    private final SupportTicketRepository tickets;
    private final WarrantyClaimRepository claims;
    private final MarketingCampaignRepository campaigns;
    private final AffiliateProgramRepository affiliates;
    private final NewsArticleRepository newsArticles;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(ProductRepository products, ProductVariantRepository variants,
                           InventoryRepository inventory, UserRepository users, PasswordEncoder passwordEncoder,
                           CouponRepository coupons, ReviewRepository reviews,
                           SerialNumberRepository serials, SupplierRepository suppliers,
                           SupportTicketRepository tickets, WarrantyClaimRepository claims,
                           MarketingCampaignRepository campaigns,
                           AffiliateProgramRepository affiliates,
                           NewsArticleRepository newsArticles) {
        this.products = products;
        this.variants = variants;
        this.inventory = inventory;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.coupons = coupons;
        this.reviews = reviews;
        this.serials = serials;
        this.suppliers = suppliers;
        this.tickets = tickets;
        this.claims = claims;
        this.campaigns = campaigns;
        this.affiliates = affiliates;
        this.newsArticles = newsArticles;
    }

    @Override
    public void run(String... args) {
        seedAdmin();
        seedCustomer();
        seed("playstation-5-slim", "PlayStation 5 Slim", "Máy PlayStation",
                "Thiết kế gọn hơn, SSD 1TB, hỗ trợ 4K 120Hz và tay cầm DualSense.",
                "/products/real/ps5-slim.jpg",
                true, "PS5-SLIM-STD-1TB-ASIA", "Standard • 1TB • Asia", "Standard", "Asia", "1TB",
                "13990000", "14990000", 12, 4, true);
        seed("playstation-5-digital", "PlayStation 5 Digital", "Máy PlayStation",
                "Phiên bản Digital không ổ đĩa, trải nghiệm game thế hệ mới với SSD siêu tốc.",
                "/products/real/ps5-digital.jpg",
                true, "PS5-SLIM-DIGI-1TB-ASIA", "Digital • 1TB • Asia", "Digital", "Asia", "1TB",
                "11490000", "12290000", 7, 3, true);
        seed("dualsense-wireless-white", "DualSense Wireless", "Tay cầm",
                "Tay cầm DualSense màu trắng với haptic feedback và adaptive triggers.",
                "/products/real/dualsense-white.png",
                true, "DUALSENSE-WHITE", "White • Chính hãng", "White", "Asia", null,
                "1699000", "1899000", 28, 6, false);
        seed("dualsense-midnight-black", "DualSense Midnight Black", "Tay cầm",
                "Thiết kế đen sau thẳm, tương thích hoàn hảo với PlayStation 5.",
                "/products/real/dualsense-black.png",
                false, "DUALSENSE-BLACK", "Midnight Black • Chính hãng", "Midnight Black", "Asia", null,
                "1790000", "1990000", 15, 5, false);
        seed("pulse-3d-headset", "PULSE 3D Wireless Headset", "Phụ kiện",
                "Tai nghe không dây tinh chỉnh cho Tempest 3D AudioTech trên PS5.",
                "/products/real/pulse-3d.jpg",
                false, "PULSE3D-WHITE", "White • Wireless", "White", "Asia", null,
                "2490000", "2790000", 9, 3, false);
        seed("dualsense-charging-station", "DualSense Charging Station", "Phụ kiện",
                "Sạc cùng lúc hai tay cầm DualSense mà không cần kết nối với máy PS5.",
                "/products/real/charging-station.png",
                false, "DUALSENSE-CHARGE", "Sạc đôi • Chính hãng", "White", "Asia", null,
                "790000", "890000", 18, 5, false);
        seed("playstation-5-pro", "PlayStation 5 Pro 2TB", "Máy PlayStation",
                "Hiệu năng đồ họa nâng cao, ray tracing cải tiến, PSSR và SSD 2TB cho trải nghiệm 4K sắc nét.",
                "/products/real/ps5-pro.png", true, "PS5-PRO-2TB-ASIA", "PS5 Pro • 2TB • Asia", "Pro", "Asia", "2TB",
                "23990000", "24990000", 6, 2, true);
        seed("playstation-portal", "PlayStation Portal Remote Player", "Máy PlayStation",
                "Thiết bị Remote Play với màn hình 8 inch Full HD và trải nghiệm điều khiển DualSense tích hợp.",
                "/products/real/playstation-portal.png", true, "PS-PORTAL-WHITE", "White • Chính hãng", "Remote Player", "Asia", null,
                "5990000", "6490000", 8, 3, true);
        seed("dualsense-edge", "DualSense Edge Wireless Controller", "Tay cầm",
                "Tay cầm hiệu năng cao với nút tùy chỉnh, cò điều chỉnh và bộ stick có thể thay thế.",
                "/products/real/dualsense-edge.png", true, "DUALSENSE-EDGE-WHITE", "Edge • White", "Edge", "Asia", null,
                "5190000", "5690000", 7, 3, false);
        seed("access-controller", "Access Controller for PS5", "Tay cầm",
                "Bộ điều khiển trợ năng có khả năng tùy biến cao, hỗ trợ nhiều cách bố trí và thiết bị mở rộng.",
                "/products/real/access-controller.png", false, "ACCESS-CONTROLLER-PS5", "Access • Chính hãng", "Access", "Asia", null,
                "2390000", "2690000", 5, 2, false);
        seed("dualsense-cosmic-red", "DualSense Cosmic Red", "Tay cầm",
                "Phiên bản Cosmic Red nổi bật với phản hồi xúc giác và cò thích ứng đặc trưng của PS5.",
                "/products/real/dualsense-red.png", false, "DUALSENSE-COSMIC-RED", "Cosmic Red • Chính hãng", "Cosmic Red", "Asia", null,
                "1890000", "2090000", 13, 4, false);
        seed("dualsense-cobalt-blue", "DualSense Cobalt Blue", "Tay cầm",
                "Tông xanh cobalt ánh kim kết hợp đầy đủ haptic feedback, adaptive triggers và microphone.",
                "/products/real/dualsense-blue.png", false, "DUALSENSE-COBALT-BLUE", "Cobalt Blue • Chính hãng", "Cobalt Blue", "Asia", null,
                "1890000", "2090000", 11, 4, false);
        seed("pulse-elite-headset", "PULSE Elite Wireless Headset", "Phụ kiện",
                "Tai nghe planar magnetic không dây, kết nối PlayStation Link độ trễ thấp và micro thu gọn.",
                "/products/real/pulse-elite.png", true, "PULSE-ELITE-WHITE", "Elite • Wireless", "White", "Asia", null,
                "3490000", "3790000", 9, 3, false);
        seed("pulse-explore-earbuds", "PULSE Explore Wireless Earbuds", "Phụ kiện",
                "Tai nghe true wireless nhỏ gọn với driver planar magnetic và hộp sạc mang theo.",
                "/products/real/pulse-explore.png", false, "PULSE-EXPLORE-WHITE", "Explore • Wireless", "White", "Asia", null,
                "5190000", "5590000", 6, 2, false);
        seed("ps5-hd-camera", "HD Camera for PS5", "Phụ kiện",
                "Camera kép 1080p hỗ trợ phát sóng, xóa nền và ghi lại khoảnh khắc chơi game.",
                "/products/real/hd-camera.png", false, "PS5-HD-CAMERA", "1080p • Chính hãng", "White", "Asia", null,
                "1590000", "1790000", 10, 3, false);
        seed("ps5-media-remote", "Media Remote for PS5", "Phụ kiện",
                "Điều khiển nội dung giải trí trên PS5 với các phím media và nút truy cập nhanh.",
                "/products/real/media-remote.png", false, "PS5-MEDIA-REMOTE", "Media Remote • White", "White", "Asia", null,
                "990000", "1190000", 14, 4, false);
        seed("ps5-disc-drive", "Disc Drive for PS5", "Phụ kiện",
                "Ổ đĩa Ultra HD Blu-ray gắn rời dành cho các mẫu PS5 tương thích.",
                "/products/real/disc-drive.png", false, "PS5-DISC-DRIVE", "Blu-ray • Chính hãng", "Disc Drive", "Asia", null,
                "2890000", "3190000", 7, 3, true);
        seed("ps5-vertical-stand", "Vertical Stand for PS5", "Phụ kiện",
                "Chân đế kim loại giúp đặt máy PS5 tương thích theo chiều dọc chắc chắn và gọn gàng.",
                "/products/real/vertical-stand.png", false, "PS5-VERTICAL-STAND", "Metallic Gray", "Stand", "Asia", null,
                "899000", "999000", 16, 5, false);
        seed("astro-bot-ps5", "ASTRO BOT", "Game",
                "Cuộc phiêu lưu platform 3D rực rỡ, tận dụng phản hồi xúc giác và cò thích ứng DualSense.",
                "/products/real/astro-bot.jpg", true, "GAME-ASTRO-BOT-PS5", "Đĩa PS5 • Asia", "Standard", "Asia", null,
                "1590000", "1790000", 18, 5, false);
        seed("marvel-spider-man-2", "Marvel's Spider-Man 2", "Game",
                "Đồng hành cùng Peter Parker và Miles Morales trong cuộc phiêu lưu siêu anh hùng trên PS5.",
                "/products/real/spider-man-2.png", true, "GAME-SPIDERMAN2-PS5", "Đĩa PS5 • Asia", "Standard", "Asia", null,
                "1490000", "1690000", 15, 5, false);
        seed("god-of-war-ragnarok", "God of War Ragnarök", "Game",
                "Kratos và Atreus bước vào hành trình sử thi qua Chín Cõi với chiến đấu điện ảnh mãn nhãn.",
                "/products/real/god-of-war-ragnarok.jpg", false, "GAME-GOW-RAGNAROK-PS5", "Đĩa PS5 • Asia", "Standard", "Asia", null,
                "1290000", "1490000", 12, 4, false);
        seed("gran-turismo-7", "Gran Turismo 7", "Game",
                "Trải nghiệm mô phỏng lái xe chân thực với hàng trăm mẫu xe và đường đua trên PS5.",
                "/products/real/gran-turismo-7.jpg", false, "GAME-GT7-PS5", "Đĩa PS5 • Asia", "Standard", "Asia", null,
                "1190000", "1390000", 10, 4, false);
        seed("horizon-forbidden-west", "Horizon Forbidden West Complete Edition", "Game",
                "Khám phá miền Tây Cấm Địa cùng Aloy với nội dung mở rộng Burning Shores đi kèm.",
                "/products/real/horizon-forbidden-west.jpg", false, "GAME-HFW-COMPLETE-PS5", "Complete • Đĩa PS5", "Complete", "Asia", null,
                "1390000", "1590000", 9, 3, false);
        seed("the-last-of-us-part-2-remastered", "The Last of Us Part II Remastered", "Game",
                "Phiên bản nâng cấp cho PS5 với chế độ No Return, hình ảnh cải tiến và phản hồi DualSense.",
                "/products/real/last-of-us-2-remastered.jpg", false, "GAME-TLOU2-REMASTERED-PS5", "Remastered • Đĩa PS5", "Remastered", "Asia", null,
                "1290000", "1490000", 8, 3, false);
        seedOperations();
        seedNews();
    }

    private void seedNews() {
        if (newsArticles.count() > 0) return;
        Instant now = Instant.now();
        newsArticles.saveAll(List.of(
                NewsArticle.builder()
                        .publishedAt(Instant.parse("2026-11-13T08:00:00Z"))
                        .category("Công nghệ hình ảnh")
                        .title("QSSR đến với Spider-Man 2, Control Resonant và nhiều trò chơi PS5")
                        .summary("Công nghệ upscaling mới hướng tới chi tiết sắc nét, đường biên sạch và hình ảnh ổn định hơn trong chuyển động.")
                        .sourceUrl("https://blog.playstation.com/?p=425724")
                        .imageUrl("/news/qssr-spiderman-2.jpg")
                        .sortOrder(1)
                        .published(true).createdAt(now).updatedAt(now).build(),
                NewsArticle.builder()
                        .publishedAt(Instant.parse("2026-10-01T08:00:00Z"))
                        .category("AI trên PlayStation")
                        .title("AI upscaling mở rộng từ PS5 Pro đến PS5")
                        .summary("QSSR mang một phần lợi ích của PSSR đến PS5 với kiến trúc mạng gọn hơn và triển khai tối ưu cho hiệu năng.")
                        .sourceUrl("https://blog.playstation.com/?p=424016")
                        .imageUrl("/news/ai-upscaling-ps5.jpg")
                        .sortOrder(2)
                        .published(true).createdAt(now).updatedAt(now).build(),
                NewsArticle.builder()
                        .publishedAt(Instant.parse("2026-03-16T08:00:00Z"))
                        .category("PS5 Pro")
                        .title("PSSR nâng cấp cải thiện độ rõ và độ ổn định khung hình")
                        .summary("Phiên bản PSSR mới phân tích từng khung hình để tái tạo chi tiết chính xác hơn trên các trò chơi được hỗ trợ.")
                        .sourceUrl("https://blog.playstation.com/2026/03/16/upgraded-pssr-rolling-out-to-silent-hill-f-monster-hunter-wilds-final-fantasy-vii-rebirth-crimson-desert-and-more/")
                        .imageUrl("/news/pssr-ps5-pro.jpg")
                        .sortOrder(3)
                        .published(true).createdAt(now).updatedAt(now).build()
        ));
    }

    private void seedAdmin() {
        if (users.findByEmailIgnoreCase("admin@playstationsystem.vn").isEmpty()) {
            users.save(User.builder().email("admin@playstationsystem.vn").password(passwordEncoder.encode("Admin@123"))
                    .fullName("Quản trị PlayStation System").roles(Set.of("ADMIN")).active(true).createdAt(Instant.now()).build());
        }
    }

    private void seedCustomer() {
        if (users.findByEmailIgnoreCase("customer@playstationsystem.vn").isEmpty()) {
            users.save(User.builder().email("customer@playstationsystem.vn").password(passwordEncoder.encode("Customer@123"))
                    .fullName("Nguyễn Minh Anh").phone("0901234567").addresses(List.of("Quận 3, TP. Hồ Chí Minh"))
                    .loyaltyPoints(2450).lifetimePoints(2450).customerTier(User.CustomerTier.GOLD).roles(Set.of("CUSTOMER"))
                    .active(true).createdAt(Instant.now().minusSeconds(86400L * 120)).build());
        }
    }

    private void seedOperations() {
        if (coupons.count() == 0) {
            Instant now = Instant.now();
            coupons.save(Coupon.builder().code("PLAYSTATION10").description("Giảm 10% cho đơn từ 2 triệu")
                    .discountType(Coupon.DiscountType.PERCENT).value(new BigDecimal("10"))
                    .minimumOrder(new BigDecimal("2000000")).maximumDiscount(new BigDecimal("1000000"))
                    .startsAt(now.minusSeconds(86400)).endsAt(now.plusSeconds(86400L * 365))
                    .usageLimit(1000).usedCount(0).active(true).build());
            coupons.save(Coupon.builder().code("GAME200").description("Giảm 200.000đ cho đơn từ 1 triệu")
                    .discountType(Coupon.DiscountType.FIXED).value(new BigDecimal("200000"))
                    .minimumOrder(new BigDecimal("1000000")).maximumDiscount(new BigDecimal("200000"))
                    .startsAt(now.minusSeconds(86400)).endsAt(now.plusSeconds(86400L * 180))
                    .usageLimit(500).usedCount(0).active(true).build());
        }
        if (campaigns.count() == 0) {
            List<String> consoleIds = products.findBySlug("playstation-5-slim")
                    .map(product -> List.of(product.getId())).orElse(List.of());
            List<String> gameIds = products.findBySlug("astro-bot-ps5")
                    .map(product -> List.of(product.getId())).orElse(List.of());
            Instant now = Instant.now();
            campaigns.save(MarketingCampaign.builder().name("Flash Sale cuối tuần")
                    .type(MarketingCampaign.CampaignType.FLASH_SALE).productIds(consoleIds)
                    .discountPercent(new BigDecimal("8")).badge("FLASH SALE")
                    .startsAt(now.minusSeconds(3600)).endsAt(now.plusSeconds(86400L * 2))
                    .active(true).createdAt(now).updatedAt(now).build());
            campaigns.save(MarketingCampaign.builder().name("Game mới về")
                    .type(MarketingCampaign.CampaignType.NEW_ARRIVAL).productIds(gameIds)
                    .badge("NEW").startsAt(now).endsAt(now.plusSeconds(86400L * 30))
                    .active(true).createdAt(now).updatedAt(now).build());
            campaigns.save(MarketingCampaign.builder().name("Voucher PLAYSTATION10")
                    .type(MarketingCampaign.CampaignType.VOUCHER).voucherCode("PLAYSTATION10")
                    .badge("VOUCHER").startsAt(now).endsAt(now.plusSeconds(86400L * 365))
                    .active(true).createdAt(now).updatedAt(now).build());
        }
        if (affiliates.count() == 0) {
            products.findBySlug("playstation-5-slim").ifPresent(product -> affiliates.save(
                    AffiliateProgram.builder().productId(product.getId()).productName(product.getName())
                            .kocName("KOC PlayStation System").kocCode("PSKOC")
                            .commissionRate(new BigDecimal("4.5")).totalClicks(1280).totalOrders(34)
                            .totalCommission(new BigDecimal("21450000")).active(true)
                            .createdAt(Instant.now()).updatedAt(Instant.now()).build()));
        }
        if (suppliers.count() == 0) {
            suppliers.save(Supplier.builder().code("SONY-VN").name("Sony Electronics Việt Nam")
                    .contactName("Phòng phân phối PlayStation").email("distribution@playstationsystem.demo")
                    .phone("028 7300 0001").address("TP. Hồ Chí Minh").active(true)
                    .createdAt(Instant.now()).updatedAt(Instant.now()).build());
        }
        if (serials.count() == 0) {
            for (int index = 1; index <= 12; index++) {
                boolean soldDemo = index == 1;
                serials.save(SerialNumber.builder().serialNumber(String.format("PS5S-VN-2026-%04d", index))
                        .sku("PS5-SLIM-STD-1TB-ASIA").warehouseCode(InventoryService.MAIN_WAREHOUSE)
                        .status(soldDemo ? SerialNumber.SerialStatus.WARRANTY : SerialNumber.SerialStatus.AVAILABLE)
                        .orderCode(soldDemo ? "PS260902100501" : null)
                        .warrantyUntil(soldDemo ? Instant.now().plusSeconds(86400L * 300) : null)
                        .createdAt(Instant.now()).updatedAt(Instant.now()).build());
            }
            for (int index = 1; index <= 7; index++) {
                serials.save(SerialNumber.builder().serialNumber(String.format("PS5D-VN-2026-%04d", index))
                        .sku("PS5-SLIM-DIGI-1TB-ASIA").warehouseCode(InventoryService.MAIN_WAREHOUSE)
                        .status(SerialNumber.SerialStatus.AVAILABLE).createdAt(Instant.now()).updatedAt(Instant.now()).build());
            }
        }
        if (reviews.count() == 0) {
            products.findBySlugAndActiveTrue("playstation-5-slim").ifPresent(product -> {
                reviews.save(Review.builder().productId(product.getId()).customerName("Minh Khang")
                        .email("khang@example.com").rating(5).title("Máy đẹp, giao rất nhanh")
                        .comment("Đóng gói chắc chắn, kiểm tra serial rõ ràng và tư vấn nhiệt tình.")
                        .verifiedPurchase(true).approved(true).createdAt(Instant.now().minusSeconds(86400L * 8)).build());
                reviews.save(Review.builder().productId(product.getId()).customerName("Thu Hà")
                        .email("ha@example.com").rating(4).title("Trải nghiệm tốt")
                        .comment("Máy chạy êm, tay cầm phản hồi tốt. Mình hài lòng với dịch vụ bảo hành.")
                        .verifiedPurchase(true).approved(true).createdAt(Instant.now().minusSeconds(86400L * 3)).build());
            });
        }
        if (claims.count() == 0) {
            claims.save(WarrantyClaim.builder().code("WR260901DEMO").serialNumber("PS5S-VN-2026-0001")
                    .orderCode("PS260902100501").customerName("Nguyễn Minh Anh").email("customer@playstationsystem.vn")
                    .phone("0901234567").issueDescription("Tay cầm mất kết nối ngẫu nhiên")
                    .status(WarrantyClaim.ClaimStatus.INSPECTING).technicianNote("Đang kiểm tra kết nối Bluetooth")
                    .createdAt(Instant.now().minusSeconds(86400L * 2)).updatedAt(Instant.now()).build());
        }
        if (tickets.count() == 0) {
            tickets.save(SupportTicket.builder().code("SP260902DEMO").category("ORDER")
                    .subject("Cần thay đổi thời gian giao hàng").message("Nhờ cửa hàng giao sau 18:00.")
                    .email("customer@playstationsystem.vn").phone("0901234567").priority(SupportTicket.TicketPriority.HIGH)
                    .status(SupportTicket.TicketStatus.IN_PROGRESS).assignedTo("CSKH-01")
                    .createdAt(Instant.now().minusSeconds(86400)).updatedAt(Instant.now()).build());
        }
    }

    private void seed(String slug, String name, String category, String description, String imageUrl,
                      boolean featured, String sku, String variantName, String edition, String region,
                      String storage, String price, String compareAtPrice, int stock, int threshold, boolean serialTracked) {
        var existing = products.findBySlug(slug);
        if (existing.isPresent()) {
            Product product = existing.get();
            boolean missingGallery = product.getImageUrls() == null || product.getImageUrls().isEmpty();
            boolean placeholderGallery = !missingGallery && product.getImageUrls().stream()
                    .allMatch(this::isPlaceholderImage);
            if (missingGallery || placeholderGallery) {
                String currentImage = product.getImageUrl() == null || product.getImageUrl().isBlank()
                        || isPlaceholderImage(product.getImageUrl()) ? imageUrl : product.getImageUrl();
                product.setImageUrl(currentImage);
                product.setImageUrls(List.of(currentImage));
                product.setMainImageIndex(0);
                products.save(product);
            }
            return;
        }
        Product product = products.save(Product.builder().slug(slug).name(name).category(category)
                .description(description).imageUrl(imageUrl).imageUrls(List.of(imageUrl)).mainImageIndex(0)
                .featured(featured).active(true).createdAt(Instant.now()).build());
        variants.save(ProductVariant.builder().productId(product.getId()).sku(sku).name(variantName)
                .edition(edition).region(region).storage(storage).price(new BigDecimal(price))
                .compareAtPrice(new BigDecimal(compareAtPrice)).lowStockThreshold(threshold)
                .serialTracked(serialTracked).build());
        inventory.save(Inventory.builder().sku(sku).warehouseCode(InventoryService.MAIN_WAREHOUSE)
                .quantityOnHand(stock).quantityReserved(0).updatedAt(Instant.now()).build());
    }

    private boolean isPlaceholderImage(String imageUrl) {
        return imageUrl != null && imageUrl.startsWith("/products/") && imageUrl.endsWith(".svg");
    }
}
