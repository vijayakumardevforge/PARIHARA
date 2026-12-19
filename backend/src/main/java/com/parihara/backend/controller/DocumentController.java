package com.parihara.backend.controller;

import com.parihara.backend.dto.CampaignDtos.DocumentMetadataResponse;
import com.parihara.backend.entity.CampaignDocument;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.DocumentType;
import com.parihara.backend.security.CurrentUserProvider;
import com.parihara.backend.service.DocumentService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DocumentController {

    private final DocumentService documentService;
    private final CurrentUserProvider currentUserProvider;

    public DocumentController(DocumentService documentService, CurrentUserProvider currentUserProvider) {
        this.documentService = documentService;
        this.currentUserProvider = currentUserProvider;
    }

    @PostMapping(value = "/campaigns/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('RECIPIENT')")
    public ResponseEntity<DocumentMetadataResponse> upload(
            @PathVariable Long id,
            @RequestParam DocumentType docType,
            @RequestParam("file") MultipartFile file
    ) {
        User recipient = currentUserProvider.requireCurrentUser();
        return ResponseEntity.status(HttpStatus.CREATED).body(documentService.upload(recipient, id, docType, file));
    }

    @GetMapping("/campaigns/{id}/documents")
    public ResponseEntity<List<DocumentMetadataResponse>> listMetadata(@PathVariable Long id) {
        User viewer = currentUserProvider.getOptionalUser().orElse(null);
        return ResponseEntity.ok(documentService.listMetadata(id, viewer));
    }

    @GetMapping("/documents/{docId}")
    public ResponseEntity<byte[]> download(@PathVariable Long docId) {
        User viewer = currentUserProvider.getOptionalUser().orElse(null);
        CampaignDocument doc = documentService.loadAuthorizedDocument(docId, viewer);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(doc.getContentType()));
        headers.setContentDisposition(ContentDisposition.inline().filename(doc.getFileName()).build());
        return new ResponseEntity<>(doc.getFileData(), headers, HttpStatus.OK);
    }
}
