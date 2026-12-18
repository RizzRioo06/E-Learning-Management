package com.elearn.lms.config;

import com.elearn.lms.dto.AdminRequest;
import com.elearn.lms.repository.AdminRepository;
import com.elearn.lms.service.AdminService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Explicit local/server setup; never exposes an unauthenticated admin-creation API. */
@Component
@org.springframework.context.annotation.Profile("!demo")
public class BootstrapAdmin implements ApplicationRunner {
    private final AdminRepository admins;
    private final AdminService service;
    private final String email;
    private final String password;
    public BootstrapAdmin(AdminRepository admins, AdminService service,
            @Value("${app.bootstrap-admin.email:}") String email,
            @Value("${app.bootstrap-admin.password:}") String password) {
        this.admins = admins; this.service = service; this.email = email; this.password = password;
    }
    @Override
    public void run(ApplicationArguments args) {
        if (admins.count() > 0 || (email.isBlank() && password.isBlank())) return;
        if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || password.length() < 12
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Set a valid BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD of 12–72 bytes, or leave both unset");
        }
        service.createAdmin(new AdminRequest("Platform", "Admin", email.trim(), password, "ALL"));
    }
}
