package com.parihara.backend.security;

import com.parihara.backend.entity.User;
import com.parihara.backend.exception.ForbiddenOperationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class CurrentUserProvider {

    public Optional<User> getOptionalUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof PariharaUserDetails details) {
            return Optional.of(details.getUser());
        }
        return Optional.empty();
    }

    public User requireCurrentUser() {
        return getOptionalUser()
                .orElseThrow(() -> new ForbiddenOperationException("Authentication required"));
    }
}
