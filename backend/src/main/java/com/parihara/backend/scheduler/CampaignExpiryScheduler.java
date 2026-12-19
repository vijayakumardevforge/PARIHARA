package com.parihara.backend.scheduler;

import com.parihara.backend.service.CampaignService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class CampaignExpiryScheduler {

    private final CampaignService campaignService;

    public CampaignExpiryScheduler(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @Scheduled(cron = "${parihara.scheduler.expiry-cron:0 0 * * * *}")
    public void runExpiryCheck() {
        campaignService.expireOverdueCampaigns();
    }
}
