package com.parihara.backend.controller;

import com.parihara.backend.dto.AuthDtos.AuthResponse;
import com.parihara.backend.dto.AuthDtos.LoginRequest;
import com.parihara.backend.dto.AuthDtos.RegisterRequest;
import com.parihara.backend.service.AuthAndUserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthAndUserService authAndUserService;

    public AuthController(AuthAndUserService authAndUserService) {
        this.authAndUserService = authAndUserService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authAndUserService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authAndUserService.login(request));
    }
}
