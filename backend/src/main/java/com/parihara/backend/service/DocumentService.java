package com.parihara.backend.service;

import com.parihara.backend.dto.CampaignDtos.DocumentMetadataResponse;
import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.DocumentType;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.CampaignDocumentRepository;
import com.parihara.backend.repository.CampaignRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Set;

@Service
public class DocumentService {

    private static final Set<String> IMAGE_MIME_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Set<String> DOC_MIME_TYPES = Set.of("application/pdf", "image/jpeg", "image/png");
    private static final Set<CampaignStatus> PUBLIC_IMAGE_STATUSES = Set.of(
            CampaignStatus.ACTIVE, CampaignStatus.COMPLETED, CampaignStatus.EXPIRED
    );

    private final CampaignRepository campaignRepository;
    private final CampaignDocumentRepository documentRepository;
    private final AuditService auditService;

    public DocumentService(
            CampaignRepository campaignRepository,
            CampaignDocumentRepository documentRepository,
            AuditService auditService
    ) {
        this.campaignRepository = campaignRepository;
        this.documentRepository = documentRepository;
        this.auditService = auditService;
    }

    @Transactional
    public DocumentMetadataResponse upload(User recipient, Long campaignId, DocumentType docType, MultipartFile file) {
        Campaign c = campaignRepository.findById(campaignId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        if (!c.getRecipient().getId().equals(recipient.getId())) {
            throw new ForbiddenOperationException("Only the campaign owner can upload documents");
        }
        boolean isDraftOrChanges = c.getStatus() == CampaignStatus.DRAFT
                || c.getStatus() == CampaignStatus.CHANGES_REQUESTED;
        boolean isLiveEditableMedia = (c.getStatus() == CampaignStatus.APPROVED || c.getStatus() == CampaignStatus.ACTIVE)
                && (docType == DocumentType.IMAGE || docType == DocumentType.UPI_QR);

        if (!isDraftOrChanges && !isLiveEditableMedia) {
            if (c.getStatus() == CampaignStatus.APPROVED || c.getStatus() == CampaignStatus.ACTIVE) {
                throw new BadRequestException(
                        "IDENTITY, MEDICAL, and FINANCIAL documents are locked once a campaign is approved or active. Only Public Cover (IMAGE) and UPI QR (UPI_QR) can be updated."
                );
            }
            throw new BadRequestException("Documents can only be uploaded in DRAFT or CHANGES_REQUESTED status");
        }
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file cannot be empty");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        Set<String> allowed = (docType == DocumentType.IMAGE || docType == DocumentType.UPI_QR)
                ? IMAGE_MIME_TYPES
                : DOC_MIME_TYPES;
        if (!allowed.contains(contentType)) {
            throw new BadRequestException("Unsupported file type '" + contentType + "' for " + docType);
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded file");
        }

        CampaignDocument doc = new CampaignDocument();
        doc.setCampaign(c);
        doc.setUploadedBy(recipient);
        doc.setDocType(docType);
        doc.setFileName(file.getOriginalFilename() != null ? file.getOriginalFilename() : docType.name().toLowerCase());
        doc.setContentType(contentType);
        doc.setFileSize((long) bytes.length);
        doc.setFileData(bytes);

        CampaignDocument saved = documentRepository.save(doc);
        auditService.record(recipient.getId(), "DOCUMENT", saved.getId(), "UPLOAD_" + docType.name(),
                null, c.getStatus().name(), "Uploaded " + saved.getFileName() + " for campaign " + c.getUniqueRef());

        return new DocumentMetadataResponse(
                saved.getId(), saved.getDocType(), saved.getFileName(),
                saved.getContentType(), saved.getFileSize(), saved.getUploadedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<DocumentMetadataResponse> listMetadata(Long campaignId, User optionalViewer) {
        Campaign c = campaignRepository.findById(campaignId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));

        boolean isOwner = optionalViewer != null && c.getRecipient().getId().equals(optionalViewer.getId());
        boolean isAdmin = optionalViewer != null && optionalViewer.hasRole(RoleName.ADMIN);
        boolean isPublic = PUBLIC_IMAGE_STATUSES.contains(c.getStatus());

        if (!isOwner && !isAdmin && !isPublic) {
            throw new ForbiddenOperationException("Documents are private for this campaign");
        }

        return documentRepository.findByCampaignIdOrderByUploadedAtDesc(campaignId).stream()
                .filter(d -> isOwner || isAdmin || d.getDocType() == DocumentType.IMAGE)
                .map(d -> new DocumentMetadataResponse(
                        d.getId(), d.getDocType(), d.getFileName(), d.getContentType(), d.getFileSize(), d.getUploadedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public CampaignDocument loadAuthorizedDocument(Long docId, User optionalViewer) {
        CampaignDocument doc = documentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));
        Campaign c = doc.getCampaign();

        boolean isOwner = optionalViewer != null && c.getRecipient().getId().equals(optionalViewer.getId());
        boolean isAdmin = optionalViewer != null && optionalViewer.hasRole(RoleName.ADMIN);

        if (doc.getDocType() == DocumentType.IMAGE) {
            if (isOwner || isAdmin || PUBLIC_IMAGE_STATUSES.contains(c.getStatus())) {
                return doc;
            }
            throw new ForbiddenOperationException("Campaign image is not publicly accessible");
        }

        if (doc.getDocType() == DocumentType.UPI_QR) {
            boolean tripleGateOpen = (c.getStatus() == CampaignStatus.APPROVED || c.getStatus() == CampaignStatus.ACTIVE)
                    && optionalViewer != null && c.isConsentShareDetails();
            if (isOwner || isAdmin || tripleGateOpen) {
                return doc;
            }
            throw new ForbiddenOperationException("UPI QR code is protected under triple-gate disclosure");
        }

        // IDENTITY, MEDICAL, FINANCIAL documents: strictly Owner + ADMIN only
        if (!isOwner && !isAdmin) {
            throw new ForbiddenOperationException("Supporting documents are restricted to the owner and authorized admins");
        }
        return doc;
    }

    @Transactional(readOnly = true)
    public CampaignDocument loadSharedUpiQr(String uniqueRef) {
        Campaign c = campaignRepository.findByUniqueRefIgnoreCase(uniqueRef.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        boolean activeAndShared = c.isPublicShareEnabled()
                && c.isConsentShareDetails()
                && (c.getStatus() == CampaignStatus.APPROVED || c.getStatus() == CampaignStatus.ACTIVE);
        if (!activeAndShared) {
            throw new ForbiddenOperationException("Shared UPI QR code is not available for this campaign");
        }
        return documentRepository.findByCampaignIdAndDocTypeOrderByUploadedAtDesc(c.getId(), DocumentType.UPI_QR)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("UPI QR code not found"));
    }
}
