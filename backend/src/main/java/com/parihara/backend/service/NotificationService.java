package com.parihara.backend.service;

import com.parihara.backend.dto.GovernanceDtos.NotificationPageResponse;
import com.parihara.backend.dto.GovernanceDtos.NotificationResponse;
import com.parihara.backend.entity.Notification;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.NotificationType;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.NotificationRepository;
import com.parihara.backend.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void sendToUser(User user, NotificationType type, String title, String message, Long referenceId) {
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setReferenceId(referenceId);
        n.setRead(false);
        notificationRepository.save(n);
    }

    @Transactional
    public void notifyAdmins(NotificationType type, String title, String message, Long referenceId) {
        List<User> admins = userRepository.findAllByRole(RoleName.ADMIN);
        for (User admin : admins) {
            sendToUser(admin, type, title, message, referenceId);
        }
    }

    @Transactional(readOnly = true)
    public NotificationPageResponse getMyNotifications(Long userId, int page, int size) {
        Page<Notification> p = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
        long unread = notificationRepository.countByUserIdAndReadFalse(userId);
        List<NotificationResponse> items = p.getContent().stream()
                .map(n -> new NotificationResponse(
                        n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                        n.getReferenceId(), n.isRead(), n.getCreatedAt()
                ))
                .toList();
        return new NotificationPageResponse(unread, items, p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) {
            throw new ForbiddenOperationException("Cannot access another user's notification");
        }
        n.setRead(true);
        notificationRepository.save(n);
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                n.getReferenceId(), n.isRead(), n.getCreatedAt());
    }

    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsRead(userId);
    }
}
