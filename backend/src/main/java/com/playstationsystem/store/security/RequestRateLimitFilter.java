package com.playstationsystem.store.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Small in-memory limiter for the local/single-instance deployment. It protects endpoints that
 * expose lookup or authentication work without introducing an external Redis dependency.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestRateLimitFilter extends OncePerRequestFilter {
    private static final long WINDOW_MILLIS = Duration.ofMinutes(1).toMillis();
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong requestCounter = new AtomicLong();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        Limit limit = limitFor(request.getMethod(), request.getRequestURI());
        if (limit == null) {
            filterChain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        String key = limit.scope() + ':' + request.getRemoteAddr();
        Bucket bucket = buckets.compute(key, (ignored, current) ->
                current == null || now - current.startedAt() >= WINDOW_MILLIS
                        ? new Bucket(now, 1) : new Bucket(current.startedAt(), current.count() + 1));
        if (requestCounter.incrementAndGet() % 1_000 == 0) {
            buckets.entrySet().removeIf(entry -> now - entry.getValue().startedAt() > WINDOW_MILLIS * 2);
        }

        if (bucket.count() > limit.requests()) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", "60");
            response.getWriter().write("{\"error\":\"TOO_MANY_REQUESTS\","
                    + "\"message\":\"Bạn thao tác quá nhanh, vui lòng thử lại sau một phút\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private Limit limitFor(String method, String uri) {
        if ("POST".equals(method) && "/api/auth/login".equals(uri)) return new Limit("login", 8);
        if ("POST".equals(method) && "/api/orders".equals(uri)) return new Limit("order-create", 20);
        if ("GET".equals(method) && uri.startsWith("/api/orders/")) return new Limit("order-lookup", 30);
        if ("GET".equals(method) && uri.startsWith("/api/warranty/")) return new Limit("warranty-lookup", 30);
        if ("POST".equals(method) && "/api/warranty/claims".equals(uri)) return new Limit("warranty-create", 10);
        if ("GET".equals(method) && uri.startsWith("/api/support/tickets/")) return new Limit("ticket-lookup", 30);
        if ("POST".equals(method) && "/api/support/tickets".equals(uri)) return new Limit("ticket-create", 10);
        if ("POST".equals(method) && uri.matches("/api/products/[^/]+/reviews")) return new Limit("review-create", 10);
        return null;
    }

    private record Bucket(long startedAt, int count) {}
    private record Limit(String scope, int requests) {}
}
