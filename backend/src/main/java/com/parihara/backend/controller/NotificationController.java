package com.parihara.backend.controller;

import com.parihara.backend.dto.GovernanceDtos.NotificationPageResponse;
import com.parihara.backend.dto.GovernanceDtos.NotificationResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final CurrentUserProvider currentUserProvider;

    public NotificationController(NotificationService notificationService, CurrentUserProvider currentUserProvider) {
        this.notificationService = notificationService;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping
    public ResponseEntity<NotificationPageResponse> getMyNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        User user = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(notificationService.getMyNotifications(user.getId(), page, size));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(@PathVariable Long id) {
        User user = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(notificationService.markAsRead(id, user.getId()));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllAsRead() {
        User user = currentUserProvider.requireCurrentUser();
        int updated = notificationService.markAllAsRead(user.getId());
        return ResponseEntity.ok(Map.of("markedRead", updated));
    }
}
