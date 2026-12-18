package com.elearn.lms.service;

import com.elearn.lms.entity.CourseContent;
import com.elearn.lms.repository.*;
import org.springframework.stereotype.Service;
import java.util.Objects;

/** Completion is derived from enrolled students' actual course contents, never a client status. */
@Service
public class CompletionPolicy {
    private final EnrollmentRepository enrollments;
    private final CourseModuleRepository modules;
    private final CourseContentRepository contents;
    private final StudentProgressRepository progress;
    private final QuizRepository quizzes;
    private final QuizAttemptRepository attempts;

    public CompletionPolicy(EnrollmentRepository enrollments, CourseModuleRepository modules,
                            CourseContentRepository contents, StudentProgressRepository progress,
                            QuizRepository quizzes, QuizAttemptRepository attempts) {
        this.enrollments = enrollments; this.modules = modules; this.contents = contents;
        this.progress = progress; this.quizzes = quizzes; this.attempts = attempts;
    }
    public boolean contentPassed(Long studentId, CourseContent content) {
        if (!"Quiz".equalsIgnoreCase(content.getContentType())) return true;
        return quizzes.findByContentId(content.getContentId()).filter(q ->
            q.getMaxScore() != null && q.getMaxScore() > 0 && !q.getQuestions().isEmpty() &&
            attempts.findByQuizIdAndStudentIdOrderByAttemptDateDesc(q.getQuizId(), studentId).stream()
                .anyMatch(a -> a.getScore() != null && a.getScore() >= q.getMaxScore() * 0.70)).isPresent();
    }
    public boolean isComplete(Long studentId, Long courseId) {
        if (!enrollments.existsByStudentIdAndCourseId(studentId, courseId)) return false;
        var courseModules = modules.findByCourseIdOrderByModuleOrderAsc(courseId);
        if (courseModules.isEmpty()) return false;
        var records = progress.findByStudentIdAndCourseId(studentId, courseId);
        for (var module : courseModules) {
            var items = contents.findByModuleId(module.getModuleId());
            if (items.isEmpty()) return false;
            for (var content : items) {
                boolean completed = records.stream().anyMatch(p -> Objects.equals(p.getContentId(), content.getContentId())
                    && Objects.equals(p.getModuleId(), module.getModuleId()));
                if (!completed || !contentPassed(studentId, content)) return false;
            }
        }
        return true;
    }
    public void requireComplete(Long studentId, Long courseId) {
        if (!isComplete(studentId, courseId)) throw new IllegalArgumentException("Complete all course contents and pass the quizzes before claiming completion");
    }
}
