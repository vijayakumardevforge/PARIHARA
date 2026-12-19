package com.parihara.backend.entity;

import com.parihara.backend.entity.enums.EnteredByRole;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "support_updates")
public class SupportUpdate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unique_ref", nullable = false, unique = true, length = 40)
    private String uniqueRef;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    private Campaign campaign;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "entered_by_role", nullable = false, length = 20)
    private EnteredByRole enteredByRole;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(name = "acknowledgement_note", length = 500)
    private String acknowledgementNote;

    @Column(name = "is_verified", nullable = false)
    private boolean verified = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getUniqueRef() { return uniqueRef; }
    public void setUniqueRef(String uniqueRef) { this.uniqueRef = uniqueRef; }
    public Campaign getCampaign() { return campaign; }
    public void setCampaign(Campaign campaign) { this.campaign = campaign; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public EnteredByRole getEnteredByRole() { return enteredByRole; }
    public void setEnteredByRole(EnteredByRole enteredByRole) { this.enteredByRole = enteredByRole; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getAcknowledgementNote() { return acknowledgementNote; }
    public void setAcknowledgementNote(String acknowledgementNote) { this.acknowledgementNote = acknowledgementNote; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public Instant getCreatedAt() { return createdAt; }
}
