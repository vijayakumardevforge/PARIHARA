package com.parihara.backend.repository;

import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.enums.DocumentType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CampaignDocumentRepository extends JpaRepository<CampaignDocument, Long> {
    List<CampaignDocument> findByCampaignIdOrderByUploadedAtDesc(Long campaignId);
    List<CampaignDocument> findByCampaignIdAndDocTypeOrderByUploadedAtDesc(Long campaignId, DocumentType docType);
    long countByCampaignId(Long campaignId);
}
