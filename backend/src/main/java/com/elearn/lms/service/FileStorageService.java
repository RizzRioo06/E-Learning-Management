package com.elearn.lms.service;

import com.elearn.lms.config.FileStorageProperties;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Service
public class FileStorageService {
    private static final Map<String, Set<String>> EXTENSIONS = Map.of(
        "video", Set.of("mp4", "avi", "mov", "mkv", "webm"),
        "reading", Set.of("pdf", "doc", "docx", "txt", "ppt", "pptx"),
        "quiz", Set.of("json"));
    private final Path root;

    public FileStorageService(FileStorageProperties properties) {
        try {
            Path configured = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
            Files.createDirectories(configured);
            root = configured.toRealPath();
        } catch (IOException e) {
            throw new IllegalStateException("Could not create upload directory", e);
        }
    }

    public String storeFile(MultipartFile file, String contentType) {
        String type = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        String name = file.getOriginalFilename();
        if (!EXTENSIONS.containsKey(type) || file.isEmpty() || name == null || name.contains("/") || name.contains("\\") || name.contains("..")) {
            throw new IllegalArgumentException("Invalid upload type or filename");
        }
        int dot = name.lastIndexOf('.');
        String extension = dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!EXTENSIONS.get(type).contains(extension)) throw new IllegalArgumentException("Unsupported file extension");
        String relative = type + "/" + UUID.randomUUID() + "." + extension;
        Path destination = resolve(relative);
        try {
            Files.createDirectories(destination.getParent());
            resolve(relative);
            try (var input = file.getInputStream()) {
                Files.copy(input, destination);
            }
            return relative;
        } catch (IOException e) {
            throw new IllegalStateException("Could not store upload", e);
        }
    }

    private Path resolve(String name) {
        if (name == null || name.isBlank() || name.contains("\\")) throw new IllegalArgumentException("Invalid file path");
        Path relative = Paths.get(name);
        if (relative.isAbsolute()) throw new IllegalArgumentException("Invalid file path");
        for (Path part : relative) {
            if (part.toString().equals("..") || part.toString().equals(".")) throw new IllegalArgumentException("Invalid file path");
        }
        Path path = root.resolve(relative).normalize();
        if (!path.startsWith(root) || path.equals(root)) throw new IllegalArgumentException("Invalid file path");
        Path current = root;
        for (Path part : root.relativize(path)) {
            current = current.resolve(part);
            if (Files.isSymbolicLink(current)) throw new IllegalArgumentException("Symbolic links are not allowed in uploads");
        }
        return path;
    }

    public Resource loadFileAsResource(String name) {
        Path path = resolve(name);
        try {
            if (!Files.isRegularFile(path, LinkOption.NOFOLLOW_LINKS)) throw new IllegalArgumentException("File not found");
            return new UrlResource(path.toUri());
        } catch (IOException e) {
            throw new IllegalStateException("Could not read upload", e);
        }
    }

    public void deleteFile(String name) {
        Path path = resolve(name);
        try {
            if (Files.isDirectory(path, LinkOption.NOFOLLOW_LINKS)) throw new IllegalArgumentException("Invalid file path");
            Files.deleteIfExists(path);
        } catch (IOException e) {
            throw new IllegalStateException("Could not delete upload", e);
        }
    }
}
