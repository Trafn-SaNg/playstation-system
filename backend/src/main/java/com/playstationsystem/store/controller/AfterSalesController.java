package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.SupportTicketCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.WarrantyClaimCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.WarrantyLookupView;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.service.AfterSalesService;

@RestController
public class AfterSalesController {
    private final AfterSalesService afterSales;

    public AfterSalesController(AfterSalesService afterSales) { this.afterSales = afterSales; }

    @GetMapping("/api/warranty/{serialNumber}")
    public WarrantyLookupView lookupWarranty(@PathVariable String serialNumber) {
        SerialNumber serial = afterSales.lookupWarranty(serialNumber);
        return new WarrantyLookupView(serial.getSerialNumber(), serial.getSku(),
                serial.getStatus().name(), serial.getWarrantyUntil());
    }

    @PostMapping("/api/warranty/claims")
    @ResponseStatus(HttpStatus.CREATED)
    public WarrantyClaim createClaim(@Valid @RequestBody WarrantyClaimCreateRequest request,
                                     @AuthenticationPrincipal Jwt jwt) {
        return afterSales.createClaim(request, jwt == null ? null : jwt.getSubject());
    }

    @PostMapping("/api/support/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public SupportTicket createTicket(@Valid @RequestBody SupportTicketCreateRequest request,
                                      @AuthenticationPrincipal Jwt jwt) {
        return afterSales.createTicket(request, jwt == null ? null : jwt.getSubject());
    }

    @GetMapping("/api/support/tickets/{code}")
    public SupportTicket lookupTicket(@PathVariable String code, @RequestParam String email) {
        return afterSales.lookupTicket(code, email);
    }
}
