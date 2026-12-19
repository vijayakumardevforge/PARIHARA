package com.parihara.backend.service;

import com.parihara.backend.dto.CategoryDtos.CategoryRequest;
import com.parihara.backend.dto.CategoryDtos.CategoryResponse;
import com.parihara.backend.entity.Category;
import com.parihara.backend.exception.ConflictException;
import com.parihara.backend.exception.ResourceNotFoundException;
import com.parihara.backend.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final AuditService auditService;

    public CategoryService(CategoryRepository categoryRepository, AuditService auditService) {
        this.categoryRepository = categoryRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listActive() {
        return categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listAllForAdmin() {
        return categoryRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CategoryResponse create(Long adminId, CategoryRequest req) {
        String name = req.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Category already exists: " + name);
        }
        Category c = new Category();
        c.setName(name);
        c.setDescription(req.description() != null ? req.description().trim() : null);
        c.setActive(req.active() == null || req.active());
        Category saved = categoryRepository.save(c);
        auditService.record(adminId, "CATEGORY", saved.getId(), "CREATE", null, saved.getName(), null);
        return toResponse(saved);
    }

    @Transactional
    public CategoryResponse update(Long adminId, Long id, CategoryRequest req) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        String name = req.name().trim();
        categoryRepository.findByNameIgnoreCase(name)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> { throw new ConflictException("Category name already used: " + name); });

        String prev = c.getName();
        c.setName(name);
        c.setDescription(req.description() != null ? req.description().trim() : null);
        if (req.active() != null) {
            c.setActive(req.active());
        }
        Category saved = categoryRepository.save(c);
        auditService.record(adminId, "CATEGORY", saved.getId(), "UPDATE", prev, saved.getName(), null);
        return toResponse(saved);
    }

    private CategoryResponse toResponse(Category c) {
        return new CategoryResponse(c.getId(), c.getName(), c.getDescription(), c.isActive());
    }
}
