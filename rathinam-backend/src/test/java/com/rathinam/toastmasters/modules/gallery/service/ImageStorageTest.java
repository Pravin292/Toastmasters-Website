package com.rathinam.toastmasters.modules.gallery.service;

import com.rathinam.toastmasters.common.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class ImageStorageTest {

    @TempDir Path dir;

    private static byte[] withHead(byte[] head) {
        byte[] b = new byte[40];
        System.arraycopy(head, 0, b, 0, head.length);
        return b;
    }

    @Test
    void realImagesAreStoredUnderGeneratedNames() throws Exception {
        ImageStorage s = new ImageStorage(dir.toString());
        var png = s.save(new MockMultipartFile("f", "../../evil.png", "image/png", withHead(new byte[]{(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10})));
        assertEquals("image/png", png.contentType());
        assertTrue(png.storedName().matches("[0-9a-f-]{36}\\.png"), "the client's file name is never used");
        assertTrue(Files.exists(dir.resolve(png.storedName())));
        var jpg = s.save(new MockMultipartFile("f", "a.jpg", "image/jpeg", withHead(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0})));
        assertTrue(jpg.storedName().endsWith(".jpg"));
        var webp = s.save(new MockMultipartFile("f", "a.webp", "image/webp", withHead(new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'})));
        assertTrue(webp.storedName().endsWith(".webp"));
    }

    @Test
    void anythingThatIsNotAJpgPngOrWebpIsRefusedWhateverItIsCalled() throws Exception {
        ImageStorage s = new ImageStorage(dir.toString());
        assertThrows(BusinessRuleException.class, () -> s.save(new MockMultipartFile("f", "x.png", "image/png", "<script>alert(1)</script>".getBytes())));
        assertThrows(BusinessRuleException.class, () -> s.save(new MockMultipartFile("f", "x.gif", "image/gif", withHead(new byte[]{'G', 'I', 'F', '8', '9', 'a'}))));
        assertThrows(BusinessRuleException.class, () -> s.save(new MockMultipartFile("f", "empty.png", "image/png", new byte[0])));
        try (var files = Files.list(dir)) {
            assertEquals(0, files.count(), "refused files leave nothing behind");
        }
    }

    @Test
    void storedFilesCannotBeReachedOutsideTheStorageFolder() throws Exception {
        ImageStorage s = new ImageStorage(dir.toString());
        assertNull(s.load("../outside.png"));
        s.delete("../outside.png"); // must not throw or escape
    }
}
