package com.parihara.backend.service;

import com.parihara.backend.dto.AuthDtos.UserProfileResponse;
import com.parihara.backend.dto.GovernanceDtos.AccountStatusUpdateRequest;
import com.parihara.backend.dto.GovernanceDtos.AdminStatsResponse;
import com.parihara.backend.dto.GovernanceDtos.AuditLogResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.AccountStatus;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.ComplaintStatus;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.AuditLogRepository;
import com.parihara.backend.repository.CampaignRepository;
import com.parihara.backend.repository.ComplaintRepository;
import com.parihara.backend.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminDashboardService {

    private final UserRepository userRepository;
    private final CampaignRepository campaignRepository;
    private final ComplaintRepository complaintRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuthAndUserService authAndUserService;
    private final AuditService auditService;

    public AdminDashboardService(
            UserRepository userRepository,
            CampaignRepository campaignRepository,
            ComplaintRepository complaintRepository,
            AuditLogRepository auditLogRepository,
            AuthAndUserService authAndUserService,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.campaignRepository = campaignRepository;
        this.complaintRepository = complaintRepository;
        this.auditLogRepository = auditLogRepository;
        this.authAndUserService = authAndUserService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse getPlatformStats() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (CampaignStatus st : CampaignStatus.values()) {
            byStatus.put(st.name(), campaignRepository.countByStatus(st));
        }

        List<CampaignStatus> activeCompleted = List.of(
                CampaignStatus.ACTIVE, CampaignStatus.COMPLETED, CampaignStatus.EXPIRED
        );
        BigDecimal targetTotal = campaignRepository.sumTargetAmountByStatusIn(activeCompleted);
        BigDecimal receivedTotal = campaignRepository.sumReceivedAmountByStatusIn(activeCompleted);
        long openComplaints = complaintRepository.countByStatus(ComplaintStatus.OPEN);

        return new AdminStatsResponse(
                userRepository.count(),
                campaignRepository.count(),
                byStatus,
                targetTotal,
                receivedTotal,
                openComplaints,
                userRepository.countByRole(RoleName.DONOR),
                userRepository.countByRole(RoleName.RECIPIENT)
        );
    }

    @Transactional(readOnly = true)
    public Page<UserProfileResponse> listUsers(String q, int page, int size) {
        String search = q != null ? q.trim() : "";
        return userRepository.searchUsers(search, PageRequest.of(page, size))
                .map(authAndUserService::toProfile);
    }

    @Transactional
    public UserProfileResponse updateUserStatus(Long adminId, Long targetUserId, AccountStatusUpdateRequest req) {
        if (adminId.equals(targetUserId)) {
            throw new BadRequestException("Admins cannot change their own account status");
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (target.hasRole(RoleName.ADMIN)) {
            throw new BadRequestException("Cannot change account status of an ADMIN user");
        }
        if (req.accountStatus() == AccountStatus.DELETED) {
            throw new BadRequestException("Use self-service account deletion for anonymization; set ACTIVE or DEACTIVATED here");
        }
        String prev = target.getAccountStatus().name();
        target.setAccountStatus(req.accountStatus());
        User saved = userRepository.save(target);
        auditService.record(adminId, "USER", targetUserId, "ADMIN_STATUS_CHANGE",
                prev, req.accountStatus().name(), "Admin updated account status");
        return authAndUserService.toProfile(saved);
    }

    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAuditLogs(String entityType, Long entityId, int page, int size) {
        String type = entityType != null && !entityType.isBlank() ? entityType.trim().toUpperCase() : null;
        return auditLogRepository.findFiltered(type, entityId, PageRequest.of(page, size))
                .map(a -> new AuditLogResponse(
                        a.getId(), a.getActorId(), a.getEntityType(), a.getEntityId(),
                        a.getAction(), a.getPreviousState(), a.getNewState(), a.getRemarks(), a.getCreatedAt()
                ));
    }
}
