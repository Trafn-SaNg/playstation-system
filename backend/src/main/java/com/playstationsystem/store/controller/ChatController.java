package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ChatMessageRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStartRequest;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.playstationsystem.store.model.ChatConversation;
import com.playstationsystem.store.service.ChatService;

@RestController
@RequestMapping("/api/customer/chats")
public class ChatController {
    private final ChatService chats;

    public ChatController(ChatService chats) { this.chats = chats; }

    @GetMapping
    public List<ChatConversation> list(@AuthenticationPrincipal Jwt jwt) {
        return chats.customerConversations(jwt.getSubject());
    }

    @PostMapping
    public ChatConversation start(@AuthenticationPrincipal Jwt jwt,
                                  @Valid @RequestBody ChatStartRequest request) {
        return chats.start(jwt.getSubject(), request);
    }

    @PostMapping("/{id}/messages")
    public ChatConversation reply(@PathVariable String id, @AuthenticationPrincipal Jwt jwt,
                                  @Valid @RequestBody ChatMessageRequest request) {
        return chats.customerReply(id, jwt.getSubject(), request);
    }

    @PatchMapping("/{id}/read")
    public ChatConversation read(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
        return chats.customerRead(id, jwt.getSubject());
    }
}
