package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.MarketingCampaignRequest;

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
import com.playstationsystem.store.model.MarketingCampaign;
import com.playstationsystem.store.service.MarketingService;

@RestController
@RequestMapping("/api/admin/marketing/campaigns")
public class AdminMarketingController {
    private final MarketingService marketingService;

    public AdminMarketingController(MarketingService marketingService) {
        this.marketingService = marketingService;
    }

    @GetMapping
    public List<MarketingCampaign> findAll() { return marketingService.findAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MarketingCampaign create(@Valid @RequestBody MarketingCampaignRequest request) {
        return marketingService.save(null, request);
    }

    @PutMapping("/{id}")
    public MarketingCampaign update(@PathVariable String id,
                                    @Valid @RequestBody MarketingCampaignRequest request) {
        return marketingService.save(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@PathVariable String id) { marketingService.archive(id); }
}
