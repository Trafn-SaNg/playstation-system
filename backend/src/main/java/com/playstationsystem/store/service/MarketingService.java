package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.MarketingCampaignRequest;

import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.MarketingCampaign;
import com.playstationsystem.store.repository.MarketingCampaignRepository;
import com.playstationsystem.store.repository.ProductRepository;

@Service
public class MarketingService {
    private final MarketingCampaignRepository campaigns;
    private final ProductRepository products;

    public MarketingService(MarketingCampaignRepository campaigns, ProductRepository products) {
        this.campaigns = campaigns;
        this.products = products;
    }

    public List<MarketingCampaign> findAll() {
        return campaigns.findAllByOrderByUpdatedAtDesc();
    }

    public MarketingCampaign save(String id, MarketingCampaignRequest request) {
        MarketingCampaign campaign = id == null ? new MarketingCampaign() : campaigns.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy chương trình marketing"));
        List<String> productIds = request.productIds() == null ? List.of() : request.productIds().stream().distinct().toList();
        if (productIds.stream().anyMatch(productId -> !products.existsById(productId))) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Chương trình chứa sản phẩm không tồn tại");
        }
        if (request.startsAt() != null && request.endsAt() != null && !request.endsAt().isAfter(request.startsAt())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Thời gian kết thúc phải sau thời gian bắt đầu");
        }
        if (request.type() == MarketingCampaign.CampaignType.VOUCHER
                && (request.voucherCode() == null || request.voucherCode().isBlank())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Khuyến mãi voucher cần mã voucher");
        }
        if ((request.type() == MarketingCampaign.CampaignType.PRODUCT_DISCOUNT
                || request.type() == MarketingCampaign.CampaignType.FLASH_SALE)
                && request.discountPercent() == null && request.discountAmount() == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Chương trình giảm giá cần mức giảm");
        }
        Instant now = Instant.now();
        campaign.setName(request.name().trim());
        campaign.setType(request.type());
        campaign.setProductIds(productIds);
        campaign.setDiscountPercent(request.discountPercent());
        campaign.setDiscountAmount(request.discountAmount());
        campaign.setVoucherCode(blankToNull(request.voucherCode()));
        campaign.setBadge(blankToNull(request.badge()));
        campaign.setStartsAt(request.startsAt());
        campaign.setEndsAt(request.endsAt());
        campaign.setActive(request.active());
        if (campaign.getCreatedAt() == null) campaign.setCreatedAt(now);
        campaign.setUpdatedAt(now);
        return campaigns.save(campaign);
    }

    public void archive(String id) {
        MarketingCampaign campaign = campaigns.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy chương trình marketing"));
        campaign.setActive(false);
        campaign.setUpdatedAt(Instant.now());
        campaigns.save(campaign);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
