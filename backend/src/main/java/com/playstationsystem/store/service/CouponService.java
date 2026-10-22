package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.CouponValidationResponse;
import static com.playstationsystem.store.dto.ApiDtos.CouponView;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Coupon;
import com.playstationsystem.store.repository.CouponRepository;

@Service
public class CouponService {
    private final CouponRepository coupons;

    public CouponService(CouponRepository coupons) {
        this.coupons = coupons;
    }

    public CouponValidationResponse validate(String code, BigDecimal subtotal) {
        Coupon coupon = coupons.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Mã ưu đãi không tồn tại"));
        Instant now = Instant.now();
        if (!coupon.isActive() || (coupon.getStartsAt() != null && now.isBefore(coupon.getStartsAt()))
                || (coupon.getEndsAt() != null && now.isAfter(coupon.getEndsAt()))) {
            throw new BusinessException(HttpStatus.CONFLICT, "Mã ưu đãi chưa hoặc không còn hiệu lực");
        }
        if (coupon.getUsageLimit() > 0 && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw new BusinessException(HttpStatus.CONFLICT, "Mã ưu đãi đã hết lượt sử dụng");
        }
        if (subtotal.compareTo(coupon.getMinimumOrder()) < 0) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Đơn hàng chưa đạt giá trị tối thiểu " + coupon.getMinimumOrder().toPlainString());
        }
        BigDecimal discount = coupon.getDiscountType() == Coupon.DiscountType.PERCENT
                ? subtotal.multiply(coupon.getValue()).divide(new BigDecimal("100"), 0, RoundingMode.DOWN)
                : coupon.getValue();
        if (coupon.getMaximumDiscount() != null && discount.compareTo(coupon.getMaximumDiscount()) > 0) {
            discount = coupon.getMaximumDiscount();
        }
        discount = discount.min(subtotal).max(BigDecimal.ZERO);
        return new CouponValidationResponse(coupon.getCode(), coupon.getDescription(), discount,
                subtotal.subtract(discount));
    }

    public List<CouponView> available() {
        Instant now = Instant.now();
        return coupons.findAll().stream()
                .filter(Coupon::isActive)
                .filter(coupon -> coupon.getStartsAt() == null || !now.isBefore(coupon.getStartsAt()))
                .filter(coupon -> coupon.getEndsAt() == null || !now.isAfter(coupon.getEndsAt()))
                .filter(coupon -> coupon.getUsageLimit() <= 0 || coupon.getUsedCount() < coupon.getUsageLimit())
                .sorted(Comparator.comparing(Coupon::getEndsAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(coupon -> new CouponView(coupon.getCode(), coupon.getDescription(),
                        coupon.getDiscountType().name(), coupon.getValue(), coupon.getMinimumOrder(),
                        coupon.getMaximumDiscount(), coupon.getEndsAt()))
                .toList();
    }

    public synchronized void markUsed(String code) {
        if (code == null || code.isBlank()) return;
        coupons.findByCodeIgnoreCase(code).ifPresent(coupon -> {
            coupon.setUsedCount(coupon.getUsedCount() + 1);
            coupons.save(coupon);
        });
    }
}
