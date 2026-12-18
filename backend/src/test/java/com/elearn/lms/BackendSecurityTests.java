package com.elearn.lms;

import com.elearn.lms.config.BootstrapAdmin;
import com.elearn.lms.entity.*;
import com.elearn.lms.repository.*;
import com.elearn.lms.security.JwtService;
import com.elearn.lms.service.AdminService;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BackendSecurityTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JwtService jwt;
    @Autowired PasswordEncoder passwords;
    @Autowired StudentRepository students;
    @Autowired InstructorRepository instructors;
    @Autowired AdminRepository admins;
    @Autowired CourseRepository courses;
    @Autowired CategoryRepository categories;
    @Autowired CourseModuleRepository modules;
    @Autowired CourseContentRepository contents;
    @Autowired EnrollmentRepository enrollments;
    @Autowired QuizRepository quizzes;
    @Autowired QuizQuestionRepository questions;
    @Autowired CertificateRepository certificates;
    @Autowired StudentProgressRepository progress;
    @Autowired PasswordResetTokenRepository resetTokens;
    @Autowired AdminService adminService;
    @Value("${app.jwt.secret}") String secret;
    Student student, otherStudent;
    Instructor owner, otherInstructor;
    Admin admin;
    Course course, draft;
    CourseModule module;
    CourseContent content;
    Quiz quiz;
    QuizQuestion question;
    Enrollment enrollment;
    String studentToken, ownerToken, otherInstructorToken, adminToken;
    final String rawPassword = "Test-password-123!";

    @BeforeEach void seed() {
        String hash = passwords.encode(rawPassword);
        String email = UUID.randomUUID() + "@example.test";
        student = student(email, hash);
        otherStudent = student(UUID.randomUUID() + "@example.test", hash);
        owner = instructor(email, hash);
        otherInstructor = instructor(UUID.randomUUID() + "@example.test", hash);
        admin = admins.save(new Admin("Site", "Admin", email, hash, "ALL"));
        Category category = new Category(); category.setName("Testing"); category = categories.save(category);
        course = courses.save(new Course(category.getCategoryId(), owner.getId(), "Published course", "Description", "Published"));
        draft = courses.save(new Course(category.getCategoryId(), owner.getId(), "Private draft", "Description", "Draft"));
        module = modules.save(new CourseModule(course, "Module", "Description", 1));
        content = contents.save(new CourseContent(module, "Quiz", "Quiz", null, 1));
        quiz = new Quiz(); quiz.setContent(content); quiz.setTitle("Quiz"); quiz.setMaxScore(100.0); quiz = quizzes.save(quiz);
        question = new QuizQuestion(); question.setQuiz(quiz); question.setQuestionText("Correct option?");
        question.setOptions("[\"Right\",\"Wrong\"]"); question.setCorrectAnswer("A"); question = questions.save(question);
        quiz.getQuestions().add(question);
        enrollment = new Enrollment(); enrollment.setStudentId(student.getId()); enrollment.setCourseId(course.getCourseId()); enrollment = enrollments.save(enrollment);
        studentToken = token("STUDENT", student.getId(), student.getEmail(), hash);
        ownerToken = token("INSTRUCTOR", owner.getId(), owner.getEmail(), hash);
        otherInstructorToken = token("INSTRUCTOR", otherInstructor.getId(), otherInstructor.getEmail(), hash);
        adminToken = token("ADMIN", admin.getAdminId(), admin.getEmail(), hash);
    }
    Student student(String email, String hash) {
        var s = new Student(); s.setFirstName("Test"); s.setLastName("Student"); s.setEmail(email); s.setPasswordHash(hash); return students.save(s);
    }
    Instructor instructor(String email, String hash) {
        var i = new Instructor(); i.setFirstName("Test"); i.setLastName("Instructor"); i.setEmail(email); i.setPasswordHash(hash); i.setBio(""); i.setExpertise(""); return instructors.save(i);
    }
    String token(String role, Long id, String email, String hash) {
        String claim = switch (role) { case "ADMIN" -> "adminId"; case "STUDENT" -> "studentId"; default -> "instructorId"; };
        return jwt.generateToken(email, Map.of("role", role, claim, id), hash);
    }
    String body(Object value) throws Exception { return json.writeValueAsString(value); }

    @Test void instructorsCanCreateNormalizedCategoriesWithoutOverwritingClientSuppliedIds() throws Exception {
        long before = categories.count();
        var result = mvc.perform(post("/api/categories").header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("categoryId", course.getCategoryId(), "name", "  Data   Science  "))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.data.name").value("Data Science")).andReturn();
        long createdId = json.readTree(result.getResponse().getContentAsString()).path("data").path("categoryId").asLong();
        assertThat(createdId).isNotEqualTo(course.getCategoryId());
        assertThat(categories.findById(course.getCategoryId()).orElseThrow().getName()).isEqualTo("Testing");
        mvc.perform(post("/api/categories").header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("name", "data SCIENCE"))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.data.categoryId").value(createdId));
        assertThat(categories.count()).isEqualTo(before + 1);
    }

    @Test void categoryCreationValidatesNamesAndRetainsRoleBoundaries() throws Exception {
        for (String invalid : List.of("   ", "x".repeat(101))) {
            mvc.perform(post("/api/categories").header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("name", invalid))))
                .andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/categories").header("Authorization", "Bearer " + studentToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("name", "Denied")))).andExpect(status().isForbidden());
        mvc.perform(post("/api/categories").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/categories/" + course.getCategoryId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("name", "Denied")))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/categories/" + course.getCategoryId()).header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isForbidden());
    }

    @Test void contentManagerCannotManagePeopleOrAdministrators() throws Exception {
        admin.setPermissions("CONTENT_MANAGER"); admins.saveAndFlush(admin);
        mvc.perform(put("/api/courses/" + course.getCourseId()).header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("title", "Managed content", "categoryId", course.getCategoryId(), "instructorId", owner.getId(), "description", "Updated", "status", "Published")))).andExpect(status().isOk());
        mvc.perform(put("/api/students/" + student.getId()).header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("firstName", "Denied")))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admins").header("Authorization", "Bearer " + adminToken)).andExpect(status().isForbidden());
    }

    @Test void contentManagerCannotSubmitAttemptsForLearners() throws Exception {
        admin.setPermissions("CONTENT_MANAGER"); admins.saveAndFlush(admin);
        mvc.perform(post("/api/quizzes/attempt").header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("quizId", quiz.getQuizId(), "studentId", student.getId(), "answers", Map.of(question.getQuestionId().toString(), "A")))))
            .andExpect(status().isForbidden()).andExpect(jsonPath("$.accessLevel").value("CONTENT_MANAGER"));
    }

    @Test void userManagerCannotChangeContentOrGrantAdministratorAccess() throws Exception {
        admin.setPermissions("USER_MANAGER"); admins.saveAndFlush(admin);
        mvc.perform(put("/api/students/" + student.getId()).header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("firstName", "Managed", "lastName", student.getLastName(), "email", student.getEmail())))).andExpect(status().isOk());
        mvc.perform(put("/api/courses/" + course.getCourseId()).header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("title", "Denied")))).andExpect(status().isForbidden());
        mvc.perform(post("/api/admins").header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
    }

    @Test void readOnlyAdministratorCanInspectRecordsButCannotWrite() throws Exception {
        admin.setPermissions("READ_ONLY"); admins.saveAndFlush(admin);
        for (String path : List.of("/api/students", "/api/courses", "/api/analytics/admin")) {
            mvc.perform(get(path).header("Authorization", "Bearer " + adminToken)).andExpect(status().isOk());
        }
        mvc.perform(delete("/api/students/" + student.getId()).header("Authorization", "Bearer " + adminToken)).andExpect(status().isForbidden());
        mvc.perform(post("/api/categories").header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
    }

    @Test void scopeChangesTakeEffectWithoutIssuingANewToken() throws Exception {
        mvc.perform(get("/api/admins").header("Authorization", "Bearer " + adminToken)).andExpect(status().isOk());
        admin.setPermissions("READ_ONLY"); admins.saveAndFlush(admin);
        mvc.perform(get("/api/admins").header("Authorization", "Bearer " + adminToken)).andExpect(status().isForbidden());
        admin.setPermissions("unknown-value"); admins.saveAndFlush(admin);
        mvc.perform(delete("/api/courses/" + course.getCourseId()).header("Authorization", "Bearer " + adminToken)).andExpect(status().isForbidden());
    }

    @Test void cannotDemoteOrRemoveTheLastFullAdministrator() {
        var request = new com.elearn.lms.dto.AdminRequest(admin.getFirstName(), admin.getLastName(), admin.getEmail(), "", "READ_ONLY");
        assertThatThrownBy(() -> adminService.updateAdmin(admin.getAdminId(), request)).hasMessageContaining("at least one full administrator");
    }

    @Test void cannotRemoveTheLastFullAdministrator() {
        assertThatThrownBy(() -> adminService.deleteAdmin(admin.getAdminId())).hasMessageContaining("at least one full administrator");
    }

    @Test void administratorScopesAreValidatedRatherThanAcceptingArbitraryText() {
        var request = new com.elearn.lms.dto.AdminRequest("New", "Admin", "new-scope@example.test", rawPassword, "not-a-role");
        assertThatThrownBy(() -> adminService.createAdmin(request)).hasMessageContaining("valid administrator access level");
    }

    @Test void adminCreationAndListsRequireAnAdmin() throws Exception {
        mvc.perform(post("/api/admins").contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isUnauthorized());
        for (String token : List.of(studentToken, ownerToken)) {
            mvc.perform(post("/api/admins").header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
            mvc.perform(get("/api/admins").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
            mvc.perform(get("/api/students").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/admins").header("Authorization", "Bearer " + adminToken)).andExpect(status().isOk());
    }
    @Test void actualLoginKeepsOverlappingEmailsInTheirOwnRoles() throws Exception {
        for (String role : List.of("student", "instructor")) {
            String response = mvc.perform(post("/api/auth/" + role + "/login").header("Authorization", "Bearer stale")
                .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("email", student.getEmail(), "password", rawPassword))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            String actual = json.readTree(response).get("token").asText();
            assertThat(jwt.parse(actual).get("role")).isEqualTo(role.toUpperCase(Locale.ROOT));
            mvc.perform(get("/api/admins").header("Authorization", "Bearer " + actual)).andExpect(status().isForbidden());
        }
        mvc.perform(post("/api/admins/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("email", admin.getEmail(), "password", rawPassword)))).andExpect(status().isOk());
    }
    @Test void studentCanReadSelfButCannotReadOrUpdateOthers() throws Exception {
        mvc.perform(get("/api/students/{id}", student.getId()).header("Authorization", "Bearer " + studentToken))
            .andExpect(status().isOk()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/students/{id}", otherStudent.getId()).header("Authorization", "Bearer " + studentToken)).andExpect(status().isForbidden());
        mvc.perform(put("/api/students/{id}", otherStudent.getId()).header("Authorization", "Bearer " + studentToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("firstName", "Changed", "lastName", "User", "email", otherStudent.getEmail())))).andExpect(status().isForbidden());
        mvc.perform(get("/api/instructors").header("Authorization", "Bearer " + studentToken)).andExpect(status().isOk())
            .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("passwordHash"))));
    }
    @Test void invalidTokensReturn401RatherThan500() throws Exception {
        var key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        String expired = Jwts.builder().setSubject(student.getEmail()).setExpiration(new Date(0)).signWith(key).compact();
        String missingRole = jwt.generateToken(student.getEmail(), Map.of("studentId", student.getId()), student.getPasswordHash());
        String missingId = jwt.generateToken(student.getEmail(), Map.of("role", "STUDENT"), student.getPasswordHash());
        String forged = Jwts.builder().setSubject(student.getEmail()).signWith(Keys.secretKeyFor(SignatureAlgorithm.HS256)).compact();
        for (String bad : List.of("invalid", expired, missingRole, missingId, forged)) {
            mvc.perform(get("/api/students/{id}", student.getId()).header("Authorization", "Bearer " + bad)).andExpect(status().isUnauthorized());
        }
    }
    @Test void deletedOrChangedAccountsInvalidateTokens() throws Exception {
        student.setEmail("changed-" + student.getEmail()); students.saveAndFlush(student);
        mvc.perform(get("/api/students/{id}", student.getId()).header("Authorization", "Bearer " + studentToken)).andExpect(status().isUnauthorized());
        instructors.delete(otherInstructor); instructors.flush();
        mvc.perform(get("/api/instructors").header("Authorization", "Bearer " + otherInstructorToken)).andExpect(status().isUnauthorized());
    }
    @Test void passwordResetIsSingleUseAndRevokesOldLogin() throws Exception {
        var reset = new PasswordResetToken(); reset.setEmail(student.getEmail()); reset.setUserType("STUDENT");
        reset.setToken(UUID.randomUUID().toString()); reset.setExpiresAt(Instant.now().plusSeconds(600)); resetTokens.saveAndFlush(reset);
        String payload = body(Map.of("token", reset.getToken(), "newPassword", "Changed-password-456!"));
        mvc.perform(post("/api/auth/student/reset-password").contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/student/reset-password").contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/students/{id}", student.getId()).header("Authorization", "Bearer " + studentToken)).andExpect(status().isUnauthorized());
    }
    @Test void publicCourseListsHideDraftsButOwnersCanSeeThem() throws Exception {
        mvc.perform(get("/api/courses")).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(get("/api/courses/{id}", draft.getCourseId())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/courses").header("Authorization", "Bearer " + ownerToken)).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2));
        mvc.perform(get("/api/courses/{id}", draft.getCourseId()).header("Authorization", "Bearer " + otherInstructorToken)).andExpect(status().isForbidden());
    }
    @Test void courseOwnersMayEditTheirContentButCannotEditOthers() throws Exception {
        String payload = body(Map.of("moduleId", module.getModuleId(), "title", "Renamed", "contentType", "Quiz"));
        mvc.perform(put("/api/course-contents/{id}", content.getContentId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isOk());
        for (String token : List.of(studentToken, otherInstructorToken)) {
            mvc.perform(put("/api/course-contents/{id}", content.getContentId()).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isForbidden());
            mvc.perform(delete("/api/courses/{id}", course.getCourseId()).header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        }
    }
    @Test void partialUpdatesWorkButCannotMoveContentToAnotherOwnersCourse() throws Exception {
        mvc.perform(put("/api/course-contents/{id}", content.getContentId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("title", "Partial update")))).andExpect(status().isOk());
        mvc.perform(put("/api/course-modules/{id}", module.getModuleId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("title", "Partial update")))).andExpect(status().isOk());
        Course otherCourse = courses.save(new Course(course.getCategoryId(), otherInstructor.getId(), "Other course", "", "Draft"));
        CourseModule otherModule = modules.save(new CourseModule(otherCourse, "Other module", "", 1));
        mvc.perform(put("/api/course-contents/{id}", content.getContentId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("moduleId", otherModule.getModuleId())))).andExpect(status().isForbidden());
        mvc.perform(put("/api/course-modules/{id}", module.getModuleId()).header("Authorization", "Bearer " + ownerToken)
            .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("courseId", otherCourse.getCourseId())))).andExpect(status().isForbidden());
    }
    @Test void unauthorizedUploadsAreRejectedBeforeWritingContent() throws Exception {
        long count = contents.count();
        mvc.perform(multipart("/api/course-contents/upload").file(new MockMultipartFile("file", "lesson.pdf", "application/pdf", new byte[]{1}))
            .param("moduleId", module.getModuleId().toString()).param("title", "Lesson").param("contentType", "Reading")
            .header("Authorization", "Bearer " + otherInstructorToken)).andExpect(status().isForbidden());
        assertThat(contents.count()).isEqualTo(count);
    }
    @Test void quizAnswersAreVisibleOnlyToManagersEvenWhenRequested() throws Exception {
        mvc.perform(get("/api/quizzes/{id}", quiz.getQuizId())).andExpect(status().isUnauthorized());
        for (String url : List.of("/api/quizzes/" + quiz.getQuizId(), "/api/quizzes/content/" + content.getContentId())) {
            mvc.perform(get(url).param("includeCorrectAnswers", "true").header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.questions[0].correctAnswer").isEmpty());
            mvc.perform(get(url).header("Authorization", "Bearer " + ownerToken)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questions[0].correctAnswer").value("A"));
            mvc.perform(get(url).header("Authorization", "Bearer " + otherInstructorToken)).andExpect(status().isForbidden());
        }
        mvc.perform(delete("/api/quizzes/{id}", quiz.getQuizId()).header("Authorization", "Bearer " + studentToken)).andExpect(status().isForbidden());
    }
    @Test void studentsCannotEnrollOrSubmitAttemptsForOtherStudents() throws Exception {
        mvc.perform(post("/api/enrollments").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", otherStudent.getId(), "courseId", course.getCourseId())))).andExpect(status().isForbidden());
        mvc.perform(post("/api/quizzes/attempt").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", otherStudent.getId(), "quizId", quiz.getQuizId(), "answers", Map.of(question.getQuestionId(), "A"))))).andExpect(status().isForbidden());
        mvc.perform(get("/api/enrollments/check").param("studentId", otherStudent.getId().toString()).param("courseId", course.getCourseId().toString())
            .header("Authorization", "Bearer " + token("STUDENT", otherStudent.getId(), otherStudent.getEmail(), otherStudent.getPasswordHash())))
            .andExpect(status().isOk()).andExpect(jsonPath("$.isEnrolled").value(false));
    }
    @Test void forgedCompletionCannotIssueCertificateOrMarkQuizPassed() throws Exception {
        mvc.perform(post("/api/certificates/generate/student/{student}/course/{course}", student.getId(), course.getCourseId())
            .header("Authorization", "Bearer " + studentToken)).andExpect(status().isBadRequest());
        mvc.perform(post("/api/progress/mark-completed").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", student.getId(), "contentId", content.getContentId(), "moduleId", module.getModuleId(), "courseId", course.getCourseId())))).andExpect(status().isBadRequest());
        mvc.perform(patch("/api/enrollments/{id}/status", enrollment.getEnrollmentId()).param("status", "Completed")
            .header("Authorization", "Bearer " + studentToken)).andExpect(status().is4xxClientError());
        assertThat(certificates.count()).isZero(); assertThat(progress.count()).isZero();
    }
    @Test void passingQuizAndRealProgressAutomaticallyIssueOneCertificate() throws Exception {
        mvc.perform(post("/api/quizzes/attempt").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", student.getId(), "quizId", quiz.getQuizId(), "answers", Map.of(question.getQuestionId(), "A")))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.data.score").value(100.0));
        mvc.perform(post("/api/progress/mark-completed").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", student.getId(), "contentId", content.getContentId(), "moduleId", module.getModuleId(), "courseId", draft.getCourseId())))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/progress/mark-completed").header("Authorization", "Bearer " + studentToken).contentType(MediaType.APPLICATION_JSON)
            .content(body(Map.of("studentId", student.getId(), "contentId", content.getContentId(), "moduleId", module.getModuleId(), "courseId", course.getCourseId())))).andExpect(status().isCreated());
        mvc.perform(post("/api/certificates/generate/student/{student}/course/{course}", student.getId(), course.getCourseId())
            .header("Authorization", "Bearer " + studentToken)).andExpect(status().isCreated());
        assertThat(certificates.count()).isEqualTo(1);
        assertThat(enrollments.findById(enrollment.getEnrollmentId()).orElseThrow().getCompletionStatus()).isEqualTo("Completed");
    }
    @Test void corsAcceptsOnlyConfiguredFrontend() throws Exception {
        mvc.perform(options("/api/auth/student/login").header("Origin", "http://localhost:5173").header("Access-Control-Request-Method", "POST"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(options("/api/auth/student/login").header("Origin", "https://untrusted.example").header("Access-Control-Request-Method", "POST"))
            .andExpect(status().isForbidden());
    }
    @Test void bootstrapIsOptInAndNeverOverwritesAnExistingAdmin() {
        new BootstrapAdmin(admins, adminService, "new@example.test", "New-password-123!").run(null);
        assertThat(admins.count()).isEqualTo(1);
        admins.deleteAll(); admins.flush();
        new BootstrapAdmin(admins, adminService, "", "").run(null);
        assertThat(admins.count()).isZero();
        new BootstrapAdmin(admins, adminService, "new@example.test", "New-password-123!").run(null);
        var created = admins.findByEmail("new@example.test").orElseThrow();
        assertThat(passwords.matches("New-password-123!", created.getPasswordHash())).isTrue();
    }
}
