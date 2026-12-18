package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.CreateOrderRequest;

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
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.service.OrderService;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order create(@Valid @RequestBody CreateOrderRequest request,
                        @AuthenticationPrincipal Jwt jwt) {
        return orderService.create(request, jwt.getSubject(), jwt.getClaimAsString("name"));
    }

    @GetMapping("/{code}")
    public Order findByCode(@PathVariable String code, @RequestParam String email) {
        return orderService.findByCode(code, email);
    }
}
