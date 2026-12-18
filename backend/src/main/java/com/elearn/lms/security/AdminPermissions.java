package com.elearn.lms.security;

import java.util.Locale;
import java.util.Set;

/** Administrative scopes are checked against the current database value on every request. */
public enum AdminPermissions {
    ALL, CONTENT_MANAGER, USER_MANAGER, READ_ONLY;

    public static AdminPermissions stored(String value) {
        // Older administrators predate the scope field and retain their existing full access.
        if (value == null || value.isBlank()) return ALL;
        try { return valueOf(value.trim().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException ignored) { return READ_ONLY; }
    }
    public static String validate(String value) {
        if (value == null || value.isBlank()) return ALL.name();
        try { return valueOf(value.trim().toUpperCase(Locale.ROOT)).name(); }
        catch (IllegalArgumentException ex) { throw new IllegalArgumentException("Choose a valid administrator access level"); }
    }
    public boolean allows(String method, String path) {
        if (this == ALL || !path.startsWith("/api/")) return true;
        // Only full administrators can inspect or modify administrator accounts and scopes.
        if (section(path, "admins")) return false;
        if (Set.of("GET", "HEAD", "OPTIONS").contains(method)) return true;
        if (path.equals("/api/quizzes/attempt")) return false; // Content editing does not include submitting learner attempts.
        return switch (this) {
            case CONTENT_MANAGER -> Set.of("courses", "categories", "course-modules", "course-contents", "quizzes").stream().anyMatch(name -> section(path, name));
            case USER_MANAGER -> Set.of("students", "instructors", "enrollments").stream().anyMatch(name -> section(path, name));
            default -> false;
        };
    }
    private static boolean section(String path, String name) {
        return path.equals("/api/" + name) || path.startsWith("/api/" + name + "/");
    }
}
