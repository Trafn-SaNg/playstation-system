package com.playstationsystem.store.controller;

import static com.playstationsystem.store.dto.ApiDtos.ChatMessageRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStatusRequest;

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
@RequestMapping("/api/admin/chats")
public class AdminChatController {
    private final ChatService chats;

    public AdminChatController(ChatService chats) { this.chats = chats; }

    @GetMapping
    public List<ChatConversation> list() { return chats.adminConversations(); }

    @PostMapping("/{id}/messages")
    public ChatConversation reply(@PathVariable String id, @AuthenticationPrincipal Jwt jwt,
                                  @Valid @RequestBody ChatMessageRequest request) {
        return chats.adminReply(id, jwt.getClaimAsString("name"), request);
    }

    @PatchMapping("/{id}/read")
    public ChatConversation read(@PathVariable String id) { return chats.adminRead(id); }

    @PatchMapping("/{id}/status")
    public ChatConversation status(@PathVariable String id,
                                   @Valid @RequestBody ChatStatusRequest request) {
        return chats.updateStatus(id, request);
    }
}
