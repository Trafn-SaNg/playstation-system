package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Coupon;
import com.playstationsystem.store.repository.CouponRepository;

@ExtendWith(MockitoExtension.class)
class CouponServiceTest {
    @Mock CouponRepository coupons;
    private CouponService service;
    private Coupon coupon;

    @BeforeEach
    void setup() {
        service = new CouponService(coupons);
        coupon = Coupon.builder().code("PLAYSTATION10").description("Giảm 10%")
                .discountType(Coupon.DiscountType.PERCENT).value(new BigDecimal("10"))
                .minimumOrder(new BigDecimal("2000000")).maximumDiscount(new BigDecimal("1000000"))
                .startsAt(Instant.now().minusSeconds(60)).endsAt(Instant.now().plusSeconds(3600))
                .usageLimit(100).active(true).build();
    }

    @Test
    void capsPercentageDiscount() {
        when(coupons.findByCodeIgnoreCase("PLAYSTATION10")).thenReturn(Optional.of(coupon));
        var quote = service.validate("PLAYSTATION10", new BigDecimal("20000000"));
        assertThat(quote.discount()).isEqualByComparingTo("1000000");
        assertThat(quote.payable()).isEqualByComparingTo("19000000");
    }

    @Test
    void rejectsOrderBelowMinimum() {
        when(coupons.findByCodeIgnoreCase("PLAYSTATION10")).thenReturn(Optional.of(coupon));
        assertThatThrownBy(() -> service.validate("PLAYSTATION10", new BigDecimal("1500000")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("tối thiểu");
    }

    @Test
    void listsOnlyCurrentlyAvailableCoupons() {
        Coupon expired = Coupon.builder().code("EXPIRED").description("Hết hạn")
                .discountType(Coupon.DiscountType.FIXED).value(new BigDecimal("100000"))
                .minimumOrder(BigDecimal.ZERO).endsAt(Instant.now().minusSeconds(60)).active(true).build();
        when(coupons.findAll()).thenReturn(List.of(coupon, expired));

        var available = service.available();

        assertThat(available).hasSize(1);
        assertThat(available.getFirst().code()).isEqualTo("PLAYSTATION10");
    }
}
