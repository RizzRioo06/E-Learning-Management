package com.elearn.lms.security;

import com.elearn.lms.repository.*;
import java.util.Objects;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Central object-level authorization for controller method-security checks. */
@Component("access")
public class AccessControl {
    private final CourseRepository courses;
    private final CourseModuleRepository modules;
    private final CourseContentRepository contents;
    private final QuizRepository quizzes;
    private final EnrollmentRepository enrollments;
    private final CertificateRepository certificates;

    public AccessControl(CourseRepository courses, CourseModuleRepository modules, CourseContentRepository contents,
                         QuizRepository quizzes, EnrollmentRepository enrollments, CertificateRepository certificates) {
        this.courses = courses; this.modules = modules; this.contents = contents; this.quizzes = quizzes;
        this.enrollments = enrollments; this.certificates = certificates;
    }
    public AccountPrincipal account() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof AccountPrincipal account ? account : null;
    }
    public boolean admin() { return account() != null && "ADMIN".equals(account().role()); }
    public boolean self(String role, Long id) {
        var account = account();
        return admin() || (account != null && role.equals(account.role()) && Objects.equals(id, account.id()));
    }
    public boolean assignInstructor(Long id) { return id != null && self("INSTRUCTOR", id); }
    public boolean manageCourse(Long id) {
        return id != null && (admin() || courses.findById(id).map(c -> self("INSTRUCTOR", c.getInstructorId())).orElse(false));
    }
    public boolean readCourse(Long id) {
        return id != null && courses.findById(id).map(c -> "Published".equalsIgnoreCase(c.getStatus()) || manageCourse(id)).orElse(false);
    }
    public boolean learnCourse(Long id) {
        var account = account();
        return id != null && (manageCourse(id) || (account != null && "STUDENT".equals(account.role())
            && enrollments.existsByStudentIdAndCourseId(account.id(), id)));
    }
    public boolean manageModule(Long id) { return id != null && modules.findById(id).map(m -> manageCourse(m.getCourseId())).orElse(false); }
    public boolean readModule(Long id) { return id != null && modules.findById(id).map(m -> learnCourse(m.getCourseId())).orElse(false); }
    public boolean manageContent(Long id) { return id != null && contents.findById(id).map(c -> manageModule(c.getModuleId())).orElse(false); }
    public boolean readContent(Long id) { return id != null && contents.findById(id).map(c -> readModule(c.getModuleId())).orElse(false); }
    public boolean manageQuiz(Long id) { return id != null && quizzes.findById(id).map(q -> manageContent(q.getContentId())).orElse(false); }
    public boolean readQuiz(Long id) { return id != null && quizzes.findById(id).map(q -> readContent(q.getContentId())).orElse(false); }
    public boolean studentCourse(Long studentId, Long courseId) {
        return admin() || (self("STUDENT", studentId) && learnCourse(courseId)) ||
            (manageCourse(courseId) && enrollments.existsByStudentIdAndCourseId(studentId, courseId));
    }
    public boolean studentProfile(Long studentId) {
        return self("STUDENT", studentId) || (studentId != null && enrollments.findByStudentId(studentId).stream().anyMatch(e -> manageCourse(e.getCourseId())));
    }
    public boolean readEnrollment(Long id) {
        return id != null && enrollments.findById(id).map(e -> self("STUDENT", e.getStudentId()) || manageCourse(e.getCourseId())).orElse(false);
    }
    public boolean readCertificate(Long id) {
        return id != null && certificates.findById(id).map(c -> self("STUDENT", c.getStudentId()) || manageCourse(c.getCourseId())).orElse(false);
    }
    public boolean studentQuiz(Long studentId, Long quizId) {
        return manageQuiz(quizId) || (self("STUDENT", studentId) && readQuiz(quizId));
    }
}
