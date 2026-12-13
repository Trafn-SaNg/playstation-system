package com.playstationsystem.store.model;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document("users")
public class User {
    @Id private String id;
    @Indexed(unique = true) private String email;
    private String password;
    private String fullName;
    private String phone;
    @Builder.Default private List<String> addresses = new ArrayList<>();
    private int loyaltyPoints;
    private int lifetimePoints;
    private CustomerTier customerTier;
    @Builder.Default private Set<String> roles = new HashSet<>();
    private boolean active;
    private Instant createdAt;

    public enum CustomerTier { MEMBER, SILVER, GOLD, PLATINUM }
}
