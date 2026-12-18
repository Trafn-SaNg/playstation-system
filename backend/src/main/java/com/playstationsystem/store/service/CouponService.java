package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.CouponValidationResponse;
import static com.playstationsystem.store.dto.ApiDtos.CouponView;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Coupon;
import com.playstationsystem.store.repository.CouponRepository;

@Service
public class CouponService {
    private final CouponRepository coupons;
    private final MongoTemplate mongo;

    public CouponService(CouponRepository coupons, MongoTemplate mongo) {
        this.coupons = coupons;
        this.mongo = mongo;
    }

    public CouponValidationResponse validate(String code, BigDecimal subtotal) {
        Coupon coupon = find(code);
        return quote(coupon, subtotal);
    }

    /**
     * Atomically consumes one coupon use. Validation responses shown in the UI are previews only;
     * checkout always calls this method again so two concurrent orders cannot exceed usageLimit.
     */
    public CouponValidationResponse consume(String code, BigDecimal subtotal) {
        String normalized = normalize(code);
        for (int attempt = 0; attempt < 5; attempt++) {
            Coupon coupon = find(normalized);
            CouponValidationResponse quote = quote(coupon, subtotal);
            Query compareAndSet = Query.query(Criteria.where("_id").is(coupon.getId())
                    .and("usedCount").is(coupon.getUsedCount()));
            Coupon updated = mongo.findAndModify(compareAndSet, new Update().inc("usedCount", 1),
                    FindAndModifyOptions.options().returnNew(true), Coupon.class);
            if (updated != null) return quote;
        }
        throw new BusinessException(HttpStatus.CONFLICT,
                "Mã ưu đãi vừa được sử dụng bởi đơn khác, vui lòng thử lại");
    }

    public void release(String code) {
        if (code == null || code.isBlank()) return;
        Query query = Query.query(Criteria.where("code")
                .regex("^" + Pattern.quote(code.trim()) + "$", "i")
                .and("usedCount").gt(0));
        mongo.findAndModify(query, new Update().inc("usedCount", -1), Coupon.class);
    }

    private Coupon find(String code) {
        return coupons.findByCodeIgnoreCase(normalize(code))
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Mã ưu đãi không tồn tại"));
    }

    private CouponValidationResponse quote(Coupon coupon, BigDecimal subtotal) {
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

    private String normalize(String code) {
        if (code == null || code.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Mã ưu đãi không được để trống");
        }
        return code.trim();
    }
}
