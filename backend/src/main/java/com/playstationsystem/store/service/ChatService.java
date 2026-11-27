package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ChatMessageRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStartRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStatusRequest;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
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
    private final MongoTemplate mongo;

    public ChatService(ChatConversationRepository conversations, UserRepository users, MongoTemplate mongo) {
        this.conversations = conversations;
        this.users = users;
        this.mongo = mongo;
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
        owned(id, email);
        User customer = customer(email);
        Instant now = Instant.now();
        Update update = new Update()
                .set("status", ConversationStatus.OPEN)
                .push("messages", message(SenderRole.CUSTOMER, customer.getFullName(), request.message(), now))
                .inc("unreadForAdmin", 1)
                .set("unreadForCustomer", 0)
                .set("lastMessageAt", now)
                .set("updatedAt", now);
        return atomicUpdate(ownedQuery(id, email), update, id);
    }

    public ChatConversation adminReply(String id, String adminName, ChatMessageRequest request) {
        find(id);
        Instant now = Instant.now();
        Update update = new Update()
                .set("status", ConversationStatus.OPEN)
                .push("messages", message(SenderRole.ADMIN, adminName, request.message(), now))
                .inc("unreadForCustomer", 1)
                .set("unreadForAdmin", 0)
                .set("lastMessageAt", now)
                .set("updatedAt", now);
        return atomicUpdate(Query.query(Criteria.where("_id").is(id)), update, id);
    }

    public ChatConversation customerRead(String id, String email) {
        owned(id, email);
        Update update = new Update().set("unreadForCustomer", 0).set("updatedAt", Instant.now());
        return atomicUpdate(ownedQuery(id, email), update, id);
    }

    public ChatConversation adminRead(String id) {
        find(id);
        Update update = new Update().set("unreadForAdmin", 0).set("updatedAt", Instant.now());
        return atomicUpdate(Query.query(Criteria.where("_id").is(id)), update, id);
    }

    public ChatConversation updateStatus(String id, ChatStatusRequest request) {
        find(id);
        Update update = new Update().set("status", request.status()).set("updatedAt", Instant.now());
        return atomicUpdate(Query.query(Criteria.where("_id").is(id)), update, id);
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

    private Query ownedQuery(String id, String email) {
        String exactEmail = "^" + Pattern.quote(email) + "$";
        return Query.query(Criteria.where("_id").is(id).and("customerEmail").regex(exactEmail, "i"));
    }

    private ChatConversation atomicUpdate(Query query, Update update, String id) {
        ChatConversation updated = mongo.findAndModify(query, update,
                FindAndModifyOptions.options().returnNew(true), ChatConversation.class);
        if (updated == null) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy hội thoại");
        }
        return updated;
    }

    private ChatMessage message(SenderRole role, String senderName, String body, Instant createdAt) {
        return ChatMessage.builder().id(UUID.randomUUID().toString()).senderRole(role)
                .senderName(senderName).body(body.trim()).createdAt(createdAt).build();
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
