package com.parihara.backend.repository;

import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.enums.DocumentType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface CampaignDocumentRepository extends JpaRepository<CampaignDocument, Long> {
    List<CampaignDocument> findByCampaignIdOrderByUploadedAtDesc(Long campaignId);
    List<CampaignDocument> findByCampaignIdAndDocTypeOrderByUploadedAtDesc(Long campaignId, DocumentType docType);
    long countByCampaignId(Long campaignId);
    long countByCampaignIdAndDocType(Long campaignId, DocumentType docType);

    @Query("SELECT d.campaign.id, MIN(d.id) FROM CampaignDocument d WHERE d.campaign.id IN :campaignIds AND d.docType = :docType GROUP BY d.campaign.id")
    List<Object[]> findFirstDocIdsByCampaignIds(@Param("campaignIds") Collection<Long> campaignIds, @Param("docType") DocumentType docType);
}
