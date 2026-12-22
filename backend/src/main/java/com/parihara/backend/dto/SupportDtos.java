package com.parihara.backend.dto;

import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.EnteredByRole;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class SupportDtos {

    private SupportDtos() {}

    public enum ProgressMode {
        INCREMENT,
        SET_TOTAL
    }

    public record ProgressUpdateRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            ProgressMode mode,
            @Size(max = 500) String acknowledgementNote
    ) {}

    public record DonorAcknowledgementRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            @Size(max = 500) String acknowledgementNote
    ) {}

    public record SupportUpdateResponse(
            Long id,
            String uniqueRef,
            Long campaignId,
            EnteredByRole enteredByRole,
            String supporterLabel,
            BigDecimal amount,
            String acknowledgementNote,
            boolean verified,
            Instant createdAt
    ) {}

    public record SupportedCampaignResponse(
            String supportRef,
            Long campaignId,
            String campaignRef,
            String campaignTitle,
            CampaignStatus campaignStatus,
            BigDecimal acknowledgedAmount,
            String acknowledgementNote,
            boolean verified,
            Instant acknowledgedAt
    ) {}

    public record VerifySupportClaimRequest(
            boolean confirmReceived
    ) {}

    public record VerifyClaimOutcomeResponse(
            Long supportId,
            boolean confirmed,
            boolean verified,
            BigDecimal campaignReportedReceivedAmount,
            CampaignStatus campaignStatus,
            String message
    ) {}

    public record RecipientSupportClaimResponse(
            Long id,
            String uniqueRef,
            Long campaignId,
            String campaignRef,
            String campaignTitle,
            CampaignStatus campaignStatus,
            String supporterLabel,
            BigDecimal amount,
            String acknowledgementNote,
            boolean verified,
            Instant createdAt
    ) {}
}
