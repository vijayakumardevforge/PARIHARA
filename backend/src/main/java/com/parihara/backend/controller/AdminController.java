package com.parihara.backend.controller;

import com.parihara.backend.dto.AuthDtos.UserProfileResponse;
import com.parihara.backend.dto.CampaignDtos.AdminDecisionRequest;
import com.parihara.backend.dto.CampaignDtos.CampaignDetailResponse;
import com.parihara.backend.dto.CampaignDtos.CampaignSummaryResponse;
import com.parihara.backend.dto.GovernanceDtos.AccountStatusUpdateRequest;
import com.parihara.backend.dto.GovernanceDtos.AdminStatsResponse;
import com.parihara.backend.dto.GovernanceDtos.AuditLogResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.AdminDashboardService;
import com.parihara.backend.service.CampaignService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CampaignService campaignService;
    private final AdminDashboardService adminDashboardService;
    private final CurrentUserProvider currentUserProvider;

    public AdminController(
            CampaignService campaignService,
            AdminDashboardService adminDashboardService,
            CurrentUserProvider currentUserProvider
    ) {
        this.campaignService = campaignService;
        this.adminDashboardService = adminDashboardService;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping("/campaigns")
    public ResponseEntity<Page<CampaignSummaryResponse>> listCampaigns(
            @RequestParam(required = false) CampaignStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(campaignService.adminListCampaigns(status, page, size));
    }

    @PostMapping("/campaigns/{id}/start-review")
    public ResponseEntity<CampaignDetailResponse> startReview(@PathVariable Long id) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.adminStartReview(admin, id));
    }

    @PatchMapping("/campaigns/{id}/decision")
    public ResponseEntity<CampaignDetailResponse> decide(
            @PathVariable Long id,
            @Valid @RequestBody AdminDecisionRequest req
    ) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.adminDecide(admin, id, req));
    }

    @GetMapping("/users")
    public ResponseEntity<Page<UserProfileResponse>> listUsers(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminDashboardService.listUsers(q, page, size));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<UserProfileResponse> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody AccountStatusUpdateRequest req
    ) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(adminDashboardService.updateUserStatus(admin.getId(), id, req));
    }

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> getStats() {
        return ResponseEntity.ok(adminDashboardService.getPlatformStats());
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<Page<AuditLogResponse>> getAuditLogs(
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return ResponseEntity.ok(adminDashboardService.getAuditLogs(entityType, entityId, page, size));
    }
}
