package com.parihara.backend.dto;

import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.DocumentType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CampaignDtos {

    private CampaignDtos() {}

    public record CampaignCreateRequest(
            @NotNull Long categoryId,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 250) String purpose,
            @NotBlank String description,
            @NotNull @DecimalMin("1.00") BigDecimal targetAmount,
            @NotNull @Future LocalDate deadline,
            boolean consentShareDetails,
            @Size(max = 30) String contactPhone,
            @Email @Size(max = 180) String contactEmail,
            @Size(max = 150) String bankAccountHolder,
            @Size(max = 50) String bankAccountNumber,
            @Size(max = 20) String bankIfsc,
            @Size(max = 150) String bankName,
            @Size(max = 100) String upiId,
            Boolean publicShareEnabled
    ) {
        public CampaignCreateRequest(
                Long categoryId, String title, String purpose, String description,
                BigDecimal targetAmount, LocalDate deadline, boolean consentShareDetails,
                String contactPhone, String contactEmail, String bankAccountHolder,
                String bankAccountNumber, String bankIfsc, String bankName, String upiId
        ) {
            this(categoryId, title, purpose, description, targetAmount, deadline, consentShareDetails,
                    contactPhone, contactEmail, bankAccountHolder, bankAccountNumber, bankIfsc, bankName, upiId, Boolean.FALSE);
        }
    }

    public record CampaignUpdateRequest(
            @NotNull Long categoryId,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 250) String purpose,
            @NotBlank String description,
            @NotNull @DecimalMin("1.00") BigDecimal targetAmount,
            @NotNull @Future LocalDate deadline,
            boolean consentShareDetails,
            @Size(max = 30) String contactPhone,
            @Email @Size(max = 180) String contactEmail,
            @Size(max = 150) String bankAccountHolder,
            @Size(max = 50) String bankAccountNumber,
            @Size(max = 20) String bankIfsc,
            @Size(max = 150) String bankName,
            @Size(max = 100) String upiId,
            Boolean publicShareEnabled
    ) {
        public CampaignUpdateRequest(
                Long categoryId, String title, String purpose, String description,
                BigDecimal targetAmount, LocalDate deadline, boolean consentShareDetails,
                String contactPhone, String contactEmail, String bankAccountHolder,
                String bankAccountNumber, String bankIfsc, String bankName, String upiId
        ) {
            this(categoryId, title, purpose, description, targetAmount, deadline, consentShareDetails,
                    contactPhone, contactEmail, bankAccountHolder, bankAccountNumber, bankIfsc, bankName, upiId, null);
        }
    }

    public record ConsentRequest(boolean consentShareDetails) {}

    public record PublicShareRequest(boolean publicShareEnabled) {}

    public enum AdminDecisionAction {
        APPROVE,
        REQUEST_CHANGES,
        REJECT,
        SUSPEND,
        RESUME
    }

    public record AdminDecisionRequest(
            @NotNull AdminDecisionAction action,
            @Size(max = 1000) String remarks,
            Boolean autoActivate
    ) {}

    public record ConsentedSupportDetailsResponse(
            String contactPhone,
            String contactEmail,
            String bankAccountHolder,
            String bankAccountNumber,
            String bankIfsc,
            String bankName,
            String upiId,
            Long upiQrDocId,
            String notice
    ) {}

    public record DocumentMetadataResponse(
            Long id,
            DocumentType docType,
            String fileName,
            String contentType,
            Long fileSize,
            Instant uploadedAt
    ) {}

    public record CampaignSummaryResponse(
            Long id,
            String uniqueRef,
            Long categoryId,
            String categoryName,
            String recipientName,
            String title,
            String purpose,
            BigDecimal targetAmount,
            BigDecimal reportedReceivedAmount,
            BigDecimal remainingAmount,
            LocalDate deadline,
            CampaignStatus status,
            boolean verified,
            boolean publicShareEnabled,
            long supporterCount,
            Instant createdAt,
            Long imageDocId
    ) {}

    public record CampaignDetailResponse(
            Long id,
            String uniqueRef,
            Long recipientId,
            String recipientName,
            Long categoryId,
            String categoryName,
            String title,
            String purpose,
            String description,
            BigDecimal targetAmount,
            BigDecimal reportedReceivedAmount,
            BigDecimal remainingAmount,
            LocalDate deadline,
            CampaignStatus status,
            boolean verified,
            boolean consentShareDetails,
            boolean publicShareEnabled,
            long supporterCount,
            String adminRemarks,
            ConsentedSupportDetailsResponse directSupportDetails,
            String directSupportDisclaimer,
            List<DocumentMetadataResponse> documents,
            List<String> fraudWarnings,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
