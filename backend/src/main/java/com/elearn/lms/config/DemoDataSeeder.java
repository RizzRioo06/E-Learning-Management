package com.elearn.lms.config;

import com.elearn.lms.dto.*;
import com.elearn.lms.entity.*;
import com.elearn.lms.repository.*;
import com.elearn.lms.service.*;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Opt-in fictional portfolio dataset. It never repairs or overwrites an existing dataset. */
@Component
@Profile("demo")
public class DemoDataSeeder implements ApplicationRunner {
    public static final String ADMIN_EMAIL = "admin@demo.learnhub.test";
    public static final String TEACHER_EMAIL = "teacher@demo.learnhub.test";
    public static final String STUDENT_EMAIL = "student@demo.learnhub.test";
    private static final String DATASET = "portfolio-v1";
    private final DataSource dataSource;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;
    private final EntityManager entities;
    private final AdminRepository admins;
    private final InstructorRepository instructors;
    private final StudentRepository students;
    private final CategoryRepository categories;
    private final CourseRepository courses;
    private final CourseModuleRepository modules;
    private final CourseContentRepository contents;
    private final QuizRepository quizzes;
    private final PasswordEncoder passwords;
    private final EnrollmentService enrollments;
    private final QuizService quizService;
    private final StudentProgressService progress;
    private final String password;

    public DemoDataSeeder(DataSource dataSource, JdbcTemplate jdbc, TransactionTemplate transaction, EntityManager entities,
            AdminRepository admins, InstructorRepository instructors, StudentRepository students, CategoryRepository categories,
            CourseRepository courses, CourseModuleRepository modules, CourseContentRepository contents, QuizRepository quizzes,
            PasswordEncoder passwords, EnrollmentService enrollments, QuizService quizService, StudentProgressService progress,
            @Value("${app.demo.account-password}") String password) {
        this.dataSource = dataSource; this.jdbc = jdbc; this.transaction = transaction; this.entities = entities;
        this.admins = admins; this.instructors = instructors; this.students = students; this.categories = categories;
        this.courses = courses; this.modules = modules; this.contents = contents; this.quizzes = quizzes;
        this.passwords = passwords; this.enrollments = enrollments; this.quizService = quizService;
        this.progress = progress; this.password = password;
    }

    @Override public void run(ApplicationArguments args) { seed(); }

    public static void requireDemoCatalog(String catalog) {
        if (!"lms_portfolio_demo".equalsIgnoreCase(catalog)) {
            throw new IllegalStateException("The demo profile requires its own database named lms_portfolio_demo; existing databases must not be used");
        }
    }

    public void seed() {
        try (var connection = dataSource.getConnection()) {
            requireDemoCatalog(connection.getCatalog());
        } catch (java.sql.SQLException e) {
            throw new IllegalStateException("Could not verify the isolated demo database", e);
        }
        if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("The demo account password must contain at least 12 characters and at most 72 UTF-8 bytes");
        }
        // DDL precedes the transaction: MySQL implicitly commits CREATE TABLE.
        jdbc.execute("CREATE TABLE IF NOT EXISTS DEMO_SEED_STATE (dataset_key VARCHAR(64) PRIMARY KEY, seeded_at TIMESTAMP NOT NULL)");
        transaction.executeWithoutResult(status -> {
            if (jdbc.queryForObject("SELECT COUNT(*) FROM DEMO_SEED_STATE WHERE dataset_key = ?", Long.class, DATASET) > 0) return;
            for (String type : List.of("Admin", "Instructor", "Student", "Category", "Course", "CourseModule", "CourseContent",
                    "Enrollment", "StudentProgress", "Quiz", "QuizQuestion", "QuizAttempt", "Certificate", "Badge", "UserBadge", "PasswordResetToken")) {
                if (entities.createQuery("select count(e) from " + type + " e", Long.class).getSingleResult() > 0) {
                    throw new IllegalStateException("Refusing to seed a non-empty database without the portfolio dataset marker; use the separate demo reset command");
                }
            }
            // The primary key also prevents two concurrent initializers from committing duplicate datasets.
            jdbc.update("INSERT INTO DEMO_SEED_STATE (dataset_key, seeded_at) VALUES (?, CURRENT_TIMESTAMP)", DATASET);
            createDataset();
        });
    }

    private void createDataset() {
        admins.save(new Admin("Demo", "Administrator", ADMIN_EMAIL, passwords.encode(password), "ALL"));
        Instructor jordan = instructor("Jordan", "Reed", TEACHER_EMAIL, "Web development and Java", "Builds practical lessons around small, working applications.");
        Instructor maya = instructor("Maya", "Chen", "maya@demo.learnhub.test", "SQL and data analysis", "Teaches clear, reproducible ways to explore data.");
        List<Student> learners = new ArrayList<>();
        String[][] people = {{"Alex", "Morgan", STUDENT_EMAIL}, {"Sam", "Rivera", "sam@demo.learnhub.test"},
                {"Taylor", "Kim", "taylor@demo.learnhub.test"}, {"Casey", "Patel", "casey@demo.learnhub.test"},
                {"Robin", "Lee", "robin@demo.learnhub.test"}, {"Jamie", "Brooks", "jamie@demo.learnhub.test"},
                {"Avery", "Nguyen", "avery@demo.learnhub.test"}, {"Drew", "Parker", "drew@demo.learnhub.test"}};
        for (String[] person : people) {
            Student s = new Student(); s.setFirstName(person[0]); s.setLastName(person[1]); s.setEmail(person[2]);
            s.setPasswordHash(passwords.encode(password)); learners.add(students.save(s));
        }
        Category web = category("Web Development", "Build accessible pages and understand how browsers communicate.");
        Category java = category("Backend Development", "Design APIs with Java and Spring Boot.");
        Category data = category("Data & SQL", "Query, validate, and summarize relational data.");
        Course webCourse = course(web, jordan, "Web Foundations", "Build an accessible web page and understand the HTTP request-response cycle.", "Published", "Beginner", "30 minutes", "#4338ca", "WEB");
        curriculum(webCourse,
            "Accessible HTML", "Semantic HTML gives content meaning. Use a single main landmark for the page's central content, headings in a logical order, and a label associated with each form input. Buttons perform actions; links navigate.\n\nPractice: sketch a signup form with an email label, an email input, and a submit button. A keyboard user should reach every control in a sensible order.",
            List.of(q("Which element represents the page's main content?", "<main>", "<span>", "<br>"), q("What should a form input have?", "An associated label", "Only placeholder text", "A fixed width")),
            "HTTP Essentials", "A browser sends an HTTP request containing a method, URL, and headers. A server responds with a status, headers, and often a body. GET retrieves a resource; POST submits data to create a resource.\n\nA 200 response means success, 201 means a resource was created, and 404 means it was not found. Authentication identifies the caller; authorization decides what that caller may do.",
            List.of(q("Which method normally retrieves a resource?", "GET", "POST", "DELETE"), q("Which status means a resource was created?", "201", "404", "500")));
        Course sqlCourse = course(data, maya, "SQL for Everyday Questions", "Turn a business question into a filtered query, then summarize the result with confidence.", "Published", "Beginner", "25 minutes", "#0f766e", "SQL");
        curriculum(sqlCourse,
            "Select and Filter", "SELECT chooses the columns to return. FROM identifies the table, and WHERE filters rows before they are returned.\n\nExample:\nSELECT title FROM COURSES WHERE status = 'Published';\n\nUse parameters for values supplied by a user. Parameters keep data separate from SQL instructions and help prevent SQL injection.",
            List.of(q("Which clause filters rows?", "WHERE", "ORDER BY", "SELECT"), q("How should an application pass user-supplied values?", "Query parameters", "String concatenation", "HTML escaping")),
            "Group and Summarize", "GROUP BY collects rows that share a value. COUNT counts rows, while AVG calculates an average. WHERE filters individual rows; HAVING filters groups after aggregation.\n\nExample:\nSELECT course_id, COUNT(*) FROM ENROLLMENTS GROUP BY course_id;\n\nBefore presenting a report, check its units, missing values, and whether joins can duplicate rows.",
            List.of(q("Which function counts rows?", "COUNT", "AVG", "ROUND"), q("Which clause filters aggregated groups?", "HAVING", "WHERE", "FROM")));
        Course springCourse = course(java, jordan, "Spring Boot API Essentials", "Trace a request from controller to service to repository, and protect records with ownership checks.", "Published", "Intermediate", "35 minutes", "#92400e", "JAVA");
        curriculum(springCourse,
            "Layers and Responsibilities", "A controller handles HTTP input and responses. A service expresses business rules and transaction boundaries. A repository retrieves and stores persistent entities.\n\nKeep business decisions in the service so every entry point applies the same rules. Validate request fields, and use response DTOs to avoid exposing internal fields such as password hashes.",
            List.of(q("Where should a course completion rule live?", "Service", "CSS stylesheet", "URL path"), q("What should an account response exclude?", "Password hash", "Display name", "Account ID")),
            "Authorization and Testing", "Authentication verifies identity. Authorization checks whether that identity can perform an operation on a specific record. An instructor may edit their own course; a student may read their own progress.\n\nTest both a permitted request and a forbidden request from another account. Use an isolated database for integration tests so test cleanup cannot remove real records.",
            List.of(q("Which check protects one instructor's course from another instructor?", "Course ownership", "A hidden edit button", "The course title"), q("Where should integration tests store their records?", "An isolated test database", "The production database", "A shared admin account")));
        Course draft = course(java, jordan, "Testing Spring Applications", "A draft workshop for practicing service and API regression tests.", "Draft", "Intermediate", "40 minutes", "#334155", "TEST");
        curriculum(draft, "Test Boundaries", "A useful test verifies observable behavior. Keep its setup small and independent of other tests.",
            List.of(q("What should a regression test protect?", "Observable behavior", "A private variable name", "A CSS color")),
            "Reliable Fixtures", "Create the records a test needs and restore isolation between runs. Avoid fixed database IDs.",
            List.of(q("How should a test obtain a saved record ID?", "Use the saved entity", "Assume it is one", "Copy it from production")));
        // The featured student has one course to continue, one completed course, and one available to enroll in.
        enrollAndProgress(learners.get(0), webCourse, 1);
        enrollAndProgress(learners.get(0), sqlCourse, 4);
        for (int i = 1; i < learners.size(); i++) {
            enrollAndProgress(learners.get(i), webCourse, i % 3 == 0 ? 4 : i % 4);
            if (i % 2 == 0) enrollAndProgress(learners.get(i), sqlCourse, i == 2 ? 4 : 1);
            if (i == 3 || i == 5) enrollAndProgress(learners.get(i), springCourse, i == 3 ? 4 : 2);
        }
    }

    private Instructor instructor(String first, String last, String email, String expertise, String bio) {
        Instructor i = new Instructor(); i.setFirstName(first); i.setLastName(last); i.setEmail(email);
        i.setPasswordHash(passwords.encode(password)); i.setExpertise(expertise); i.setBio(bio); return instructors.save(i);
    }
    private Category category(String name, String description) {
        Category c = new Category(); c.setName(name); c.setDescription(description); return categories.save(c);
    }
    private Course course(Category category, Instructor instructor, String title, String description, String status,
                          String level, String duration, String color, String label) {
        Course c = new Course(category.getCategoryId(), instructor.getId(), title, description, status);
        c.setLevel(level); c.setDuration(duration);
        String svg = "<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360'><rect width='640' height='360' fill='" + color
            + "'/><text x='48' y='170' fill='white' font-family='sans-serif' font-size='64' font-weight='700'>" + label
            + "</text><text x='48' y='228' fill='white' font-family='sans-serif' font-size='24'>LearnHub · Portfolio Demo</text></svg>";
        c.setThumbnail("data:image/svg+xml;base64," + Base64.getEncoder().encodeToString(svg.getBytes(StandardCharsets.UTF_8)));
        return courses.save(c);
    }
    private QuizQuestionRequest q(String text, String correct, String second, String third) {
        return new QuizQuestionRequest(text, List.of(correct, second, third), "A");
    }
    private void curriculum(Course course, String firstTitle, String firstText, List<QuizQuestionRequest> firstQuestions,
                            String secondTitle, String secondText, List<QuizQuestionRequest> secondQuestions) {
        lesson(course, 1, firstTitle, firstText, firstQuestions);
        lesson(course, 2, secondTitle, secondText, secondQuestions);
    }
    private void lesson(Course course, int order, String title, String text, List<QuizQuestionRequest> questions) {
        CourseModule module = modules.save(new CourseModule(course, title, "Read the lesson, then check your understanding.", order));
        contents.save(new CourseContent(module, title + " — lesson", "Reading", text, 1));
        CourseContent quizContent = contents.save(new CourseContent(module, title + " — knowledge check", "Quiz", null, 2));
        quizService.createQuiz(new QuizRequest(quizContent.getContentId(), title + " — quiz", 100.0, questions));
    }
    private void enrollAndProgress(Student student, Course course, int completedItems) {
        enrollments.enrollStudent(new EnrollmentRequest(student.getId(), course.getCourseId()));
        int remaining = completedItems;
        for (CourseModule module : modules.findByCourseIdOrderByModuleOrderAsc(course.getCourseId())) {
            for (CourseContent content : contents.findByModuleIdOrderByContentOrderAsc(module.getModuleId())) {
                if (remaining-- <= 0) return;
                if ("Quiz".equals(content.getContentType())) {
                    Quiz quiz = quizzes.findByContentId(content.getContentId()).orElseThrow();
                    Map<Long, String> answers = new HashMap<>();
                    for (QuizQuestion question : quiz.getQuestions()) answers.put(question.getQuestionId(), question.getCorrectAnswer());
                    quizService.submitQuizAttempt(new QuizAttemptRequest(quiz.getQuizId(), student.getId(), answers));
                }
                progress.markContentAsCompleted(new StudentProgressRequest(student.getId(), content.getContentId(), module.getModuleId(), course.getCourseId()));
            }
        }
    }
}
