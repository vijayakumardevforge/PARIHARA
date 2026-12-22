package com.parihara.backend.controller;

import com.parihara.backend.dto.AuthDtos.AuthResponse;
import com.parihara.backend.dto.AuthDtos.UpdateRolesRequest;
import com.parihara.backend.dto.AuthDtos.UserProfileResponse;
import com.parihara.backend.dto.SupportDtos.RecipientSupportClaimResponse;
import com.parihara.backend.dto.SupportDtos.SupportedCampaignResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.AuthAndUserService;
import com.parihara.backend.service.SupportProgressService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class UserController {

    private final CurrentUserProvider currentUserProvider;
    private final AuthAndUserService authAndUserService;
    private final SupportProgressService supportProgressService;

    public UserController(
            CurrentUserProvider currentUserProvider,
            AuthAndUserService authAndUserService,
            SupportProgressService supportProgressService
    ) {
        this.currentUserProvider = currentUserProvider;
        this.authAndUserService = authAndUserService;
        this.supportProgressService = supportProgressService;
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserProfileResponse> getProfile() {
        User current = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(authAndUserService.getProfile(current.getId()));
    }

    @PatchMapping("/users/me/roles")
    public ResponseEntity<AuthResponse> updateRoles(@Valid @RequestBody UpdateRolesRequest request) {
        User current = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(authAndUserService.updateRoles(current.getId(), request));
    }

    @PostMapping("/users/me/deactivate")
    public ResponseEntity<UserProfileResponse> deactivate() {
        User current = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(authAndUserService.deactivateAccount(current.getId()));
    }

    @DeleteMapping("/users/me")
    public ResponseEntity<Map<String, String>> deleteAccount() {
        User current = currentUserProvider.requireCurrentUser();
        authAndUserService.deleteAndAnonymizeAccount(current.getId());
        return ResponseEntity.ok(Map.of("message", "Account deleted and personal information anonymized"));
    }

    @GetMapping("/donor/supported-campaigns")
    @PreAuthorize("hasRole('DONOR')")
    public ResponseEntity<List<SupportedCampaignResponse>> getSupportedCampaigns() {
        User current = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(supportProgressService.listDonorSupportedCampaigns(current));
    }

    @GetMapping("/recipient/acknowledgements")
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<List<RecipientSupportClaimResponse>> getRecipientClaims() {
        User current = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(supportProgressService.listRecipientClaims(current));
    }
}
