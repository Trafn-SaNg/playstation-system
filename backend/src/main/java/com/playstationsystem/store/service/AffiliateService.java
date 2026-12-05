package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.AffiliateProgramRequest;
import static com.playstationsystem.store.dto.ApiDtos.AffiliateQuoteView;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.AffiliateProgram;
import com.playstationsystem.store.model.Product;
import com.playstationsystem.store.repository.AffiliateProgramRepository;
import com.playstationsystem.store.repository.ProductRepository;
import com.playstationsystem.store.repository.ProductVariantRepository;

@Service
public class AffiliateService {
    private final AffiliateProgramRepository programs;
    private final ProductRepository products;
    private final ProductVariantRepository variants;

    public AffiliateService(AffiliateProgramRepository programs, ProductRepository products,
                            ProductVariantRepository variants) {
        this.programs = programs;
        this.products = products;
        this.variants = variants;
    }

    public List<AffiliateProgram> findAll() {
        return programs.findAllByOrderByUpdatedAtDesc();
    }

    public AffiliateProgram save(String id, AffiliateProgramRequest request) {
        Product product = products.findById(request.productId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm tiếp thị liên kết"));
        AffiliateProgram program = id == null ? new AffiliateProgram() : programs.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu hình affiliate"));
        programs.findByProductIdAndKocCodeIgnoreCase(product.getId(), request.kocCode().trim())
                .filter(existing -> id == null || !Objects.equals(existing.getId(), id))
                .ifPresent(existing -> {
                    throw new BusinessException(HttpStatus.CONFLICT, "KOC đã có cấu hình cho sản phẩm này");
                });
        Instant now = Instant.now();
        program.setProductId(product.getId());
        program.setProductName(product.getName());
        program.setKocName(request.kocName().trim());
        program.setKocCode(request.kocCode().trim().toUpperCase());
        program.setCommissionRate(request.commissionRate());
        program.setActive(request.active());
        if (program.getTotalCommission() == null) program.setTotalCommission(BigDecimal.ZERO);
        if (program.getCreatedAt() == null) program.setCreatedAt(now);
        program.setUpdatedAt(now);
        return programs.save(program);
    }

    public void archive(String id) {
        AffiliateProgram program = programs.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu hình affiliate"));
        program.setActive(false);
        program.setUpdatedAt(Instant.now());
        programs.save(program);
    }

    public AffiliateQuoteView quote(String productId, BigDecimal requestedPrice, String kocCode) {
        Product product = products.findById(productId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
        List<AffiliateProgram> eligible = programs.findByProductIdAndActiveTrue(productId).stream()
                .filter(program -> kocCode == null || kocCode.isBlank()
                        || program.getKocCode().equalsIgnoreCase(kocCode.trim()))
                .toList();
        AffiliateProgram selected = eligible.stream()
                .max(Comparator.comparing(AffiliateProgram::getCommissionRate)).orElse(null);
        BigDecimal price = requestedPrice;
        if (price == null) {
            price = variants.findByProductId(productId).stream().filter(variant -> !variant.isArchived())
                    .map(variant -> variant.getPrice()).filter(Objects::nonNull).findFirst().orElse(BigDecimal.ZERO);
        }
        if (price.signum() < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Giá dùng tính hoa hồng không hợp lệ");
        }
        BigDecimal rate = selected == null ? BigDecimal.ZERO : selected.getCommissionRate();
        BigDecimal estimated = price.multiply(rate).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP);
        return new AffiliateQuoteView(product.getId(), selected != null, rate, estimated, "VND");
    }
}
