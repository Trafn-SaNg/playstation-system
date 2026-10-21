package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ProfileUpdateRequest;
import static com.playstationsystem.store.dto.ApiDtos.UserView;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.service.AfterSalesService;
import com.playstationsystem.store.service.CustomerService;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {
    private final CustomerService customers;
    private final AfterSalesService afterSales;

    public CustomerController(CustomerService customers, AfterSalesService afterSales) {
        this.customers = customers; this.afterSales = afterSales;
    }

    @GetMapping("/profile")
    public UserView profile(@AuthenticationPrincipal Jwt jwt) { return customers.profile(jwt.getSubject()); }

    @PatchMapping("/profile")
    public UserView update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileUpdateRequest request) {
        return customers.update(jwt.getSubject(), request);
    }

    @GetMapping("/orders")
    public List<Order> orders(@AuthenticationPrincipal Jwt jwt) { return customers.orders(jwt.getSubject()); }

    @GetMapping("/warranty-claims")
    public List<WarrantyClaim> claims(@AuthenticationPrincipal Jwt jwt) {
        return afterSales.customerClaims(jwt.getSubject());
    }

    @GetMapping("/support-tickets")
    public List<SupportTicket> tickets(@AuthenticationPrincipal Jwt jwt) {
        return afterSales.customerTickets(jwt.getSubject());
    }
}
