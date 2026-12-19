package com.parihara.backend.controller;

import com.parihara.backend.dto.GovernanceDtos.ComplaintRequest;
import com.parihara.backend.dto.GovernanceDtos.ComplaintResolveRequest;
import com.parihara.backend.dto.GovernanceDtos.ComplaintResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.ComplaintStatus;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ComplaintController {

    private final ComplaintService complaintService;
    private final CurrentUserProvider currentUserProvider;

    public ComplaintController(ComplaintService complaintService, CurrentUserProvider currentUserProvider) {
        this.complaintService = complaintService;
        this.currentUserProvider = currentUserProvider;
    }

    @PostMapping("/campaigns/{id}/complaints")
    public ResponseEntity<ComplaintResponse> submit(
            @PathVariable Long id,
            @Valid @RequestBody ComplaintRequest req
    ) {
        User reporter = currentUserProvider.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED).body(complaintService.submitComplaint(reporter, id, req));
    }

    @GetMapping("/admin/complaints")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<ComplaintResponse>> listForAdmin(
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(complaintService.listForAdmin(admin, status, page, size));
    }

    @PatchMapping("/admin/complaints/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ComplaintResponse> resolve(
            @PathVariable Long id,
            @Valid @RequestBody ComplaintResolveRequest req
    ) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(complaintService.resolveComplaint(admin, id, req));
    }
}
