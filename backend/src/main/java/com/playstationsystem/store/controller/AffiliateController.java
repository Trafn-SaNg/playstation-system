package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.AffiliateQuoteView;

import java.math.BigDecimal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.AffiliateService;

@RestController
@RequestMapping("/api/affiliates")
public class AffiliateController {
    private final AffiliateService affiliateService;

    public AffiliateController(AffiliateService affiliateService) {
        this.affiliateService = affiliateService;
    }

    @GetMapping("/products/{productId}/quote")
    public AffiliateQuoteView quote(@PathVariable String productId,
                                    @RequestParam(required = false) BigDecimal price,
                                    @RequestParam(required = false) String kocCode) {
        return affiliateService.quote(productId, price, kocCode);
    }
}
