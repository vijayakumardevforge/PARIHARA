package com.parihara.backend.repository;

import com.parihara.backend.entity.SupportUpdate;
import com.parihara.backend.entity.enums.EnteredByRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SupportUpdateRepository extends JpaRepository<SupportUpdate, Long> {
    List<SupportUpdate> findByCampaignIdOrderByCreatedAtDesc(Long campaignId);
    List<SupportUpdate> findByUserIdAndEnteredByRoleOrderByCreatedAtDesc(Long userId, EnteredByRole role);
    List<SupportUpdate> findByCampaignRecipientIdAndEnteredByRoleOrderByCreatedAtDesc(Long recipientId, EnteredByRole role);

    @Query("SELECT COUNT(DISTINCT s.user.id) FROM SupportUpdate s WHERE s.campaign.id = :campaignId AND s.enteredByRole = 'DONOR'")
    long countDistinctDonorsByCampaignId(@Param("campaignId") Long campaignId);

    long countByCampaignId(Long campaignId);
}
