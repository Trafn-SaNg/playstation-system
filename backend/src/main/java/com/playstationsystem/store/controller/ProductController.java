package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ProductView;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.service.ProductService;

@RestController
@RequestMapping("/api/products")
public class ProductController {
    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<ProductView> findAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category) {
        return productService.findAll(search, category);
    }

    @GetMapping("/{slug}")
    public ProductView findBySlug(@PathVariable String slug) {
        return productService.findBySlug(slug);
    }
}
