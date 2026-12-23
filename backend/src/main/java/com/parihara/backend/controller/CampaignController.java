package com.parihara.backend.controller;

import com.parihara.backend.dto.CampaignDtos.*;
import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.CampaignService;
import com.parihara.backend.service.DocumentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/campaigns")
public class CampaignController {

    private final CampaignService campaignService;
    private final DocumentService documentService;
    private final CurrentUserProvider currentUserProvider;

    public CampaignController(
            CampaignService campaignService,
            DocumentService documentService,
            CurrentUserProvider currentUserProvider
    ) {
        this.campaignService = campaignService;
        this.documentService = documentService;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping
    public ResponseEntity<Page<CampaignSummaryResponse>> searchPublic(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) CampaignStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return ResponseEntity.ok(campaignService.searchPublicCampaigns(categoryId, q, status, page, size));
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<CampaignDetailResponse> getDetails(@PathVariable Long id) {
        User viewer = currentUserProvider.getOptionalUser().orElse(null);
        return ResponseEntity.ok(campaignService.getCampaignDetails(id, viewer));
    }

    @GetMapping("/share/{ref}")
    public ResponseEntity<CampaignDetailResponse> getSharedDetails(@PathVariable String ref) {
        User viewer = currentUserProvider.getOptionalUser().orElse(null);
        return ResponseEntity.ok(campaignService.getSharedCampaignByRef(ref, viewer));
    }

    @GetMapping("/share/{ref}/upi-qr")
    public ResponseEntity<byte[]> getSharedUpiQr(@PathVariable String ref) {
        CampaignDocument doc = documentService.loadSharedUpiQr(ref);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(doc.getContentType()));
        headers.setContentDisposition(ContentDisposition.inline().filename(doc.getFileName()).build());
        return new ResponseEntity<>(doc.getFileData(), headers, HttpStatus.OK);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<List<CampaignSummaryResponse>> getMyCampaigns() {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.getMyCampaigns(recipient));
    }

    @GetMapping("/{id:\\d+}/owner-details")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<ConsentedSupportDetailsResponse> getOwnerSavedDetails(@PathVariable Long id) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.getOwnerSavedDetails(recipient, id));
    }

    @PostMapping
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> create(@Valid @RequestBody CampaignCreateRequest req) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED).body(campaignService.createCampaign(recipient, req));
    }

    @PutMapping("/{id:\\d+}")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> update(@PathVariable Long id, @Valid @RequestBody CampaignUpdateRequest req) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.updateCampaign(recipient, id, req));
    }

    @PostMapping("/{id:\\d+}/submit")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> submit(@PathVariable Long id) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.submitForReview(recipient, id));
    }

    @PostMapping("/{id:\\d+}/publish")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> publish(@PathVariable Long id) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.publishApprovedCampaign(recipient, id));
    }

    @PatchMapping("/{id:\\d+}/consent")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> updateConsent(@PathVariable Long id, @Valid @RequestBody ConsentRequest req) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.updateConsent(recipient, id, req));
    }

    @PatchMapping("/{id:\\d+}/public-share")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<CampaignDetailResponse> updatePublicShare(@PathVariable Long id, @Valid @RequestBody PublicShareRequest req) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.updatePublicShare(recipient, id, req));
    }

    @PostMapping("/{id:\\d+}/cancel")
    public ResponseEntity<CampaignDetailResponse> cancel(@PathVariable Long id) {
        User actor = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(campaignService.cancelCampaign(actor, id));
    }
}
