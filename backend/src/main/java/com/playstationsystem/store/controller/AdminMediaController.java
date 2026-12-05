package com.playstationsystem.store.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import com.playstationsystem.store.exception.BusinessException;

@RestController
@RequestMapping("/api/admin/media")
public class AdminMediaController {
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private final Path uploadDirectory;

    public AdminMediaController(@Value("${app.upload-dir:uploads}") String uploadDirectory) {
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    @PostMapping("/images")
    public Map<String, String> uploadImage(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) throw new BusinessException(HttpStatus.BAD_REQUEST, "Tệp ảnh đang trống");
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Ảnh không được vượt quá 5 MB");
        }
        try {
            byte[] bytes = file.getBytes();
            String extension = detectExtension(file.getContentType(), bytes);
            Files.createDirectories(uploadDirectory);
            String filename = UUID.randomUUID() + "." + extension;
            Path destination = uploadDirectory.resolve(filename).normalize();
            if (!destination.startsWith(uploadDirectory)) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "Đường dẫn ảnh không hợp lệ");
            }
            Files.write(destination, bytes);
            String publicUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/uploads/")
                    .path(filename)
                    .toUriString();
            return Map.of("url", publicUrl);
        } catch (IOException exception) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể lưu ảnh sản phẩm");
        }
    }

    private String detectExtension(String contentType, byte[] bytes) {
        if ("image/jpeg".equalsIgnoreCase(contentType) && bytes.length >= 3
                && unsigned(bytes[0]) == 0xff && unsigned(bytes[1]) == 0xd8 && unsigned(bytes[2]) == 0xff) return "jpg";
        if ("image/png".equalsIgnoreCase(contentType) && bytes.length >= 8
                && unsigned(bytes[0]) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G') return "png";
        if ("image/gif".equalsIgnoreCase(contentType) && bytes.length >= 6
                && bytes[0] == 'G' && bytes[1] == 'I' && bytes[2] == 'F') return "gif";
        if ("image/webp".equalsIgnoreCase(contentType) && bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') return "webp";
        throw new BusinessException(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ ảnh JPG, PNG, GIF hoặc WEBP hợp lệ");
    }

    private int unsigned(byte value) {
        return Byte.toUnsignedInt(value);
    }
}
