package com.parihara.backend.dto;

import com.parihara.backend.entity.enums.AccountStatus;
import com.parihara.backend.entity.enums.ComplaintStatus;
import com.parihara.backend.entity.enums.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class GovernanceDtos {

    private GovernanceDtos() {}

    public record ComplaintRequest(
            @NotBlank @Size(max = 150) String reason,
            @NotBlank @Size(max = 2000) String details
    ) {}

    public record ComplaintResolveRequest(
            @NotNull ComplaintStatus status,
            @Size(max = 1000) String adminNotes,
            Boolean suspendCampaign
    ) {}

    public record ComplaintResponse(
            Long id,
            Long campaignId,
            String campaignRef,
            String campaignTitle,
            Long reporterId,
            String reason,
            String details,
            ComplaintStatus status,
            String adminNotes,
            Instant createdAt,
            Instant resolvedAt
    ) {}

    public record NotificationResponse(
            Long id,
            NotificationType type,
            String title,
            String message,
            Long referenceId,
            boolean read,
            Instant createdAt
    ) {}

    public record NotificationPageResponse(
            long unreadCount,
            List<NotificationResponse> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record AuditLogResponse(
            Long id,
            Long actorId,
            String entityType,
            Long entityId,
            String action,
            String previousState,
            String newState,
            String remarks,
            Instant createdAt
    ) {}

    public record AdminStatsResponse(
            long totalUsers,
            long totalCampaigns,
            Map<String, Long> campaignsByStatus,
            BigDecimal totalActiveTargetAmount,
            BigDecimal totalReportedReceivedAmount,
            long openComplaints,
            long totalDonors,
            long totalRecipients
    ) {}

    public record AccountStatusUpdateRequest(
            @NotNull AccountStatus accountStatus
    ) {}
}
