package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.AffiliateProgramRequest;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.AffiliateProgram;
import com.playstationsystem.store.service.AffiliateService;

@RestController
@RequestMapping("/api/admin/affiliates")
public class AdminAffiliateController {
    private final AffiliateService affiliateService;

    public AdminAffiliateController(AffiliateService affiliateService) {
        this.affiliateService = affiliateService;
    }

    @GetMapping
    public List<AffiliateProgram> findAll() { return affiliateService.findAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AffiliateProgram create(@Valid @RequestBody AffiliateProgramRequest request) {
        return affiliateService.save(null, request);
    }

    @PutMapping("/{id}")
    public AffiliateProgram update(@PathVariable String id,
                                   @Valid @RequestBody AffiliateProgramRequest request) {
        return affiliateService.save(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@PathVariable String id) { affiliateService.archive(id); }
}
