package com.playstationsystem.store.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.MarketingCampaign;

public interface MarketingCampaignRepository extends MongoRepository<MarketingCampaign, String> {
    List<MarketingCampaign> findAllByOrderByUpdatedAtDesc();
}
