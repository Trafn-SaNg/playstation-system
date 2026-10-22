package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ChatMessageRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStartRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStatusRequest;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.ChatConversation;
import com.playstationsystem.store.model.ChatConversation.ChatMessage;
import com.playstationsystem.store.model.ChatConversation.ConversationStatus;
import com.playstationsystem.store.model.ChatConversation.SenderRole;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.ChatConversationRepository;
import com.playstationsystem.store.repository.UserRepository;

@Service
public class ChatService {
    private final ChatConversationRepository conversations;
    private final UserRepository users;

    public ChatService(ChatConversationRepository conversations, UserRepository users) {
        this.conversations = conversations;
        this.users = users;
    }

    public List<ChatConversation> customerConversations(String email) {
        return conversations.findByCustomerEmailIgnoreCaseOrderByLastMessageAtDesc(email);
    }

    public List<ChatConversation> adminConversations() {
        return conversations.findAllByOrderByLastMessageAtDesc();
    }

    public ChatConversation start(String email, ChatStartRequest request) {
        User customer = customer(email);
        Instant now = Instant.now();
        ChatConversation conversation = ChatConversation.builder()
                .customerEmail(customer.getEmail()).customerName(customer.getFullName())
                .productId(clean(request.productId())).productName(clean(request.productName()))
                .productSlug(clean(request.productSlug())).productImageUrl(clean(request.productImageUrl()))
                .status(ConversationStatus.OPEN).messages(new ArrayList<>())
                .unreadForAdmin(1).unreadForCustomer(0)
                .createdAt(now).updatedAt(now).lastMessageAt(now).build();
        conversation.getMessages().add(message(SenderRole.CUSTOMER, customer.getFullName(), request.message(), now));
        return conversations.save(conversation);
    }

    public ChatConversation customerReply(String id, String email, ChatMessageRequest request) {
        ChatConversation conversation = owned(id, email);
        if (conversation.getStatus() == ConversationStatus.CLOSED) {
            conversation.setStatus(ConversationStatus.OPEN);
        }
        User customer = customer(email);
        append(conversation, SenderRole.CUSTOMER, customer.getFullName(), request.message());
        conversation.setUnreadForAdmin(conversation.getUnreadForAdmin() + 1);
        conversation.setUnreadForCustomer(0);
        return conversations.save(conversation);
    }

    public ChatConversation adminReply(String id, String adminName, ChatMessageRequest request) {
        ChatConversation conversation = find(id);
        conversation.setStatus(ConversationStatus.OPEN);
        append(conversation, SenderRole.ADMIN, adminName, request.message());
        conversation.setUnreadForCustomer(conversation.getUnreadForCustomer() + 1);
        conversation.setUnreadForAdmin(0);
        return conversations.save(conversation);
    }

    public ChatConversation customerRead(String id, String email) {
        ChatConversation conversation = owned(id, email);
        conversation.setUnreadForCustomer(0);
        conversation.setUpdatedAt(Instant.now());
        return conversations.save(conversation);
    }

    public ChatConversation adminRead(String id) {
        ChatConversation conversation = find(id);
        conversation.setUnreadForAdmin(0);
        conversation.setUpdatedAt(Instant.now());
        return conversations.save(conversation);
    }

    public ChatConversation updateStatus(String id, ChatStatusRequest request) {
        ChatConversation conversation = find(id);
        conversation.setStatus(request.status());
        conversation.setUpdatedAt(Instant.now());
        return conversations.save(conversation);
    }

    private ChatConversation owned(String id, String email) {
        ChatConversation conversation = find(id);
        if (!conversation.getCustomerEmail().equalsIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền truy cập hội thoại này");
        }
        return conversation;
    }

    private ChatConversation find(String id) {
        return conversations.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy hội thoại"));
    }

    private User customer(String email) {
        return users.findByEmailIgnoreCase(email).filter(User::isActive)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
    }

    private void append(ChatConversation conversation, SenderRole role, String senderName, String body) {
        Instant now = Instant.now();
        if (conversation.getMessages() == null) conversation.setMessages(new ArrayList<>());
        conversation.getMessages().add(message(role, senderName, body, now));
        conversation.setLastMessageAt(now);
        conversation.setUpdatedAt(now);
    }

    private ChatMessage message(SenderRole role, String senderName, String body, Instant createdAt) {
        return ChatMessage.builder().id(UUID.randomUUID().toString()).senderRole(role)
                .senderName(senderName).body(body.trim()).createdAt(createdAt).build();
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
