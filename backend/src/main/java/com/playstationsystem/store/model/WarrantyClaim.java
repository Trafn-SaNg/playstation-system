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
@Document("warranty_claims")
public class WarrantyClaim {
    @Id private String id;
    @Indexed(unique = true) private String code;
    @Indexed private String serialNumber;
    private String orderCode;
    private String customerName;
    private String email;
    private String phone;
    private String issueDescription;
    private ClaimStatus status;
    private String technicianNote;
    private Instant appointmentAt;
    private Instant createdAt;
    private Instant updatedAt;

    public enum ClaimStatus { RECEIVED, INSPECTING, WAITING_PARTS, REPAIRING, READY_TO_RETURN, COMPLETED, REJECTED }
}
