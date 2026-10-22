package com.playstationsystem.store.model;

import java.time.Instant;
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
@Document("chat_conversations")
public class ChatConversation {
    @Id private String id;
    @Indexed private String customerEmail;
    private String customerName;
    @Indexed private String productId;
    private String productName;
    private String productSlug;
    private String productImageUrl;
    private ConversationStatus status;
    @Builder.Default private List<ChatMessage> messages = new ArrayList<>();
    private int unreadForAdmin;
    private int unreadForCustomer;
    @Indexed private Instant lastMessageAt;
    private Instant createdAt;
    private Instant updatedAt;

    public enum ConversationStatus { OPEN, CLOSED }
    public enum SenderRole { CUSTOMER, ADMIN }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatMessage {
        private String id;
        private SenderRole senderRole;
        private String senderName;
        private String body;
        private Instant createdAt;
    }
}
