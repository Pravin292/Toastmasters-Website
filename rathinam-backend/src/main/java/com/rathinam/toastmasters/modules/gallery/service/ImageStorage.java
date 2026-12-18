package com.rathinam.toastmasters.modules.gallery.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

/**
 * Where uploaded photographs live: files on disk under app.storage.dir, never inside the database.
 * Stored names are generated, so a user-supplied file name can never reach the file system. Only real JPEG, PNG and
 * WEBP files are accepted: the content is checked, not just the extension.
 */
@Component
public class ImageStorage {

    public record Stored(String storedName, String contentType, long size) {}

    private final Path root;

    public ImageStorage(@Value("${app.storage.dir:./uploads}") String dir) throws IOException {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    public Stored save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("The file is empty");
        }
        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(12);
            String type = sniff(head);
            if (type == null) {
                throw new BusinessRuleException("Only JPG, PNG and WEBP images can be uploaded");
            }
            String ext = switch (type) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                default -> ".webp";
            };
            String name = UUID.randomUUID() + ext;
            try (InputStream again = file.getInputStream()) {
                Files.copy(again, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
            }
            return new Stored(name, type, file.getSize());
        } catch (IOException e) {
            throw new IllegalStateException("Could not store the image", e);
        }
    }

    public Resource load(String storedName) {
        Path p = root.resolve(storedName).normalize();
        if (!p.startsWith(root) || !Files.isRegularFile(p)) {
            return null;
        }
        return new FileSystemResource(p);
    }

    public void delete(String storedName) {
        try {
            Path p = root.resolve(storedName).normalize();
            if (p.startsWith(root)) {
                Files.deleteIfExists(p);
            }
        } catch (IOException ignored) {
            // an orphaned file is harmless; the database row is what matters
        }
    }

    static String sniff(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }
}
