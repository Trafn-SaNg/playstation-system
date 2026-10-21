package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.SupportTicketStatusRequest;
import static com.playstationsystem.store.dto.ApiDtos.UserView;
import static com.playstationsystem.store.dto.ApiDtos.WarrantyClaimStatusRequest;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.service.AfterSalesService;
import com.playstationsystem.store.service.CustomerService;

@RestController
@RequestMapping("/api/admin/customer-care")
public class AdminCustomerCareController {
    private final CustomerService customers;
    private final AfterSalesService afterSales;

    public AdminCustomerCareController(CustomerService customers, AfterSalesService afterSales) {
        this.customers = customers; this.afterSales = afterSales;
    }

    @GetMapping("/customers")
    public List<UserView> customers() { return customers.customers(); }

    @GetMapping("/warranty-claims")
    public List<WarrantyClaim> claims() { return afterSales.claims(); }

    @PatchMapping("/warranty-claims/{id}")
    public WarrantyClaim updateClaim(@PathVariable String id,
                                     @Valid @RequestBody WarrantyClaimStatusRequest request) {
        return afterSales.updateClaim(id, request);
    }

    @GetMapping("/support-tickets")
    public List<SupportTicket> tickets() { return afterSales.tickets(); }

    @PatchMapping("/support-tickets/{id}")
    public SupportTicket updateTicket(@PathVariable String id,
                                      @Valid @RequestBody SupportTicketStatusRequest request) {
        return afterSales.updateTicket(id, request);
    }
}
