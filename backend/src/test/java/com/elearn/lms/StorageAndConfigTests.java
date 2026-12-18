package com.elearn.lms;

import com.elearn.lms.config.FileStorageProperties;
import com.elearn.lms.security.JwtService;
import com.elearn.lms.service.EmailService;
import com.elearn.lms.service.FileStorageService;
import java.nio.file.*;
import java.util.List;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mock.web.MockMultipartFile;
import static org.assertj.core.api.Assertions.*;

class StorageAndConfigTests {
    @TempDir Path temp;
    FileStorageService storage;
    Path root;
    @BeforeEach void setup() {
        root = temp.resolve("uploads");
        var properties = new FileStorageProperties(); properties.setUploadDir(root.toString());
        storage = new FileStorageService(properties);
    }
    @Test void validFilesCanBeStoredReadAndDeleted() throws Exception {
        String path = storage.storeFile(new MockMultipartFile("file", "lesson.pdf", "application/pdf", "lesson".getBytes()), "Reading");
        assertThat(path).startsWith("reading/").endsWith(".pdf");
        assertThat(storage.loadFileAsResource(path).getContentAsString(java.nio.charset.StandardCharsets.UTF_8)).isEqualTo("lesson");
        storage.deleteFile(path);
        assertThat(root.resolve(path)).doesNotExist();
    }
    @Test void traversalAndAbsolutePathsCannotReadOrDeleteOtherFiles() throws Exception {
        Path outside = temp.resolve("private.txt"); Files.writeString(outside, "private");
        for (String path : List.of("../private.txt", "video/../../private.txt", outside.toString(), "..\\private.txt", ".")) {
            assertThatThrownBy(() -> storage.loadFileAsResource(path)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> storage.deleteFile(path)).isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(Files.readString(outside)).isEqualTo("private");
    }
    @Test void symlinksCannotEscapeUploadRoot() throws Exception {
        Path outside = temp.resolve("private.txt"); Files.writeString(outside, "private");
        Files.createSymbolicLink(root.resolve("private.txt"), outside);
        assertThatThrownBy(() -> storage.loadFileAsResource("private.txt")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.deleteFile("private.txt")).isInstanceOf(IllegalArgumentException.class);
        Files.createSymbolicLink(root.resolve("reading"), temp);
        assertThatThrownBy(() -> storage.storeFile(new MockMultipartFile("file", "lesson.pdf", "application/pdf", new byte[]{1}), "Reading"))
            .isInstanceOf(IllegalArgumentException.class);
        assertThat(Files.readString(outside)).isEqualTo("private");
    }
    @Test void unsafeUploadTypesAndActiveContentAreRejected() {
        for (String name : List.of("lesson.html", "lesson.svg", "lesson.js", "../lesson.pdf", "..\\lesson.pdf")) {
            assertThatThrownBy(() -> storage.storeFile(new MockMultipartFile("file", name, "text/plain", new byte[]{1}), "Reading"))
                .isInstanceOf(IllegalArgumentException.class);
        }
        assertThatThrownBy(() -> storage.storeFile(new MockMultipartFile("file", "lesson.pdf", "application/pdf", new byte[]{1}), "../../outside"))
            .isInstanceOf(IllegalArgumentException.class);
    }
    @Test void missingPublicAndWeakSigningKeysFailAtStartup() {
        for (String secret : List.of("", "not-base64!", "c2hvcnQ=", "ZmFrZV9qb3Nlc19zZWNyZXRfMzJieXRlc19iYXNlNjQ=")) {
            assertThatThrownBy(() -> new JwtService(secret, 86400000)).isInstanceOf(IllegalArgumentException.class);
        }
    }
    @Test void platformPortOverridesServerPortOnlyWhenSet() {
        var factory = new org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory();
        factory.setPort(19999);
        new com.elearn.lms.config.PlatformPortCustomizer("").customize(factory);
        assertThat(factory.getPort()).isEqualTo(19999);
        new com.elearn.lms.config.PlatformPortCustomizer("0").customize(factory);
        assertThat(factory.getPort()).isZero();
        assertThatThrownBy(() -> new com.elearn.lms.config.PlatformPortCustomizer("65536")).isInstanceOf(IllegalArgumentException.class);
    }
    @Test void healthWaitsForStartupRunnersBeforeAdvertisingReadiness() {
        var availability = new org.springframework.boot.availability.ApplicationAvailabilityBean();
        var health = new com.elearn.lms.controller.HealthController(availability);
        assertThat(health.health().getStatusCode().value()).isEqualTo(503);
        availability.onApplicationEvent(new org.springframework.boot.availability.AvailabilityChangeEvent<>(this,
            org.springframework.boot.availability.ReadinessState.ACCEPTING_TRAFFIC));
        assertThat(health.health().getStatusCode().value()).isEqualTo(200);
    }
    @Test void passwordResetLinksUseTheConfiguredFrontend() {
        var sender = new CapturingMailSender();
        new EmailService(sender, "https://learning.example/").sendPasswordResetEmail("student@example.test", "STUDENT", "test-token");
        assertThat(sender.message.getText()).contains("https://learning.example/reset-password?role=STUDENT&token=test-token");
        assertThat(sender.message.getTo()).containsExactly("student@example.test");
    }
    static class CapturingMailSender extends JavaMailSenderImpl {
        SimpleMailMessage message;
        @Override public void send(SimpleMailMessage message) { this.message = message; }
    }
}
