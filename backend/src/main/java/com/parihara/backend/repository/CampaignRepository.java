package com.parihara.backend.repository;

import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.enums.CampaignStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CampaignRepository extends JpaRepository<Campaign, Long> {

    Optional<Campaign> findByUniqueRefIgnoreCase(String uniqueRef);

    List<Campaign> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    Page<Campaign> findByStatusOrderByCreatedAtDesc(CampaignStatus status, Pageable pageable);

    @Query("""
            SELECT c FROM Campaign c
            WHERE c.status = :status
              AND (:categoryId IS NULL OR c.category.id = :categoryId)
              AND (:q = '' OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.purpose) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.description) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.createdAt DESC
            """)
    Page<Campaign> searchPublicCampaigns(
            @Param("status") CampaignStatus status,
            @Param("categoryId") Long categoryId,
            @Param("q") String q,
            Pageable pageable
    );

    List<Campaign> findByStatusInAndDeadlineBefore(List<CampaignStatus> statuses, LocalDate date);

    long countByStatus(CampaignStatus status);

    @Query("SELECT COALESCE(SUM(c.targetAmount), 0) FROM Campaign c WHERE c.status IN :statuses")
    BigDecimal sumTargetAmountByStatusIn(@Param("statuses") List<CampaignStatus> statuses);

    @Query("SELECT COALESCE(SUM(c.reportedReceivedAmount), 0) FROM Campaign c WHERE c.status IN :statuses")
    BigDecimal sumReceivedAmountByStatusIn(@Param("statuses") List<CampaignStatus> statuses);

    long countByRecipientIdNotAndBankAccountNumber(Long recipientId, String bankAccountNumber);

    long countByRecipientIdNotAndUpiIdIgnoreCase(Long recipientId, String upiId);

    long countByRecipientIdNotAndContactPhone(Long recipientId, String contactPhone);

    long countByRecipientIdAndStatusIn(Long recipientId, List<CampaignStatus> statuses);

    long countByIdNotAndTitleIgnoreCaseAndStatusIn(Long campaignId, String title, List<CampaignStatus> statuses);
}
