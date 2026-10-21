package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.LoginRequest;
import static com.playstationsystem.store.dto.ApiDtos.LoginResponse;
import static com.playstationsystem.store.dto.ApiDtos.RegisterRequest;
import static com.playstationsystem.store.dto.ApiDtos.AdminRegisterRequest;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.UserRepository;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final long expirationMinutes;
    private final String adminInviteCode;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
                       @Value("${app.jwt-expiration-minutes}") long expirationMinutes,
                       @Value("${app.admin-invite-code}") String adminInviteCode) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.expirationMinutes = expirationMinutes;
        this.adminInviteCode = adminInviteCode;
    }

    public LoginResponse login(LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email())
                .filter(User::isActive)
                .filter(found -> passwordEncoder.matches(request.password(), found.getPassword()))
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"));

        return issueToken(user);
    }

    public LoginResponse register(RegisterRequest request) {
        if (users.findByEmailIgnoreCase(request.email()).isPresent()) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email đã được sử dụng");
        }
        User user = users.save(User.builder().email(request.email().trim().toLowerCase())
                .password(passwordEncoder.encode(request.password())).fullName(request.fullName().trim())
                .phone(request.phone().trim()).roles(Set.of("CUSTOMER")).loyaltyPoints(100)
                .customerTier(User.CustomerTier.MEMBER).active(true).createdAt(Instant.now()).build());
        return issueToken(user);
    }

    public LoginResponse registerAdmin(AdminRegisterRequest request) {
        if (!adminInviteCode.equals(request.inviteCode())) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Mã mời quản trị không hợp lệ");
        }
        if (users.findByEmailIgnoreCase(request.email()).isPresent()) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email đã được sử dụng");
        }
        User user = users.save(User.builder().email(request.email().trim().toLowerCase())
                .password(passwordEncoder.encode(request.password())).fullName(request.fullName().trim())
                .roles(Set.of("ADMIN")).active(true).createdAt(Instant.now()).build());
        return issueToken(user);
    }

    private LoginResponse issueToken(User user) {
        Instant now = Instant.now();
        Instant expiresAt = now.plus(expirationMinutes, ChronoUnit.MINUTES);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("playstation-system-api")
                .issuedAt(now)
                .expiresAt(expiresAt)
                .subject(user.getEmail())
                .claim("name", user.getFullName())
                .claim("roles", user.getRoles())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new LoginResponse(token, expirationMinutes * 60, user.getFullName(), new ArrayList<>(user.getRoles()));
    }
}
