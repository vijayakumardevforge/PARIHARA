package com.parihara.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.parihara.backend.dto.AuthDtos.LoginRequest;
import com.parihara.backend.dto.AuthDtos.RegisterRequest;
import com.parihara.backend.dto.AuthDtos.UpdateRolesRequest;
import com.parihara.backend.dto.CampaignDtos.*;
import com.parihara.backend.dto.GovernanceDtos.ComplaintRequest;
import com.parihara.backend.dto.GovernanceDtos.ComplaintResolveRequest;
import com.parihara.backend.dto.SupportDtos.DonorAcknowledgementRequest;
import com.parihara.backend.dto.SupportDtos.ProgressMode;
import com.parihara.backend.dto.SupportDtos.ProgressUpdateRequest;
import com.parihara.backend.entity.Campaign;
import com.parihara.backend.entity.enums.CampaignStatus;
import com.parihara.backend.entity.enums.ComplaintStatus;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.repository.CampaignRepository;
import com.parihara.backend.service.CampaignService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Set;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class PariharaBackendIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CampaignRepository campaignRepository;

    @Autowired
    private CampaignService campaignService;

    @Test
    void fullEndToEndWorkflowEnforcesLifecyclePrivacyAndSecurityRules() throws Exception {
        // 1. Block self-assignment of ADMIN on public registration
        RegisterRequest badAdminReq = new RegisterRequest(
                "Fake Admin", "fakeadmin@test.local", "Password@123", null, Set.of(RoleName.ADMIN)
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badAdminReq)))
                .andExpect(status().isForbidden());

        // 2. Register dual-role user (Priya: Donor + Recipient) and Donor user (Rahul)
        String priyaToken = registerAndGetToken(
                "Priya", "priya@test.local", "Password@123", "9876543210",
                Set.of(RoleName.DONOR, RoleName.RECIPIENT)
        );
        String rahulToken = registerAndGetToken(
                "Rahul", "rahul@test.local", "Password@123", "9123456789",
                Set.of(RoleName.DONOR)
        );
        String adminToken = loginAndGetToken("admin@parihara.test", "AdminTest@123");

        // 3. Fetch active seeded categories
        MvcResult catRes = mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(4))))
                .andReturn();
        long categoryId = objectMapper.readTree(catRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        // 4. Priya creates a campaign draft (consentShareDetails = false initially)
        LocalDate deadline = LocalDate.now().plusDays(30);
        CampaignCreateRequest createReq = new CampaignCreateRequest(
                categoryId,
                "Priya Engineering Tuition Support",
                "Final year college fees",
                "Need financial help for final semester exam and tuition fees.",
                new BigDecimal("10000.00"),
                deadline,
                false,
                "9876543210",
                "priya@test.local",
                "Priya M",
                "123456789012",
                "SBIN0001234",
                "State Bank of India",
                "priya@okaxis"
        );
        MvcResult createdRes = mockMvc.perform(post("/api/campaigns")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn();
        long campaignId = objectMapper.readTree(createdRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Upload public campaign IMAGE and private IDENTITY document
        MockMultipartFile imageFile = new MockMultipartFile(
                "file", "banner.png", "image/png", "PNGDATA".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult imgRes = mockMvc.perform(multipart("/api/campaigns/" + campaignId + "/documents")
                        .file(imageFile)
                        .param("docType", "IMAGE")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isCreated())
                .andReturn();
        long imgDocId = objectMapper.readTree(imgRes.getResponse().getContentAsString()).get("id").asLong();

        MockMultipartFile idFile = new MockMultipartFile(
                "file", "id_proof.pdf", "application/pdf", "PDFDATA".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult idRes = mockMvc.perform(multipart("/api/campaigns/" + campaignId + "/documents")
                        .file(idFile)
                        .param("docType", "IDENTITY")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isCreated())
                .andReturn();
        long identityDocId = objectMapper.readTree(idRes.getResponse().getContentAsString()).get("id").asLong();

        MockMultipartFile qrFile = new MockMultipartFile(
                "file", "upi_qr.png", "image/png", "QRDATA".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult qrRes = mockMvc.perform(multipart("/api/campaigns/" + campaignId + "/documents")
                        .file(qrFile)
                        .param("docType", "UPI_QR")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isCreated())
                .andReturn();
        long qrDocId = objectMapper.readTree(qrRes.getResponse().getContentAsString()).get("id").asLong();

        // 6. Submit campaign -> PENDING_REVIEW; verify hidden from Rahul & public
        mockMvc.perform(post("/api/campaigns/" + campaignId + "/submit")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"));

        mockMvc.perform(get("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isForbidden());

        // 7. Admin starts review -> requests changes -> Priya edits & resubmits -> Admin approves -> ACTIVE
        mockMvc.perform(post("/api/admin/campaigns/" + campaignId + "/start-review")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"));

        mockMvc.perform(patch("/api/admin/campaigns/" + campaignId + "/decision")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AdminDecisionRequest(AdminDecisionAction.REQUEST_CHANGES, "Clarify fee receipt amount", true)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHANGES_REQUESTED"));

        mockMvc.perform(post("/api/campaigns/" + campaignId + "/submit")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"));

        mockMvc.perform(patch("/api/admin/campaigns/" + campaignId + "/decision")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AdminDecisionRequest(AdminDecisionAction.APPROVE, "Verified", true)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // 8. Private IDENTITY doc & UPI_QR triple-gate protection:
        //    - IDENTITY: always blocked for Rahul & anonymous (403)
        //    - UPI_QR: blocked for anonymous & Rahul when consent=false (403), revealed to Rahul only when consent=true (200)
        mockMvc.perform(get("/api/documents/" + identityDocId))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/documents/" + identityDocId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/documents/" + qrDocId))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/documents/" + qrDocId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/documents/" + identityDocId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/documents/" + imgDocId))
                .andExpect(status().isOk());

        // 9. Triple-Gate check:
        //    a) Anonymous -> directSupportDetails is null
        //    b) Logged-in Rahul while consent=false -> directSupportDetails is null
        //    c) Priya enables consent -> Rahul gets directSupportDetails; anonymous still gets null
        mockMvc.perform(get("/api/campaigns/" + campaignId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        mockMvc.perform(get("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        // Logging donor support claim while recipient consent=false must be blocked (400)
        mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements")
                        .header("Authorization", "Bearer " + rahulToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new DonorAcknowledgementRequest(new BigDecimal("1000.00"), "Should fail")
                        )))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/campaigns/" + campaignId + "/consent")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ConsentRequest(true))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/campaigns/" + campaignId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        mockMvc.perform(get("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directSupportDetails.bankIfsc").value("SBIN0001234"))
                .andExpect(jsonPath("$.directSupportDetails.contactPhone").value("9876543210"))
                .andExpect(jsonPath("$.directSupportDetails.upiId").value("priya@okaxis"))
                .andExpect(jsonPath("$.directSupportDetails.upiQrDocId").value(qrDocId));

        mockMvc.perform(get("/api/documents/" + qrDocId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/documents/" + qrDocId))
                .andExpect(status().isForbidden());

        // 10. Major edit on ACTIVE campaign forces PENDING_REVIEW & hides campaign
        CampaignUpdateRequest majorEdit = new CampaignUpdateRequest(
                categoryId,
                "Priya Engineering Tuition Support",
                "Updated tuition + hostel fees",
                "Need financial help for final semester exam and tuition fees.",
                new BigDecimal("12000.00"),
                deadline,
                true,
                "9876543210",
                "priya@test.local",
                "Priya M",
                "123456789012",
                "SBIN0001234",
                "State Bank of India",
                "priya@okaxis"
        );
        mockMvc.perform(put("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(majorEdit)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"));

        mockMvc.perform(patch("/api/admin/campaigns/" + campaignId + "/decision")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AdminDecisionRequest(AdminDecisionAction.APPROVE, "Re-verified", true)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // 11. Donor acknowledgement: self-acknowledgement by Priya blocked; Rahul succeeds & PII masked
        mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new DonorAcknowledgementRequest(new BigDecimal("2000.00"), "Self test")
                        )))
                .andExpect(status().isBadRequest());

        MvcResult rahulAckRes = mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements")
                        .header("Authorization", "Bearer " + rahulToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new DonorAcknowledgementRequest(new BigDecimal("5000.00"), "Transferred via NEFT")
                        )))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verified").value(false))
                .andExpect(jsonPath("$.supporterLabel", startsWith("Anonymous Supporter")))
                .andReturn();
        long rahulAckId = objectMapper.readTree(rahulAckRes.getResponse().getContentAsString()).get("id").asLong();

        // Recipient views claims (sender name shown, email/phone hidden) & confirms receipt -> verified=true
        mockMvc.perform(get("/api/recipient/acknowledgements")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].verified").value(false))
                .andExpect(jsonPath("$[0].supporterLabel", startsWith("Rahul (")));

        mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements/" + rahulAckId + "/verify")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmReceived\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true))
                .andExpect(jsonPath("$.campaignReportedReceivedAmount").value(5000.0));

        // Bogus claim rejected by recipient -> deleted cleanly
        MvcResult fakeAckRes = mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements")
                        .header("Authorization", "Bearer " + rahulToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new DonorAcknowledgementRequest(new BigDecimal("999.00"), "Fake entry")
                        )))
                .andExpect(status().isCreated())
                .andReturn();
        long fakeAckId = objectMapper.readTree(fakeAckRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/campaigns/" + campaignId + "/acknowledgements/" + fakeAckId + "/verify")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmReceived\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.confirmed").value(false));

        MvcResult ackList = mockMvc.perform(get("/api/campaigns/" + campaignId + "/acknowledgements")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(ackList.getResponse().getContentAsString().contains("rahul@test.local"));
        assertFalse(ackList.getResponse().getContentAsString().contains("9123456789"));

        // 12. Complaint & suspension flow
        MvcResult compRes = mockMvc.perform(post("/api/campaigns/" + campaignId + "/complaints")
                        .header("Authorization", "Bearer " + rahulToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ComplaintRequest("Verify fee memo", "Checking deadline clarity")
                        )))
                .andExpect(status().isCreated())
                .andReturn();
        long complaintId = objectMapper.readTree(compRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/complaints/" + complaintId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ComplaintResolveRequest(ComplaintStatus.INVESTIGATING, "Checking receipt", true)
                        )))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/campaigns/" + campaignId + "/decision")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AdminDecisionRequest(AdminDecisionAction.RESUME, "Issue cleared", true)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // 13. Priya updates received amount -> hits target -> COMPLETED -> details no longer promoted
        mockMvc.perform(patch("/api/campaigns/" + campaignId + "/progress")
                        .header("Authorization", "Bearer " + priyaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ProgressUpdateRequest(new BigDecimal("12000.00"), ProgressMode.SET_TOTAL, "Full target received")
                        )))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/campaigns/" + campaignId)
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        // 14. Admin stats, audit logs, and user notifications
        mockMvc.perform(get("/api/admin/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCampaigns").value(1))
                .andExpect(jsonPath("$.campaignsByStatus.COMPLETED").value(1));

        mockMvc.perform(get("/api/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", not(empty())));

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + priyaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", greaterThan(0)));

        // 15. Account deactivation & deletion/anonymization + security guards
        // Admin cannot deactivate own admin account
        long adminId = objectMapper.readTree(
                mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + adminToken))
                        .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).get("id").asLong();
        mockMvc.perform(patch("/api/admin/users/" + adminId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountStatus\":\"DEACTIVATED\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/users/me")
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk());

        // Stale deleted-user JWT must not crash public endpoints or throw unhandled filter exception
        mockMvc.perform(get("/api/campaigns")
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("rahul@test.local", "Password@123"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void roleToggleManualPublishExpiryAndCancelWorkAsSpecified() throws Exception {
        String userToken = registerAndGetToken(
                "Dual User", "dual@test.local", "Password@123", "9000011111", Set.of(RoleName.DONOR)
        );
        String adminToken = loginAndGetToken("admin@parihara.test", "AdminTest@123");

        // Upgrade single account to DONOR + RECIPIENT
        MvcResult roleRes = mockMvc.perform(patch("/api/users/me/roles")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateRolesRequest(Set.of(RoleName.DONOR, RoleName.RECIPIENT))
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.roles", hasItems("DONOR", "RECIPIENT")))
                .andReturn();
        String dualToken = objectMapper.readTree(roleRes.getResponse().getContentAsString()).get("token").asText();

        long categoryId = objectMapper.readTree(
                mockMvc.perform(get("/api/categories")).andReturn().getResponse().getContentAsString()
        ).get(0).get("id").asLong();

        // Create campaign, submit, approve with autoActivate=false -> APPROVED, then publish -> ACTIVE
        CampaignCreateRequest req1 = new CampaignCreateRequest(
                categoryId, "Medical Emergency Fund", "Surgery costs", "Urgent surgery support",
                new BigDecimal("50000.00"), LocalDate.now().plusDays(15), true,
                "9000011111", "dual@test.local", "Dual User", "9988776655", "HDFC0001111", "HDFC Bank", null
        );
        long c1Id = objectMapper.readTree(
                mockMvc.perform(post("/api/campaigns")
                                .header("Authorization", "Bearer " + dualToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(req1)))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()
        ).get("id").asLong();

        // Empty submission without documents must fail; uploading doc then allows submit
        mockMvc.perform(post("/api/campaigns/" + c1Id + "/submit")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile proofDoc = new MockMultipartFile(
                "file", "id_card.pdf", "application/pdf", "PDFDATA".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(proofDoc)
                        .param("docType", "IDENTITY")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/campaigns/" + c1Id + "/submit")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/admin/campaigns/" + c1Id + "/decision")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new AdminDecisionRequest(AdminDecisionAction.APPROVE, "Verified", false)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(post("/api/campaigns/" + c1Id + "/publish")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.publicShareEnabled").value(false));

        // On ACTIVE campaign: IMAGE and UPI_QR can still be updated, while IDENTITY/MEDICAL/FINANCIAL remain locked
        MockMultipartFile coverImg = new MockMultipartFile(
                "file", "cover.jpg", "image/jpeg", "JPGDATA".getBytes(StandardCharsets.UTF_8)
        );
        MockMultipartFile qrImg = new MockMultipartFile(
                "file", "upi_qr.png", "image/png", "PNGDATA".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(coverImg)
                        .param("docType", "IMAGE")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isCreated());
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(qrImg)
                        .param("docType", "UPI_QR")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isCreated());
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(proofDoc)
                        .param("docType", "IDENTITY")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(proofDoc)
                        .param("docType", "MEDICAL")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/campaigns/" + c1Id + "/documents")
                        .file(proofDoc)
                        .param("docType", "FINANCIAL")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isBadRequest());

        String c1Ref = campaignRepository.findById(c1Id).orElseThrow().getUniqueRef();
        mockMvc.perform(get("/api/campaigns/share/" + c1Ref))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/campaigns/" + c1Id + "/public-share")
                        .header("Authorization", "Bearer " + dualToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"publicShareEnabled\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publicShareEnabled").value(true));

        // Normal /api/campaigns/{id} stays triple-gated for logged-out visitors,
        // while /api/campaigns/share/{ref} reveals directSupportDetails ONLY for this shared campaign
        mockMvc.perform(get("/api/campaigns/" + c1Id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        mockMvc.perform(get("/api/campaigns/share/" + c1Ref))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(c1Id))
                .andExpect(jsonPath("$.publicShareEnabled").value(true))
                .andExpect(jsonPath("$.directSupportDetails.bankAccountNumber").value("9988776655"));

        // Backdate deadline in DB and invoke expiry check -> EXPIRED -> directSupportDetails hidden
        Campaign c1 = campaignRepository.findById(c1Id).orElseThrow();
        c1.setDeadline(LocalDate.now().minusDays(1));
        campaignRepository.save(c1);

        int expiredCount = campaignService.expireOverdueCampaigns();
        assertTrue(expiredCount >= 1);

        mockMvc.perform(get("/api/campaigns/" + c1Id)
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EXPIRED"))
                .andExpect(jsonPath("$.directSupportDetails").value(nullValue()));

        // Create second draft and cancel it
        long c2Id = objectMapper.readTree(
                mockMvc.perform(post("/api/campaigns")
                                .header("Authorization", "Bearer " + dualToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(req1)))
                        .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()
        ).get("id").asLong();

        mockMvc.perform(post("/api/campaigns/" + c2Id + "/cancel")
                        .header("Authorization", "Bearer " + dualToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void httpProtocolAndRoutingEdgeCasesReturnProper4xxStatuses() throws Exception {
        String userToken = registerAndGetToken(
                "Edge User", "edge@test.local", "Password@123", null, Set.of(RoleName.DONOR, RoleName.RECIPIENT)
        );

        // Malformed JSON -> 400
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest());

        // Invalid enum in JSON -> 400
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"email\":\"x@test.local\",\"password\":\"Password@123\",\"roles\":[\"SUPERUSER\"]}"))
                .andExpect(status().isBadRequest());

        // Invalid query param enum -> 400
        mockMvc.perform(get("/api/campaigns?status=BOGUS"))
                .andExpect(status().isBadRequest());

        // Non-numeric campaign path -> 404
        mockMvc.perform(get("/api/campaigns/not-a-number"))
                .andExpect(status().isNotFound());

        // Unsupported HTTP method -> 405
        mockMvc.perform(delete("/api/categories")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isMethodNotAllowed());

        // Unsupported media type -> 415
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("plain text"))
                .andExpect(status().isUnsupportedMediaType());

        // Missing multipart part -> 400
        mockMvc.perform(multipart("/api/campaigns/1/documents")
                        .param("docType", "IDENTITY")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isBadRequest());

        // Unknown payment endpoint -> 404
        mockMvc.perform(post("/api/payments/upi")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNotFound());
    }

    private String registerAndGetToken(String name, String email, String password, String phone, Set<RoleName> roles) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, password, phone, roles);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        assertNotNull(json.get("token").asText());
        return json.get("token").asText();
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        LoginRequest req = new LoginRequest(email, password);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }
}
