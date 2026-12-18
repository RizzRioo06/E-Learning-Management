package com.elearn.lms;

import com.elearn.lms.config.DemoDataSeeder;
import com.elearn.lms.entity.*;
import com.elearn.lms.repository.*;
import com.elearn.lms.service.CompletionPolicy;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:lms_portfolio_demo;MODE=MySQL;DB_CLOSE_DELAY=-1;NON_KEYWORDS=VALUE",
    "file.upload-dir=./target/demo-test-uploads",
    "app.demo.account-password=LearnHubDemo123!",
    "app.bootstrap-admin.email=private-owner@example.test",
    "app.bootstrap-admin.password=Private-owner-password!"
})
@AutoConfigureMockMvc
@ActiveProfiles({"test", "demo"})
class PortfolioDemoTests {
    @Autowired DemoDataSeeder seeder;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AdminRepository admins;
    @Autowired InstructorRepository instructors;
    @Autowired StudentRepository students;
    @Autowired CourseRepository courses;
    @Autowired CourseModuleRepository modules;
    @Autowired CourseContentRepository contents;
    @Autowired EnrollmentRepository enrollments;
    @Autowired QuizRepository quizzes;
    @Autowired CertificateRepository certificates;
    @Autowired StudentProgressRepository progress;
    @Autowired UserBadgeRepository badges;
    @Autowired PasswordEncoder passwords;
    @Autowired CompletionPolicy completion;
    final String password = "LearnHubDemo123!";

    String login(String role, String email) throws Exception {
        String endpoint = role.equals("admin") ? "/api/admins/auth/login" : "/api/auth/" + role + "/login";
        String response = mvc.perform(post(endpoint).contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(Map.of("email", email, "password", password))))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("token").asText();
    }
    @org.springframework.transaction.annotation.Transactional
    @Test void datasetContainsConsistentProgressAndRealAwards() {
        assertThat(admins.count()).isEqualTo(1);
        assertThat(admins.existsByEmail("private-owner@example.test")).isFalse();
        assertThat(instructors.count()).isEqualTo(2);
        assertThat(students.count()).isEqualTo(8);
        assertThat(courses.count()).isEqualTo(4);
        assertThat(modules.count()).isEqualTo(8);
        assertThat(contents.count()).isEqualTo(16);
        assertThat(quizzes.count()).isEqualTo(8);
        assertThat(enrollments.count()).isEqualTo(14);
        assertThat(certificates.count()).isEqualTo(5);
        assertThat(badges.count()).isEqualTo(5);
        assertThat(progress.count()).isEqualTo(32);
        for (Certificate certificate : certificates.findAll()) {
            assertThat(completion.isComplete(certificate.getStudentId(), certificate.getCourseId())).isTrue();
        }
        var student = students.findByEmail(DemoDataSeeder.STUDENT_EMAIL).orElseThrow();
        assertThat(certificates.findByStudentId(student.getId())).hasSize(1);
        assertThat(passwords.matches(password, student.getPasswordHash())).isTrue();
        assertThat(student.getPasswordHash()).isNotEqualTo(password);
    }
    @Test void allRolesCanSignInAndDemoAdminHasFullManagementAccess() throws Exception {
        String admin = login("admin", DemoDataSeeder.ADMIN_EMAIL);
        String teacher = login("instructor", DemoDataSeeder.TEACHER_EMAIL);
        String student = login("student", DemoDataSeeder.STUDENT_EMAIL);
        mvc.perform(get("/api/analytics/admin").header("Authorization", "Bearer " + admin)).andExpect(status().isOk());
        mvc.perform(get("/api/admins").header("Authorization", "Bearer " + student)).andExpect(status().isForbidden());
        var instructor = instructors.findByEmail(DemoDataSeeder.TEACHER_EMAIL).orElseThrow();
        mvc.perform(get("/api/analytics/instructor/{id}", instructor.getId()).header("Authorization", "Bearer " + teacher)).andExpect(status().isOk());
        // Full admin really can create and delete other admins in this disposable database.
        String response = mvc.perform(post("/api/admins").header("Authorization", "Bearer " + admin).contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(Map.of("firstName", "Created", "lastName", "By Recruiter", "email", "temporary@demo.learnhub.test", "password", password, "permissions", "ALL"))))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        var created = admins.findByEmail("temporary@demo.learnhub.test").orElseThrow();
        mvc.perform(delete("/api/admins/{id}", created.getAdminId()).header("Authorization", "Bearer " + admin)).andExpect(status().isOk());
        assertThat(admins.count()).isEqualTo(1);
    }
    @Test void restartsPreserveEditsAndDoNotDuplicateOrRestoreDemoRecords() {
        Course course = courses.findAll().get(0);
        String original = course.getTitle();
        course.setTitle("Recruiter's edit"); courses.saveAndFlush(course);
        seeder.seed(); seeder.seed();
        assertThat(courses.count()).isEqualTo(4);
        assertThat(admins.count()).isEqualTo(1);
        assertThat(enrollments.count()).isEqualTo(14);
        assertThat(courses.findById(course.getCourseId()).orElseThrow().getTitle()).isEqualTo("Recruiter's edit");
        course.setTitle(original); courses.saveAndFlush(course);
    }
    @Test void missingMarkerNeverCausesExistingRecordsToBeOverwritten() {
        jdbc.update("DELETE FROM DEMO_SEED_STATE");
        try {
            assertThatThrownBy(seeder::seed).isInstanceOf(IllegalStateException.class).hasMessageContaining("non-empty database");
            assertThat(courses.count()).isEqualTo(4);
            assertThat(students.count()).isEqualTo(8);
        } finally {
            jdbc.update("INSERT INTO DEMO_SEED_STATE (dataset_key, seeded_at) VALUES ('portfolio-v1', CURRENT_TIMESTAMP)");
        }
    }
    @Test void publicCatalogAndMailBehaviorFitTheSandbox() throws Exception {
        mvc.perform(get("/api/courses")).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(3));
        // No SMTP server is configured: success verifies that demo mode doesn't send email.
        mvc.perform(post("/api/auth/student/forgot-password").contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(Map.of("email", DemoDataSeeder.STUDENT_EMAIL)))).andExpect(status().isOk());
    }
    @Test void demoCatalogGuardRejectsTheNormalAndUnknownDatabases() {
        assertThatThrownBy(() -> DemoDataSeeder.requireDemoCatalog("lms_elearn_db")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> DemoDataSeeder.requireDemoCatalog(null)).isInstanceOf(IllegalStateException.class);
        DemoDataSeeder.requireDemoCatalog("lms_portfolio_demo");
    }
}
