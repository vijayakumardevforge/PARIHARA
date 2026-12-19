package com.parihara.backend.service;

import com.parihara.backend.dto.AuthDtos.*;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.UserRole;
import com.parihara.backend.entity.enums.AccountStatus;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.exception.BadRequestException;
import com.parihara.backend.exception.ConflictException;
import com.parihara.backend.exception.ForbiddenOperationException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.UserRepository;
import com.parihara.backend.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthAndUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final AuditService auditService;

    public AuthAndUserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.auditService = auditService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        Set<RoleName> requestedRoles = sanitizeSelfAssignableRoles(request.roles(), EnumSet.of(RoleName.DONOR));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        user.setAccountStatus(AccountStatus.ACTIVE);
        requestedRoles.forEach(user::addRole);

        User saved = userRepository.save(user);
        auditService.record(saved.getId(), "USER", saved.getId(), "REGISTER",
                null, AccountStatus.ACTIVE.name(), "Registered roles: " + requestedRoles);

        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, "Bearer", toProfile(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenOperationException("Account is deactivated or deleted");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", toProfile(user));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long userId) {
        User user = findActiveOrThrow(userId);
        return toProfile(user);
    }

    @Transactional
    public AuthResponse updateRoles(Long userId, UpdateRolesRequest request) {
        User user = findActiveOrThrow(userId);
        Set<RoleName> newSelfRoles = sanitizeSelfAssignableRoles(request.roles(), null);
        if (newSelfRoles.isEmpty()) {
            throw new BadRequestException("At least one role (DONOR or RECIPIENT) is required");
        }

        boolean hadAdmin = user.hasRole(RoleName.ADMIN);
        String prevRoles = user.getRoles().stream().map(r -> r.getRole().name()).sorted().collect(Collectors.joining(","));

        user.getRoles().removeIf(r -> r.getRole() != RoleName.ADMIN && !newSelfRoles.contains(r.getRole()));
        newSelfRoles.forEach(user::addRole);
        if (hadAdmin) {
            user.addRole(RoleName.ADMIN);
        }

        User saved = userRepository.save(user);
        String nextRoles = saved.getRoles().stream().map(r -> r.getRole().name()).sorted().collect(Collectors.joining(","));
        auditService.record(saved.getId(), "USER", saved.getId(), "UPDATE_ROLES", prevRoles, nextRoles, "Updated roles");

        String refreshedToken = jwtService.generateToken(saved);
        return new AuthResponse(refreshedToken, "Bearer", toProfile(saved));
    }

    @Transactional
    public UserProfileResponse deactivateAccount(Long userId) {
        User user = findActiveOrThrow(userId);
        AccountStatus prev = user.getAccountStatus();
        user.setAccountStatus(AccountStatus.DEACTIVATED);
        User saved = userRepository.save(user);
        auditService.record(userId, "USER", userId, "ACCOUNT_DEACTIVATE",
                prev.name(), AccountStatus.DEACTIVATED.name(), "User requested account deactivation");
        return toProfile(saved);
    }

    @Transactional
    public void deleteAndAnonymizeAccount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        AccountStatus prev = user.getAccountStatus();
        if (prev == AccountStatus.DELETED) {
            throw new BadRequestException("Account is already deleted");
        }
        user.setAccountStatus(AccountStatus.DELETED);
        user.setFullName("Deleted User #" + user.getId());
        user.setEmail("deleted_user_" + user.getId() + "@anonymized.local");
        user.setPhone(null);
        user.setPasswordHash(passwordEncoder.encode("DELETED-" + System.nanoTime()));
        userRepository.save(user);

        auditService.record(userId, "USER", userId, "ACCOUNT_DELETE_ANONYMIZE",
                prev.name(), AccountStatus.DELETED.name(), "User PII anonymized; campaign and audit records retained");
    }

    public UserProfileResponse toProfile(User user) {
        Set<RoleName> roleNames = user.getRoles().stream()
                .map(UserRole::getRole)
                .collect(Collectors.toSet());
        return new UserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAccountStatus(),
                roleNames,
                user.getCreatedAt()
        );
    }

    private User findActiveOrThrow(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenOperationException("Account is not active");
        }
        return user;
    }

    private Set<RoleName> sanitizeSelfAssignableRoles(Set<RoleName> roles, Set<RoleName> defaultRoles) {
        if (roles == null || roles.isEmpty()) {
            return defaultRoles != null ? defaultRoles : Set.of();
        }
        if (roles.contains(RoleName.ADMIN)) {
            throw new ForbiddenOperationException("ADMIN role cannot be self-assigned");
        }
        return EnumSet.copyOf(roles);
    }
}
