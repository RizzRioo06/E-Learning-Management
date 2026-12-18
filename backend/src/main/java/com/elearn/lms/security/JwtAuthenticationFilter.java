package com.elearn.lms.security;

import com.elearn.lms.repository.AdminRepository;
import com.elearn.lms.repository.StudentRepository;
import com.elearn.lms.repository.InstructorRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwt;
    private final AdminRepository admins;
    private final StudentRepository students;
    private final InstructorRepository instructors;

    public JwtAuthenticationFilter(JwtService jwt, AdminRepository admins, StudentRepository students, InstructorRepository instructors) {
        this.jwt = jwt; this.admins = admins; this.students = students; this.instructors = instructors;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ") || request.getMethod().equals("OPTIONS") || isLogin(request)) {
            chain.doFilter(request, response); return;
        }
        try {
            Claims claims = jwt.parse(header.substring(7));
            String role = claims.get("role", String.class);
            if (role == null) throw new IllegalArgumentException();
            String idClaim = switch (role) { case "ADMIN" -> "adminId"; case "STUDENT" -> "studentId"; case "INSTRUCTOR" -> "instructorId"; default -> throw new IllegalArgumentException(); };
            Object value = claims.get(idClaim);
            if (!(value instanceof Number number) || number.longValue() <= 0) throw new IllegalArgumentException();
            Long id = number.longValue();
            AccountPrincipal principal = switch (role) {
                case "ADMIN" -> admins.findById(id).map(a -> new AccountPrincipal(role, a.getAdminId(), a.getEmail(), a.getPasswordHash(), a.getPermissions())).orElseThrow(IllegalArgumentException::new);
                case "STUDENT" -> students.findById(id).map(a -> new AccountPrincipal(role, a.getId(), a.getEmail(), a.getPasswordHash())).orElseThrow(IllegalArgumentException::new);
                case "INSTRUCTOR" -> instructors.findById(id).map(a -> new AccountPrincipal(role, a.getId(), a.getEmail(), a.getPasswordHash())).orElseThrow(IllegalArgumentException::new);
                default -> throw new IllegalArgumentException();
            };
            if (!jwt.matchesAccount(claims, principal)) throw new IllegalArgumentException();
            String path = request.getRequestURI().substring(request.getContextPath().length());
            if ("ADMIN".equals(role) && !AdminPermissions.stored(principal.permissions()).allows(request.getMethod(), path)) {
                response.setStatus(403); response.setContentType("application/json");
                response.getWriter().write("{\"success\":false,\"message\":\"Your administrator access level does not allow this action\",\"accessLevel\":\"" + AdminPermissions.stored(principal.permissions()).name() + "\"}");
                return;
            }
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
            SecurityContextHolder.setContext(context);
        } catch (JwtException | IllegalArgumentException ex) {
            SecurityContextHolder.clearContext();
            response.setStatus(401); response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"message\":\"Invalid or expired token; please sign in again\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private boolean isLogin(HttpServletRequest request) {
        if (!request.getMethod().equals("POST")) return false;
        return java.util.Set.of("/api/admins/auth/login", "/api/auth/student/login", "/api/auth/student/signup", "/api/auth/student/forgot-password", "/api/auth/student/reset-password", "/api/auth/instructor/login", "/api/auth/instructor/signup", "/api/auth/instructor/forgot-password", "/api/auth/instructor/reset-password").contains(request.getRequestURI().substring(request.getContextPath().length()));
    }
}
