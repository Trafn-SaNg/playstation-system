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
@Document("support_tickets")
public class SupportTicket {
    @Id private String id;
    @Indexed(unique = true) private String code;
    private String category;
    private String subject;
    private String message;
    @Indexed private String email;
    private String phone;
    private TicketPriority priority;
    private TicketStatus status;
    private String assignedTo;
    private String resolution;
    private Instant createdAt;
    private Instant updatedAt;

    public enum TicketPriority { LOW, NORMAL, HIGH, URGENT }
    public enum TicketStatus { OPEN, IN_PROGRESS, WAITING_CUSTOMER, RESOLVED, CLOSED }
}
