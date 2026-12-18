package com.elearn.lms.config;

import com.elearn.lms.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {
    @Bean
    org.springframework.boot.web.servlet.FilterRegistrationBean<JwtAuthenticationFilter> jwtRegistration(JwtAuthenticationFilter jwt) {
        var registration = new org.springframework.boot.web.servlet.FilterRegistrationBean<>(jwt);
        registration.setEnabled(false); // Run only inside Spring Security's filter chain.
        return registration;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationFilter jwt) throws Exception {
        return http.csrf(csrf -> csrf.disable()).cors(Customizer.withDefaults())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/error", "/health").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/admins/auth/login",
                    "/api/auth/student/signup", "/api/auth/student/login", "/api/auth/student/forgot-password", "/api/auth/student/reset-password",
                    "/api/auth/instructor/signup", "/api/auth/instructor/login", "/api/auth/instructor/forgot-password", "/api/auth/instructor/reset-password").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/courses", "/api/courses/**", "/api/categories", "/api/categories/**",
                    "/api/course-contents/files/**", "/api/certificates/verify/**").permitAll()
                .requestMatchers("/api/admins", "/api/admins/**").hasRole("ADMIN")
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req, res, ex) -> {
                    res.setStatus(401); res.setContentType("application/json");
                    res.getWriter().write("{\"success\":false,\"message\":\"Authentication required\"}");
                })
                .accessDeniedHandler((req, res, ex) -> {
                    res.setStatus(403); res.setContentType("application/json");
                    res.getWriter().write("{\"success\":false,\"message\":\"Access denied\"}");
                }))
            .addFilterBefore(jwt, UsernamePasswordAuthenticationFilter.class).build();
    }
}
