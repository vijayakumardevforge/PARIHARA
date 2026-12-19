package com.parihara.backend.service;

import com.parihara.backend.entity.AuditLog;
import com.parihara.backend.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void record(Long actorId, String entityType, Long entityId, String action,
                       String previousState, String newState, String remarks) {
        AuditLog log = new AuditLog();
        log.setActorId(actorId);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setAction(action);
        log.setPreviousState(previousState);
        log.setNewState(newState);
        log.setRemarks(remarks != null && remarks.length() > 500 ? remarks.substring(0, 500) : remarks);
        auditLogRepository.save(log);
    }
}
