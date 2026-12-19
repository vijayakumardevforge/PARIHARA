package com.parihara.backend.controller;

import com.parihara.backend.dto.CategoryDtos.CategoryRequest;
import com.parihara.backend.dto.CategoryDtos.CategoryResponse;
import com.parihara.backend.entity.User;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.CategoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CategoryController {

    private final CategoryService categoryService;
    private final CurrentUserProvider currentUserProvider;

    public CategoryController(CategoryService categoryService, CurrentUserProvider currentUserProvider) {
        this.categoryService = categoryService;
        this.currentUserProvider = currentUserProvider;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryResponse>> listActive() {
        return ResponseEntity.ok(categoryService.listActive());
    }

    @GetMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<CategoryResponse>> listAllAdmin() {
        return ResponseEntity.ok(categoryService.listAllForAdmin());
    }

    @PostMapping("/admin/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CategoryResponse> create(@Valid @RequestBody CategoryRequest req) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.create(admin.getId(), req));
    }

    @PutMapping("/admin/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CategoryResponse> update(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
        User admin = currentUserProvider.requireCurrentUser();
        return ResponseEntity.ok(categoryService.update(admin.getId(), id, req));
    }
}
