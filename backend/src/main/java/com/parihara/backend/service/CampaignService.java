package com.parihara.backend.service;

import com.parihara.backend.dto.CampaignDtos.*;
import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.Category;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.DocumentType;
import com.parihara.backend.entity.enums.NotificationType;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.CampaignDocumentRepository;
import com.parihara.backend.repository.CampaignRepository;
import com.parihara.backend.repository.CategoryRepository;
import com.parihara.backend.repository.SupportUpdateRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
public class CampaignService {

    public static final String DIRECT_SUPPORT_DISCLAIMER =
            "Parihara does not handle money and cannot confirm, guarantee, reverse, or refund transfers arranged directly between donors and recipients. Verify recipient details directly before transferring funds.";

    private static final Set<CampaignStatus> PUBLIC_DISCOVERY_STATUSES = EnumSet.of(
            CampaignStatus.ACTIVE, CampaignStatus.COMPLETED, CampaignStatus.EXPIRED
    );

    private static final Set<CampaignStatus> CANCELLABLE_STATUSES = EnumSet.of(
            CampaignStatus.DRAFT, CampaignStatus.PENDING_REVIEW, CampaignStatus.UNDER_REVIEW,
            CampaignStatus.CHANGES_REQUESTED, CampaignStatus.APPROVED, CampaignStatus.ACTIVE
    );

    private final CampaignRepository campaignRepository;
    private final CategoryRepository categoryRepository;
    private final CampaignDocumentRepository documentRepository;
    private final SupportUpdateRepository supportUpdateRepository;
    private final ReferenceGenerator referenceGenerator;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public CampaignService(
            CampaignRepository campaignRepository,
            CategoryRepository categoryRepository,
            CampaignDocumentRepository documentRepository,
            SupportUpdateRepository supportUpdateRepository,
            ReferenceGenerator referenceGenerator,
            AuditService auditService,
            NotificationService notificationService
    ) {
        this.campaignRepository = campaignRepository;
        this.categoryRepository = categoryRepository;
        this.documentRepository = documentRepository;
        this.supportUpdateRepository = supportUpdateRepository;
        this.referenceGenerator = referenceGenerator;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional
    public CampaignDetailResponse createCampaign(User recipient, CampaignCreateRequest req) {
        requireRole(recipient, RoleName.RECIPIENT);
        Category category = findActiveCategory(req.categoryId());

        Campaign c = new Campaign();
        c.setUniqueRef(referenceGenerator.nextCampaignRef());
        c.setRecipient(recipient);
        c.setCategory(category);
        c.setTitle(req.title().trim());
        c.setPurpose(req.purpose().trim());
        c.setDescription(req.description().trim());
        c.setTargetAmount(req.targetAmount());
        c.setReportedReceivedAmount(BigDecimal.ZERO);
        c.setDeadline(req.deadline());
        c.setStatus(CampaignStatus.DRAFT);
        c.setConsentShareDetails(req.consentShareDetails());
        c.setContactPhone(trimOrNull(req.contactPhone()));
        c.setContactEmail(trimOrNull(req.contactEmail()));
        c.setBankAccountHolder(trimOrNull(req.bankAccountHolder()));
        c.setBankAccountNumber(trimOrNull(req.bankAccountNumber()));
        c.setBankIfsc(trimOrNull(req.bankIfsc()));
        c.setBankName(trimOrNull(req.bankName()));

        Campaign saved = campaignRepository.save(c);
        auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "CREATE_DRAFT",
                null, CampaignStatus.DRAFT.name(), "Campaign draft created: " + saved.getUniqueRef());
        return toDetailResponse(saved, recipient);
    }

    @Transactional
    public CampaignDetailResponse updateCampaign(User recipient, Long campaignId, CampaignUpdateRequest req) {
        Campaign c = findCampaignOrThrow(campaignId);
        requireOwner(c, recipient);

        CampaignStatus current = c.getStatus();
        if (current != CampaignStatus.DRAFT && current != CampaignStatus.CHANGES_REQUESTED
                && current != CampaignStatus.APPROVED && current != CampaignStatus.ACTIVE) {
            throw new BadRequestException("Campaign cannot be edited in status: " + current);
        }

        Category category = findActiveCategory(req.categoryId());

        boolean majorChange = !Objects.equals(c.getCategory().getId(), category.getId())
                || !Objects.equals(c.getPurpose(), req.purpose().trim())
                || c.getTargetAmount().compareTo(req.targetAmount()) != 0
                || !Objects.equals(c.getDeadline(), req.deadline())
                || !Objects.equals(c.getContactPhone(), trimOrNull(req.contactPhone()))
                || !Objects.equals(c.getContactEmail(), trimOrNull(req.contactEmail()))
                || !Objects.equals(c.getBankAccountHolder(), trimOrNull(req.bankAccountHolder()))
                || !Objects.equals(c.getBankAccountNumber(), trimOrNull(req.bankAccountNumber()))
                || !Objects.equals(c.getBankIfsc(), trimOrNull(req.bankIfsc()))
                || !Objects.equals(c.getBankName(), trimOrNull(req.bankName()));

        c.setCategory(category);
        c.setTitle(req.title().trim());
        c.setPurpose(req.purpose().trim());
        c.setDescription(req.description().trim());
        c.setTargetAmount(req.targetAmount());
        c.setDeadline(req.deadline());
        c.setConsentShareDetails(req.consentShareDetails());
        c.setContactPhone(trimOrNull(req.contactPhone()));
        c.setContactEmail(trimOrNull(req.contactEmail()));
        c.setBankAccountHolder(trimOrNull(req.bankAccountHolder()));
        c.setBankAccountNumber(trimOrNull(req.bankAccountNumber()));
        c.setBankIfsc(trimOrNull(req.bankIfsc()));
        c.setBankName(trimOrNull(req.bankName()));

        if ((current == CampaignStatus.APPROVED || current == CampaignStatus.ACTIVE) && majorChange) {
            c.setStatus(CampaignStatus.PENDING_REVIEW);
            Campaign saved = campaignRepository.save(c);
            auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "MAJOR_EDIT_REREVIEW",
                    current.name(), CampaignStatus.PENDING_REVIEW.name(),
                    "Major edit to approved/active campaign; hidden pending admin re-review");
            notificationService.notifyAdmins(
                    NotificationType.CAMPAIGN_SUBMITTED,
                    "Campaign Re-Review Required",
                    "Approved campaign " + saved.getUniqueRef() + " had major edits and requires re-review.",
                    saved.getId()
            );
            return toDetailResponse(saved, recipient);
        }

        Campaign saved = campaignRepository.save(c);
        auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "UPDATE",
                current.name(), saved.getStatus().name(), "Campaign details updated");
        return toDetailResponse(saved, recipient);
    }

    @Transactional
    public CampaignDetailResponse submitForReview(User recipient, Long campaignId) {
        Campaign c = findCampaignOrThrow(campaignId);
        requireOwner(c, recipient);

        if (c.getStatus() != CampaignStatus.DRAFT && c.getStatus() != CampaignStatus.CHANGES_REQUESTED) {
            throw new BadRequestException("Only DRAFT or CHANGES_REQUESTED campaigns can be submitted");
        }
        if (c.getDeadline().isBefore(LocalDate.now())) {
            throw new BadRequestException("Deadline must be today or in the future before submission");
        }

        String prev = c.getStatus().name();
        c.setStatus(CampaignStatus.PENDING_REVIEW);
        Campaign saved = campaignRepository.save(c);

        auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "SUBMIT",
                prev, CampaignStatus.PENDING_REVIEW.name(), "Submitted for admin verification");
        notificationService.notifyAdmins(
                NotificationType.CAMPAIGN_SUBMITTED,
                "New Campaign Pending Review",
                "Campaign " + saved.getUniqueRef() + " (" + saved.getTitle() + ") is ready for verification.",
                saved.getId()
        );
        return toDetailResponse(saved, recipient);
    }

    @Transactional
    public CampaignDetailResponse publishApprovedCampaign(User recipient, Long campaignId) {
        Campaign c = findCampaignOrThrow(campaignId);
        requireOwner(c, recipient);
        if (c.getStatus() != CampaignStatus.APPROVED) {
            throw new BadRequestException("Only APPROVED campaigns can be published to ACTIVE");
        }
        c.setStatus(CampaignStatus.ACTIVE);
        Campaign saved = campaignRepository.save(c);
        auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "PUBLISH",
                CampaignStatus.APPROVED.name(), CampaignStatus.ACTIVE.name(), "Recipient published approved campaign");
        return toDetailResponse(saved, recipient);
    }

    @Transactional
    public CampaignDetailResponse updateConsent(User recipient, Long campaignId, ConsentRequest req) {
        Campaign c = findCampaignOrThrow(campaignId);
        requireOwner(c, recipient);
        c.setConsentShareDetails(req.consentShareDetails());
        Campaign saved = campaignRepository.save(c);
        auditService.record(recipient.getId(), "CAMPAIGN", saved.getId(), "CONSENT_UPDATE",
                null, saved.getStatus().name(), "consentShareDetails=" + req.consentShareDetails());
        return toDetailResponse(saved, recipient);
    }

    @Transactional
    public CampaignDetailResponse cancelCampaign(User actor, Long campaignId) {
        Campaign c = findCampaignOrThrow(campaignId);
        boolean isOwner = c.getRecipient().getId().equals(actor.getId());
        boolean isAdmin = actor.hasRole(RoleName.ADMIN);
        if (!isOwner && !isAdmin) {
            throw new ForbiddenOperationException("Only campaign owner or admin can cancel a campaign");
        }
        if (!CANCELLABLE_STATUSES.contains(c.getStatus())) {
            throw new BadRequestException("Campaign cannot be cancelled from status: " + c.getStatus());
        }
        String prev = c.getStatus().name();
        c.setStatus(CampaignStatus.CANCELLED);
        Campaign saved = campaignRepository.save(c);

        auditService.record(actor.getId(), "CAMPAIGN", saved.getId(), "CANCEL",
                prev, CampaignStatus.CANCELLED.name(), "Campaign cancelled");
        notificationService.sendToUser(
                c.getRecipient(),
                NotificationType.CAMPAIGN_CANCELLED,
                "Campaign Cancelled",
                "Campaign " + saved.getUniqueRef() + " has been cancelled.",
                saved.getId()
        );
        return toDetailResponse(saved, actor);
    }

    @Transactional(readOnly = true)
    public List<CampaignSummaryResponse> getMyCampaigns(User recipient) {
        requireRole(recipient, RoleName.RECIPIENT);
        return campaignRepository.findByRecipientIdOrderByCreatedAtDesc(recipient.getId()).stream()
                .map(this::toSummaryResponse)
                .toList();
    }

    @Transactional
    public Page<CampaignSummaryResponse> searchPublicCampaigns(Long categoryId, String query, CampaignStatus statusFilter, int page, int size) {
        expireOverdueCampaigns();
        CampaignStatus targetStatus = statusFilter != null ? statusFilter : CampaignStatus.ACTIVE;
        if (!PUBLIC_DISCOVERY_STATUSES.contains(targetStatus)) {
            throw new ForbiddenOperationException("Only ACTIVE, COMPLETED, or EXPIRED campaigns are publicly searchable");
        }
        String q = query != null ? query.trim() : "";
        return campaignRepository.searchPublicCampaigns(targetStatus, categoryId, q, PageRequest.of(page, size))
                .map(this::toSummaryResponse);
    }

    @Transactional
    public CampaignDetailResponse getCampaignDetails(Long campaignId, User optionalViewer) {
        Campaign c = findCampaignOrThrow(campaignId);
        expireIfOverdue(c);

        boolean isPublic = PUBLIC_DISCOVERY_STATUSES.contains(c.getStatus());
        boolean isOwner = optionalViewer != null && c.getRecipient().getId().equals(optionalViewer.getId());
        boolean isAdmin = optionalViewer != null && optionalViewer.hasRole(RoleName.ADMIN);

        if (!isPublic && !isOwner && !isAdmin) {
            throw new ForbiddenOperationException("This campaign is not publicly available");
        }
        return toDetailResponse(c, optionalViewer);
    }

    @Transactional(readOnly = true)
    public ConsentedSupportDetailsResponse getOwnerSavedDetails(User recipient, Long campaignId) {
        Campaign c = findCampaignOrThrow(campaignId);
        requireOwner(c, recipient);
        return new ConsentedSupportDetailsResponse(
                c.getContactPhone(), c.getContactEmail(),
                c.getBankAccountHolder(), c.getBankAccountNumber(), c.getBankIfsc(), c.getBankName(),
                "Owner view of saved contact and bank details (visible to logged-in users only when approved/active and consent is enabled)."
        );
    }

    // --- Admin Governance Operations ---

    @Transactional(readOnly = true)
    public Page<CampaignSummaryResponse> adminListCampaigns(CampaignStatus status, int page, int size) {
        if (status != null) {
            return campaignRepository.findByStatusOrderByCreatedAtDesc(status, PageRequest.of(page, size))
                    .map(this::toSummaryResponse);
        }
        return campaignRepository.findAll(PageRequest.of(page, size)).map(this::toSummaryResponse);
    }

    @Transactional
    public CampaignDetailResponse adminStartReview(User admin, Long campaignId) {
        requireRole(admin, RoleName.ADMIN);
        Campaign c = findCampaignOrThrow(campaignId);
        if (c.getStatus() != CampaignStatus.PENDING_REVIEW) {
            throw new BadRequestException("Only PENDING_REVIEW campaigns can enter UNDER_REVIEW");
        }
        c.setStatus(CampaignStatus.UNDER_REVIEW);
        Campaign saved = campaignRepository.save(c);
        auditService.record(admin.getId(), "CAMPAIGN", saved.getId(), "START_REVIEW",
                CampaignStatus.PENDING_REVIEW.name(), CampaignStatus.UNDER_REVIEW.name(), "Admin review started");
        notificationService.sendToUser(
                c.getRecipient(), NotificationType.CAMPAIGN_UNDER_REVIEW,
                "Campaign Under Review",
                "Your campaign " + saved.getUniqueRef() + " is currently under admin review.",
                saved.getId()
        );
        return toDetailResponse(saved, admin);
    }

    @Transactional
    public CampaignDetailResponse adminDecide(User admin, Long campaignId, AdminDecisionRequest req) {
        requireRole(admin, RoleName.ADMIN);
        Campaign c = findCampaignOrThrow(campaignId);
        CampaignStatus prev = c.getStatus();
        String remarks = trimOrNull(req.remarks());

        switch (req.action()) {
            case APPROVE -> {
                if (prev != CampaignStatus.PENDING_REVIEW && prev != CampaignStatus.UNDER_REVIEW) {
                    throw new BadRequestException("Can only approve campaigns in PENDING_REVIEW or UNDER_REVIEW");
                }
                boolean autoActivate = req.autoActivate() == null || req.autoActivate();
                c.setAdminRemarks(remarks);
                if (autoActivate) {
                    c.setStatus(CampaignStatus.ACTIVE);
                    auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "APPROVE",
                            prev.name(), CampaignStatus.APPROVED.name(), remarks);
                    auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "ACTIVATE",
                            CampaignStatus.APPROVED.name(), CampaignStatus.ACTIVE.name(), "Auto-activated upon approval");
                    notificationService.sendToUser(
                            c.getRecipient(), NotificationType.CAMPAIGN_ACTIVE,
                            "Campaign Approved & Active",
                            "Your campaign " + c.getUniqueRef() + " has been verified and is now active.",
                            c.getId()
                    );
                } else {
                    c.setStatus(CampaignStatus.APPROVED);
                    auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "APPROVE",
                            prev.name(), CampaignStatus.APPROVED.name(), remarks);
                    notificationService.sendToUser(
                            c.getRecipient(), NotificationType.CAMPAIGN_APPROVED,
                            "Campaign Approved",
                            "Your campaign " + c.getUniqueRef() + " is approved and ready to publish.",
                            c.getId()
                    );
                }
            }
            case REQUEST_CHANGES -> {
                if (prev != CampaignStatus.PENDING_REVIEW && prev != CampaignStatus.UNDER_REVIEW) {
                    throw new BadRequestException("Can only request changes during review");
                }
                if (remarks == null) {
                    throw new BadRequestException("Remarks are required when requesting changes");
                }
                c.setStatus(CampaignStatus.CHANGES_REQUESTED);
                c.setAdminRemarks(remarks);
                auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "REQUEST_CHANGES",
                        prev.name(), CampaignStatus.CHANGES_REQUESTED.name(), remarks);
                notificationService.sendToUser(
                        c.getRecipient(), NotificationType.CAMPAIGN_CHANGES_REQUESTED,
                        "Campaign Changes Requested",
                        "Admin requested changes for " + c.getUniqueRef() + ": " + remarks,
                        c.getId()
                );
            }
            case REJECT -> {
                if (prev != CampaignStatus.PENDING_REVIEW && prev != CampaignStatus.UNDER_REVIEW && prev != CampaignStatus.SUSPENDED) {
                    throw new BadRequestException("Cannot reject campaign in status: " + prev);
                }
                if (remarks == null) {
                    throw new BadRequestException("Remarks are required when rejecting a campaign");
                }
                c.setStatus(CampaignStatus.REJECTED);
                c.setAdminRemarks(remarks);
                auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "REJECT",
                        prev.name(), CampaignStatus.REJECTED.name(), remarks);
                notificationService.sendToUser(
                        c.getRecipient(), NotificationType.CAMPAIGN_REJECTED,
                        "Campaign Rejected",
                        "Your campaign " + c.getUniqueRef() + " was rejected: " + remarks,
                        c.getId()
                );
            }
            case SUSPEND -> {
                if (prev != CampaignStatus.ACTIVE && prev != CampaignStatus.APPROVED) {
                    throw new BadRequestException("Only APPROVED or ACTIVE campaigns can be suspended");
                }
                c.setStatus(CampaignStatus.SUSPENDED);
                c.setAdminRemarks(remarks);
                auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "SUSPEND",
                        prev.name(), CampaignStatus.SUSPENDED.name(), remarks);
                notificationService.sendToUser(
                        c.getRecipient(), NotificationType.CAMPAIGN_SUSPENDED,
                        "Campaign Suspended",
                        "Your campaign " + c.getUniqueRef() + " has been suspended pending review.",
                        c.getId()
                );
            }
            case RESUME -> {
                if (prev != CampaignStatus.SUSPENDED) {
                    throw new BadRequestException("Only SUSPENDED campaigns can be resumed");
                }
                c.setStatus(CampaignStatus.ACTIVE);
                c.setAdminRemarks(remarks);
                auditService.record(admin.getId(), "CAMPAIGN", c.getId(), "RESUME",
                        prev.name(), CampaignStatus.ACTIVE.name(), remarks);
                notificationService.sendToUser(
                        c.getRecipient(), NotificationType.CAMPAIGN_RESUMED,
                        "Campaign Restored",
                        "Your campaign " + c.getUniqueRef() + " is active again.",
                        c.getId()
                );
            }
        }

        Campaign saved = campaignRepository.save(c);
        return toDetailResponse(saved, admin);
    }

    @Transactional
    public int expireOverdueCampaigns() {
        List<Campaign> overdue = campaignRepository.findByStatusInAndDeadlineBefore(
                List.of(CampaignStatus.ACTIVE, CampaignStatus.APPROVED), LocalDate.now()
        );
        for (Campaign c : overdue) {
            expireIfOverdue(c);
        }
        return overdue.size();
    }

    private void expireIfOverdue(Campaign c) {
        if ((c.getStatus() == CampaignStatus.ACTIVE || c.getStatus() == CampaignStatus.APPROVED)
                && c.getDeadline().isBefore(LocalDate.now())) {
            String prev = c.getStatus().name();
            c.setStatus(CampaignStatus.EXPIRED);
            campaignRepository.save(c);
            auditService.record(null, "CAMPAIGN", c.getId(), "AUTO_EXPIRE",
                    prev, CampaignStatus.EXPIRED.name(), "Campaign deadline passed");
            notificationService.sendToUser(
                    c.getRecipient(), NotificationType.CAMPAIGN_EXPIRED,
                    "Campaign Expired",
                    "Campaign " + c.getUniqueRef() + " has passed its deadline and is now marked EXPIRED.",
                    c.getId()
            );
        }
    }

    public Campaign findCampaignOrThrow(Long id) {
        return campaignRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));
    }

    private Category findActiveCategory(Long categoryId) {
        Category cat = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        if (!cat.isActive()) {
            throw new BadRequestException("Selected category is not active");
        }
        return cat;
    }

    private void requireOwner(Campaign c, User user) {
        if (!c.getRecipient().getId().equals(user.getId())) {
            throw new ForbiddenOperationException("Only the campaign owner can perform this action");
        }
    }

    private void requireRole(User user, RoleName role) {
        if (!user.hasRole(role)) {
            throw new ForbiddenOperationException("Missing required role: " + role);
        }
    }

    public CampaignSummaryResponse toSummaryResponse(Campaign c) {
        boolean verified = c.getStatus() == CampaignStatus.APPROVED
                || c.getStatus() == CampaignStatus.ACTIVE
                || c.getStatus() == CampaignStatus.COMPLETED
                || c.getStatus() == CampaignStatus.EXPIRED;
        long supporters = supportUpdateRepository.countDistinctDonorsByCampaignId(c.getId());
        return new CampaignSummaryResponse(
                c.getId(),
                c.getUniqueRef(),
                c.getCategory().getId(),
                c.getCategory().getName(),
                c.getRecipient().getFullName(),
                c.getTitle(),
                c.getPurpose(),
                c.getTargetAmount(),
                c.getReportedReceivedAmount(),
                c.getRemainingAmount(),
                c.getDeadline(),
                c.getStatus(),
                verified,
                supporters,
                c.getCreatedAt()
        );
    }

    public CampaignDetailResponse toDetailResponse(Campaign c, User viewer) {
        boolean isOwner = viewer != null && c.getRecipient().getId().equals(viewer.getId());
        boolean isAdmin = viewer != null && viewer.hasRole(RoleName.ADMIN);
        boolean verified = c.getStatus() == CampaignStatus.APPROVED
                || c.getStatus() == CampaignStatus.ACTIVE
                || c.getStatus() == CampaignStatus.COMPLETED
                || c.getStatus() == CampaignStatus.EXPIRED;

        // Triple-Gate: Approved/Active campaign + Authenticated viewer + Recipient consent
        ConsentedSupportDetailsResponse directSupport = null;
        if ((c.getStatus() == CampaignStatus.APPROVED || c.getStatus() == CampaignStatus.ACTIVE)
                && viewer != null && c.isConsentShareDetails()) {
            directSupport = new ConsentedSupportDetailsResponse(
                    c.getContactPhone(),
                    c.getContactEmail(),
                    c.getBankAccountHolder(),
                    c.getBankAccountNumber(),
                    c.getBankIfsc(),
                    c.getBankName(),
                    "Shared with recipient consent for direct off-platform support. Confirm remaining need directly with recipient before sending funds."
            );
        }

        List<CampaignDocument> docs = documentRepository.findByCampaignIdOrderByUploadedAtDesc(c.getId());
        List<DocumentMetadataResponse> visibleDocs = docs.stream()
                .filter(d -> isOwner || isAdmin || d.getDocType() == DocumentType.IMAGE)
                .map(d -> new DocumentMetadataResponse(
                        d.getId(), d.getDocType(), d.getFileName(), d.getContentType(), d.getFileSize(), d.getUploadedAt()
                ))
                .toList();

        long supporters = supportUpdateRepository.countDistinctDonorsByCampaignId(c.getId());

        return new CampaignDetailResponse(
                c.getId(),
                c.getUniqueRef(),
                c.getRecipient().getId(),
                c.getRecipient().getFullName(),
                c.getCategory().getId(),
                c.getCategory().getName(),
                c.getTitle(),
                c.getPurpose(),
                c.getDescription(),
                c.getTargetAmount(),
                c.getReportedReceivedAmount(),
                c.getRemainingAmount(),
                c.getDeadline(),
                c.getStatus(),
                verified,
                c.isConsentShareDetails(),
                supporters,
                (isOwner || isAdmin) ? c.getAdminRemarks() : null,
                directSupport,
                DIRECT_SUPPORT_DISCLAIMER,
                visibleDocs,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private String trimOrNull(String s) {
        if (s == null) return null;
        String trimmed = s.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
