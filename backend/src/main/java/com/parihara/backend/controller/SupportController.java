package com.parihara.backend.controller;

import com.parihara.backend.dto.SupportDtos.DonorAcknowledgementRequest;
import com.parihara.backend.dto.SupportDtos.ProgressUpdateRequest;
import com.parihara.backend.dto.SupportDtos.SupportUpdateResponse;
import com.parihara.backend.dto.SupportDtos.VerifyClaimOutcomeResponse;
import com.parihara.backend.dto.SupportDtos.VerifySupportClaimRequest;
import com.parihara.backend.entity.User;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.SupportProgressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/campaigns/{id}")
public class SupportController {

    private final SupportProgressService supportProgressService;
    private final CurrentUserProvider currentUserProvider;

    public SupportController(SupportProgressService supportProgressService, CurrentUserProvider currentUserProvider) {
        this.supportProgressService = supportProgressService;
        this.currentUserProvider = currentUserProvider;
    }

    @PatchMapping("/progress")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<SupportUpdateResponse> updateProgress(
            @PathVariable Long id,
            @Valid @RequestBody ProgressUpdateRequest req
    ) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(supportProgressService.updateProgressByRecipient(recipient, id, req));
    }

    @PostMapping("/acknowledgements")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<SupportUpdateResponse> recordAcknowledgement(
            @PathVariable Long id,
            @Valid @RequestBody DonorAcknowledgementRequest req
    ) {
        User donor = currentUserProvider.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(supportProgressService.recordDonorAcknowledgement(donor, id, req));
    }

    @GetMapping("/acknowledgements")
    public ResponseEntity<List<SupportUpdateResponse>> listAcknowledgements(@PathVariable Long id) {
        User viewer = currentUserProvider.getOptionalUser().orElse(null);
        return ResponseEntity.ok(supportProgressService.listCampaignAcknowledgements(id, viewer));
    }

    @PostMapping("/acknowledgements/{supportId}/verify")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<VerifyClaimOutcomeResponse> verifyAcknowledgement(
            @PathVariable Long id,
            @PathVariable Long supportId,
            @Valid @RequestBody VerifySupportClaimRequest req
    ) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(
                supportProgressService.verifyDonorAcknowledgement(recipient, id, supportId, req.confirmReceived())
        );
    }
}
