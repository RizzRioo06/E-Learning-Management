package com.elearn.lms.security;

import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/** A database identity is the role and ID together; IDs overlap between tables. */
public record AccountPrincipal(String role, Long id, String email, String passwordHash, String permissions) implements UserDetails {
    public AccountPrincipal(String role, Long id, String email, String passwordHash) {
        this(role, id, email, passwordHash, null);
    }
    @Override public String getUsername() { return email; }
    @Override public String getPassword() { return passwordHash; }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return true; }
    @Override public String toString() { return "AccountPrincipal[role=" + role + ", id=" + id + "]"; }
}
