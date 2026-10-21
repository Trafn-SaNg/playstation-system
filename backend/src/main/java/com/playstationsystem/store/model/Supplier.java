package com.playstationsystem.store.model;

import java.time.Instant;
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
@Document("suppliers")
public class Supplier {
    @Id private String id;
    @Indexed(unique = true) private String code;
    private String name;
    private String contactName;
    private String email;
    private String phone;
    private String address;
    private boolean active;
    private Instant createdAt;
    private Instant updatedAt;
}
