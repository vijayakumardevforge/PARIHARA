package com.parihara.backend.repository;

import com.parihara.backend.entity.Complaint;
import com.parihara.backend.entity.enums.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    Page<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status, Pageable pageable);
    Page<Complaint> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<Complaint> findByCampaignIdOrderByCreatedAtDesc(Long campaignId);
    long countByStatus(ComplaintStatus status);
}
