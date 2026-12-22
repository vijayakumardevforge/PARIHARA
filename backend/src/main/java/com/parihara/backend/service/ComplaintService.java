package com.parihara.backend.service;

import com.parihara.backend.dto.GovernanceDtos.ComplaintRequest;
import com.parihara.backend.dto.GovernanceDtos.ComplaintResolveRequest;
import com.parihara.backend.dto.GovernanceDtos.ComplaintResponse;
import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.Complaint;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.ComplaintStatus;
import com.parihara.backend.entity.enums.NotificationType;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.CampaignRepository;
import com.parihara.backend.repository.ComplaintRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final CampaignRepository campaignRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            CampaignRepository campaignRepository,
            AuditService auditService,
            NotificationService notificationService
    ) {
        this.complaintRepository = complaintRepository;
        this.campaignRepository = campaignRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ComplaintResponse submitComplaint(User reporter, Long campaignId, ComplaintRequest req) {
        Campaign c = campaignRepository.findById(campaignId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        if (c.getStatus() != CampaignStatus.ACTIVE
                && c.getStatus() != CampaignStatus.COMPLETED
                && c.getStatus() != CampaignStatus.EXPIRED) {
            throw new BadRequestException("Complaints can only be submitted for publicly visible campaigns");
        }
        if (c.getRecipient().getId().equals(reporter.getId())) {
            throw new BadRequestException("Cannot report your own campaign");
        }

        Complaint comp = new Complaint();
        comp.setCampaign(c);
        comp.setReporter(reporter);
        comp.setReason(req.reason().trim());
        comp.setDetails(req.details().trim());
        comp.setStatus(ComplaintStatus.OPEN);
        Complaint saved = complaintRepository.save(comp);

        auditService.record(reporter.getId(), "COMPLAINT", saved.getId(), "SUBMIT",
                null, ComplaintStatus.OPEN.name(), "Campaign " + c.getUniqueRef() + ": " + saved.getReason());
        notificationService.notifyAdmins(
                NotificationType.COMPLAINT_SUBMITTED,
                "New Campaign Complaint",
                "Complaint filed for " + c.getUniqueRef() + " (" + saved.getReason() + ").",
                saved.getId()
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<ComplaintResponse> listForAdmin(User admin, ComplaintStatus status, int page, int size) {
        if (!admin.hasRole(RoleName.ADMIN)) {
            throw new ForbiddenOperationException("ADMIN role required");
        }
        Page<Complaint> result = status != null
                ? complaintRepository.findByStatusOrderByCreatedAtDesc(status, PageRequest.of(page, size))
                : complaintRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        return result.map(this::toResponse);
    }

    @Transactional
    public ComplaintResponse resolveComplaint(User admin, Long complaintId, ComplaintResolveRequest req) {
        if (!admin.hasRole(RoleName.ADMIN)) {
            throw new ForbiddenOperationException("ADMIN role required");
        }
        Complaint comp = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found"));

        ComplaintStatus prev = comp.getStatus();
        comp.setStatus(req.status());
        comp.setAdminNotes(req.adminNotes() != null ? req.adminNotes().trim() : null);
        if (req.status() == ComplaintStatus.RESOLVED || req.status() == ComplaintStatus.DISMISSED) {
            comp.setResolvedAt(Instant.now());
        }
        Complaint saved = complaintRepository.save(comp);

        if (Boolean.TRUE.equals(req.suspendCampaign())) {
            Campaign c = comp.getCampaign();
            if (c.getStatus() == CampaignStatus.ACTIVE || c.getStatus() == CampaignStatus.APPROVED) {
                String prevCamp = c.getStatus().name();
                c.setStatus(CampaignStatus.SUSPENDED);
                c.setAdminRemarks("Suspended due to complaint #" + saved.getId());
                campaignRepository.save(c);
                auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "SUSPEND_FROM_COMPLAINT",
                        prevCamp, CampaignStatus.SUSPENDED.name(), "Suspended during complaint #" + saved.getId());
                notificationService.sendToUser(
                        c.getRecipient(), NotificationType.CAMPAIGN_SUSPENDED,
                        "Campaign Suspended",
                        "Campaign " + c.getUniqueRef() + " was suspended following a complaint review.",
                        c.getId()
                );
            }
        }

        auditService.record(admin.getId(), "COMPLAINT", saved.getId(), "UPDATE_STATUS",
                prev.name(), saved.getStatus().name(), saved.getAdminNotes());
        notificationService.sendToUser(
                comp.getReporter(), NotificationType.COMPLAINT_UPDATED,
                "Complaint Status Updated",
                "Your complaint for " + comp.getCampaign().getUniqueRef() + " is now " + saved.getStatus() + ".",
                saved.getId()
        );
        return toResponse(saved);
    }

    private ComplaintResponse toResponse(Complaint comp) {
        return new ComplaintResponse(
                comp.getId(),
                comp.getCampaign().getId(),
                comp.getCampaign().getUniqueRef(),
                comp.getCampaign().getTitle(),
                comp.getReporter().getId(),
                comp.getReason(),
                comp.getDetails(),
                comp.getStatus(),
                comp.getAdminNotes(),
                comp.getCreatedAt(),
                comp.getResolvedAt()
        );
    }
}
