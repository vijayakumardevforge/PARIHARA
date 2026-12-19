package com.parihara.backend.dto;

import com.parihara.backend.entity.enums.AccountStatus;
import com.parihara.backend.entity.enums.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 30) String phone,
            Set<RoleName> roles
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UpdateRolesRequest(
            @NotEmpty Set<RoleName> roles
    ) {}

    public record UserProfileResponse(
            Long id,
            String fullName,
            String email,
            String phone,
            AccountStatus accountStatus,
            Set<RoleName> roles,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserProfileResponse user
    ) {}
}
