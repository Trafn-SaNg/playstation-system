package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ProfileUpdateRequest;
import static com.playstationsystem.store.dto.ApiDtos.UserView;
import static com.playstationsystem.store.dto.ApiDtos.CustomerOrderReviewRequest;
import static com.playstationsystem.store.dto.ApiDtos.AdminReviewView;
import static com.playstationsystem.store.dto.ApiDtos.LoyaltySummaryView;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.service.AfterSalesService;
import com.playstationsystem.store.service.CustomerService;
import com.playstationsystem.store.service.OrderService;
import com.playstationsystem.store.service.ReviewService;
import com.playstationsystem.store.service.LoyaltyService;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {
    private final CustomerService customers;
    private final AfterSalesService afterSales;
    private final OrderService orders;
    private final ReviewService reviews;
    private final LoyaltyService loyalty;

    public CustomerController(CustomerService customers, AfterSalesService afterSales,
                              OrderService orders, ReviewService reviews, LoyaltyService loyalty) {
        this.customers = customers;
        this.afterSales = afterSales;
        this.orders = orders;
        this.reviews = reviews;
        this.loyalty = loyalty;
    }

    @GetMapping("/profile")
    public UserView profile(@AuthenticationPrincipal Jwt jwt) { return customers.profile(jwt.getSubject()); }

    @PatchMapping("/profile")
    public UserView update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileUpdateRequest request) {
        return customers.update(jwt.getSubject(), request);
    }

    @GetMapping("/orders")
    public List<Order> orders(@AuthenticationPrincipal Jwt jwt) { return customers.orders(jwt.getSubject()); }

    @GetMapping("/loyalty")
    public LoyaltySummaryView loyalty(@AuthenticationPrincipal Jwt jwt) {
        return loyalty.summary(jwt.getSubject());
    }

    @PatchMapping("/orders/{id}/cancel")
    public Order cancelOrder(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
        return orders.cancelByCustomer(id, jwt.getSubject());
    }

    @PostMapping("/orders/{id}/reviews")
    public AdminReviewView reviewOrderItem(@PathVariable String id,
                                           @AuthenticationPrincipal Jwt jwt,
                                           @Valid @RequestBody CustomerOrderReviewRequest request) {
        return reviews.createForOrder(jwt.getSubject(), id, request);
    }

    @GetMapping("/reviews")
    public List<AdminReviewView> reviews(@AuthenticationPrincipal Jwt jwt) {
        return reviews.listForCustomer(jwt.getSubject());
    }

    @GetMapping("/warranty-claims")
    public List<WarrantyClaim> claims(@AuthenticationPrincipal Jwt jwt) {
        return afterSales.customerClaims(jwt.getSubject());
    }

    @GetMapping("/support-tickets")
    public List<SupportTicket> tickets(@AuthenticationPrincipal Jwt jwt) {
        return afterSales.customerTickets(jwt.getSubject());
    }
}
