package com.playstationsystem.store.exception;

import static com.playstationsystem.store.dto.ApiDtos.ErrorResponse;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(BusinessException.class)
    ResponseEntity<ErrorResponse> handleBusiness(BusinessException exception) {
        return ResponseEntity.status(exception.getStatus()).body(new ErrorResponse(
                Instant.now(), exception.getStatus().value(), exception.getStatus().getReasonPhrase(),
                exception.getMessage(), Map.of()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException exception) {
        Map<String, String> fields = new LinkedHashMap<>();
        exception.getBindingResult().getFieldErrors()
                .forEach(error -> fields.putIfAbsent(error.getField(), error.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new ErrorResponse(
                Instant.now(), 400, "Bad Request", "Dữ liệu gửi lên không hợp lệ", fields));
    }

    @ExceptionHandler({MissingServletRequestParameterException.class,
            HttpRequestMethodNotSupportedException.class, NoResourceFoundException.class})
    ResponseEntity<ErrorResponse> handleWebRequest(Exception exception) {
        org.springframework.web.ErrorResponse webError = (org.springframework.web.ErrorResponse) exception;
        int status = webError.getStatusCode().value();
        String reason = HttpStatus.valueOf(status).getReasonPhrase();
        String message = status == 404 ? "Không tìm thấy tài nguyên"
                : status == 405 ? "Phương thức không được hỗ trợ"
                : "Yêu cầu thiếu hoặc sai tham số";
        return ResponseEntity.status(webError.getStatusCode()).body(new ErrorResponse(
                Instant.now(), status, reason, message, Map.of()));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorResponse> handleUnexpected(Exception exception) {
        log.error("Unhandled API exception", exception);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErrorResponse(
                Instant.now(), 500, "Internal Server Error", "Hệ thống không thể xử lý yêu cầu", Map.of()));
    }
}
