package com.parihara.backend.service;

import com.parihara.backend.dto.SupportDtos.*;
import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.SupportUpdate;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.EnteredByRole;
import com.parihara.backend.entity.enums.NotificationType;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.CampaignRepository;
import com.parihara.backend.repository.SupportUpdateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class SupportProgressService {

    private final CampaignRepository campaignRepository;
    private final SupportUpdateRepository supportUpdateRepository;
    private final ReferenceGenerator referenceGenerator;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public SupportProgressService(
            CampaignRepository campaignRepository,
            SupportUpdateRepository supportUpdateRepository,
            ReferenceGenerator referenceGenerator,
            AuditService auditService,
            NotificationService notificationService
    ) {
        this.campaignRepository = campaignRepository;
        this.supportUpdateRepository = supportUpdateRepository;
        this.referenceGenerator = referenceGenerator;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional
    public SupportUpdateResponse updateProgressByRecipient(User recipient, Long campaignId, ProgressUpdateRequest req) {
        Campaign c = findCampaignOrThrow(campaignId);
        if (!c.getRecipient().getId().equals(recipient.getId())) {
            throw new ForbiddenOperationException("Only the campaign recipient can update reported received amount");
        }
        if (c.getStatus() != CampaignStatus.ACTIVE) {
            throw new BadRequestException("Progress can only be updated on ACTIVE campaigns");
        }

        ProgressMode mode = req.mode() != null ? req.mode() : ProgressMode.INCREMENT;
        BigDecimal current = c.getReportedReceivedAmount() != null ? c.getReportedReceivedAmount() : BigDecimal.ZERO;
        BigDecimal updatedTotal = mode == ProgressMode.SET_TOTAL ? req.amount() : current.add(req.amount());

        if (mode == ProgressMode.SET_TOTAL && updatedTotal.compareTo(current) < 0) {
            throw new BadRequestException("SET_TOTAL amount cannot be lower than current reported amount unless corrected via admin");
        }

        c.setReportedReceivedAmount(updatedTotal);
        CampaignStatus prevStatus = c.getStatus();
        if (updatedTotal.compareTo(c.getTargetAmount()) >= 0) {
            c.setStatus(CampaignStatus.COMPLETED);
        }
        campaignRepository.save(c);

        SupportUpdate su = new SupportUpdate();
        su.setUniqueRef(referenceGenerator.nextSupportRef());
        su.setCampaign(c);
        su.setUser(recipient);
        su.setEnteredByRole(EnteredByRole.RECIPIENT);
        su.setAmount(req.amount());
        su.setAcknowledgementNote(req.acknowledgementNote() != null ? req.acknowledgementNote().trim() : "Recipient reported direct support received");
        su.setVerified(false);
        SupportUpdate saved = supportUpdateRepository.save(su);

        auditService.record(recipient.getId(), "CAMPAIGN", c.getId(), "PROGRESS_UPDATE",
                prevStatus.name(), c.getStatus().name(),
                "Reported received=" + updatedTotal + " (ref=" + saved.getUniqueRef() + ")");

        if (c.getStatus() == CampaignStatus.COMPLETED) {
            notificationService.sendToUser(
                    recipient, NotificationType.CAMPAIGN_COMPLETED,
                    "Campaign Target Reached",
                    "Campaign " + c.getUniqueRef() + " reached its target and is now marked COMPLETED.",
                    c.getId()
            );
        }

        return toMaskedResponse(saved);
    }

    @Transactional
    public SupportUpdateResponse recordDonorAcknowledgement(User donor, Long campaignId, DonorAcknowledgementRequest req) {
        if (!donor.hasRole(RoleName.DONOR)) {
            throw new ForbiddenOperationException("DONOR role is required to record support acknowledgement");
        }
        Campaign c = findCampaignOrThrow(campaignId);
        if (c.getRecipient().getId().equals(donor.getId())) {
            throw new BadRequestException("Recipients cannot record donor acknowledgements on their own campaign");
        }
        if (c.getStatus() != CampaignStatus.ACTIVE) {
            throw new BadRequestException("Support acknowledgements can only be recorded for ACTIVE campaigns");
        }
        if (!c.isConsentShareDetails()) {
            throw new BadRequestException("Cannot log support claim because the recipient has not enabled contact/bank sharing consent");
        }

        SupportUpdate su = new SupportUpdate();
        su.setUniqueRef(referenceGenerator.nextSupportRef());
        su.setCampaign(c);
        su.setUser(donor);
        su.setEnteredByRole(EnteredByRole.DONOR);
        su.setAmount(req.amount());
        su.setAcknowledgementNote(req.acknowledgementNote() != null ? req.acknowledgementNote().trim() : null);
        su.setVerified(false);
        SupportUpdate saved = supportUpdateRepository.save(su);

        auditService.record(donor.getId(), "SUPPORT_UPDATE", saved.getId(), "DONOR_ACKNOWLEDGEMENT",
                null, "UNVERIFIED", "Self-reported support ref=" + saved.getUniqueRef());

        // Notify recipient with sender name while protecting donor email and phone
        notificationService.sendToUser(
                c.getRecipient(), NotificationType.SUPPORT_ACKNOWLEDGED,
                "New Support Acknowledgement",
                donor.getFullName() + " logged an off-platform support claim of INR " + req.amount().toPlainString()
                        + " (" + saved.getUniqueRef() + ") for " + c.getUniqueRef()
                        + ". Check your bank externally and confirm receipt.",
                c.getId()
        );

        return toMaskedResponse(saved);
    }

    @Transactional
    public VerifyClaimOutcomeResponse verifyDonorAcknowledgement(
            User recipient, Long campaignId, Long supportId, boolean confirmReceived
    ) {
        Campaign c = findCampaignOrThrow(campaignId);
        if (!c.getRecipient().getId().equals(recipient.getId())) {
            throw new ForbiddenOperationException("Only the campaign recipient can verify support acknowledgements");
        }
        SupportUpdate su = supportUpdateRepository.findById(supportId)
                .orElseThrow(() -> new ResourceNotFoundException("Support record not found"));
        if (!su.getCampaign().getId().equals(campaignId) || su.getEnteredByRole() != EnteredByRole.DONOR) {
            throw new BadRequestException("Support record does not belong to this campaign as a donor claim");
        }
        if (su.isVerified()) {
            throw new BadRequestException("This support claim has already been verified");
        }

        if (confirmReceived) {
            if (c.getStatus() != CampaignStatus.ACTIVE) {
                throw new BadRequestException("Support claims can only be confirmed while campaign is ACTIVE");
            }
            su.setVerified(true);
            supportUpdateRepository.save(su);

            BigDecimal current = c.getReportedReceivedAmount() != null ? c.getReportedReceivedAmount() : BigDecimal.ZERO;
            BigDecimal updatedTotal = current.add(su.getAmount());
            c.setReportedReceivedAmount(updatedTotal);
            CampaignStatus prevStatus = c.getStatus();
            if (updatedTotal.compareTo(c.getTargetAmount()) >= 0) {
                c.setStatus(CampaignStatus.COMPLETED);
            }
            campaignRepository.save(c);

            auditService.record(recipient.getId(), "SUPPORT_UPDATE", su.getId(), "DONOR_ACK_CONFIRMED",
                    prevStatus.name(), c.getStatus().name(),
                    "Confirmed receipt of " + su.getUniqueRef() + " (INR " + su.getAmount().toPlainString() + ")");

            if (c.getStatus() == CampaignStatus.COMPLETED) {
                notificationService.sendToUser(
                        recipient, NotificationType.CAMPAIGN_COMPLETED,
                        "Campaign Target Reached",
                        "Campaign " + c.getUniqueRef() + " reached its target and is now marked COMPLETED.",
                        c.getId()
                );
            }

            notificationService.sendToUser(
                    su.getUser(), NotificationType.PROGRESS_UPDATED,
                    "Support Receipt Confirmed",
                    "Recipient confirmed receiving your off-platform support (" + su.getUniqueRef()
                            + ", INR " + su.getAmount().toPlainString() + ") for " + c.getUniqueRef() + ".",
                    c.getId()
            );

            return new VerifyClaimOutcomeResponse(
                    su.getId(), true, true, c.getReportedReceivedAmount(), c.getStatus(),
                    "Confirmed receipt of INR " + su.getAmount().toPlainString() + " (" + su.getUniqueRef() + ")."
            );
        }

        auditService.record(recipient.getId(), "SUPPORT_UPDATE", su.getId(), "DONOR_ACK_REJECTED",
                "UNVERIFIED", "REJECTED_NOT_RECEIVED",
                "Recipient reported non-receipt for " + su.getUniqueRef() + " on " + c.getUniqueRef());

        notificationService.sendToUser(
                su.getUser(), NotificationType.PROGRESS_UPDATED,
                "Support Claim Not Confirmed",
                "The recipient could not confirm external receipt for " + su.getUniqueRef()
                        + " on " + c.getUniqueRef() + ".",
                c.getId()
        );

        supportUpdateRepository.delete(su);

        return new VerifyClaimOutcomeResponse(
                supportId, false, false, c.getReportedReceivedAmount(), c.getStatus(),
                "Unverified claim (" + su.getUniqueRef() + ") marked not received and removed."
        );
    }

    @Transactional(readOnly = true)
    public List<RecipientSupportClaimResponse> listRecipientClaims(User recipient) {
        if (!recipient.hasRole(RoleName.RECIPIENT)) {
            throw new ForbiddenOperationException("RECIPIENT role required");
        }
        return supportUpdateRepository.findByCampaignRecipientIdAndEnteredByRoleOrderByCreatedAtDesc(
                        recipient.getId(), EnteredByRole.DONOR)
                .stream()
                .map(s -> new RecipientSupportClaimResponse(
                        s.getId(),
                        s.getUniqueRef(),
                        s.getCampaign().getId(),
                        s.getCampaign().getUniqueRef(),
                        s.getCampaign().getTitle(),
                        s.getCampaign().getStatus(),
                        s.getUser().getFullName() + " (" + s.getUniqueRef() + ")",
                        s.getAmount(),
                        s.getAcknowledgementNote(),
                        s.isVerified(),
                        s.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SupportUpdateResponse> listCampaignAcknowledgements(Long campaignId, User optionalViewer) {
        Campaign c = findCampaignOrThrow(campaignId);
        boolean isOwner = optionalViewer != null && c.getRecipient().getId().equals(optionalViewer.getId());
        boolean isAdmin = optionalViewer != null && optionalViewer.hasRole(RoleName.ADMIN);
        boolean isPublic = c.getStatus() == CampaignStatus.ACTIVE
                || c.getStatus() == CampaignStatus.COMPLETED
                || c.getStatus() == CampaignStatus.EXPIRED;

        if (!isPublic && !isOwner && !isAdmin) {
            throw new ForbiddenOperationException("Support history is not visible for this campaign");
        }

        boolean revealDonorName = isOwner || isAdmin;
        return supportUpdateRepository.findByCampaignIdOrderByCreatedAtDesc(campaignId).stream()
                .map(s -> toMaskedResponse(s, revealDonorName))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SupportedCampaignResponse> listDonorSupportedCampaigns(User donor) {
        if (!donor.hasRole(RoleName.DONOR)) {
            throw new ForbiddenOperationException("DONOR role required");
        }
        return supportUpdateRepository.findByUserIdAndEnteredByRoleOrderByCreatedAtDesc(donor.getId(), EnteredByRole.DONOR)
                .stream()
                .map(s -> new SupportedCampaignResponse(
                        s.getUniqueRef(),
                        s.getCampaign().getId(),
                        s.getCampaign().getUniqueRef(),
                        s.getCampaign().getTitle(),
                        s.getCampaign().getStatus(),
                        s.getAmount(),
                        s.getAcknowledgementNote(),
                        s.isVerified(),
                        s.getCreatedAt()
                ))
                .toList();
    }

    private SupportUpdateResponse toMaskedResponse(SupportUpdate s) {
        return toMaskedResponse(s, false);
    }

    private SupportUpdateResponse toMaskedResponse(SupportUpdate s, boolean revealDonorName) {
        String label;
        if (s.getEnteredByRole() == EnteredByRole.RECIPIENT) {
            label = "Recipient Progress Update";
        } else if (revealDonorName && s.getUser() != null && s.getUser().getFullName() != null) {
            label = s.getUser().getFullName() + " (" + s.getUniqueRef() + ")";
        } else {
            label = "Anonymous Supporter (" + s.getUniqueRef() + ")";
        }
        return new SupportUpdateResponse(
                s.getId(),
                s.getUniqueRef(),
                s.getCampaign().getId(),
                s.getEnteredByRole(),
                label,
                s.getAmount(),
                s.getAcknowledgementNote(),
                s.isVerified(),
                s.getCreatedAt()
        );
    }

    private Campaign findCampaignOrThrow(Long campaignId) {
        return campaignRepository.findById(campaignId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
    }
}
