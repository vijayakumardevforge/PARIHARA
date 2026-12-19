package com.parihara.backend.entity;

import com.parihara.backend.entity.enums.RoleName;
import jakarta.persistence.*;

import java.util.Objects;

@Entity
@Table(name = "user_roles", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"user_id", "role"})
})
public class UserRole {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoleName role;

    public UserRole() {}

    public UserRole(User user, RoleName role) {
        this.user = user;
        this.role = role;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public RoleName getRole() { return role; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof UserRole that)) return false;
        return role == that.role && Objects.equals(
                user != null ? user.getId() : null,
                that.user != null ? that.user.getId() : null
        );
    }

    @Override
    public int hashCode() {
        return Objects.hash(role);
    }
}
