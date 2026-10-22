package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.CouponValidationRequest;
import static com.playstationsystem.store.dto.ApiDtos.CouponValidationResponse;
import static com.playstationsystem.store.dto.ApiDtos.CouponView;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.CouponService;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {
    private final CouponService coupons;

    public CouponController(CouponService coupons) { this.coupons = coupons; }

    @GetMapping
    public List<CouponView> available() { return coupons.available(); }

    @PostMapping("/validate")
    public CouponValidationResponse validate(@Valid @RequestBody CouponValidationRequest request) {
        return coupons.validate(request.code(), request.subtotal());
    }
}
