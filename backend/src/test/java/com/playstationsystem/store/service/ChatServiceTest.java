package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ChatMessageRequest;
import static com.playstationsystem.store.dto.ApiDtos.ChatStartRequest;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.ChatConversation;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.ChatConversationRepository;
import com.playstationsystem.store.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {
    @Mock ChatConversationRepository conversations;
    @Mock UserRepository users;
    @Mock MongoTemplate mongo;
    private ChatService service;

    @BeforeEach
    void setup() {
        service = new ChatService(conversations, users, mongo);
    }

    @Test
    void startsProductConversationWithUnreadMessageForAdmin() {
        User customer = User.builder().email("customer@example.com").fullName("Nguyễn Minh")
                .roles(Set.of("CUSTOMER")).active(true).build();
        when(users.findByEmailIgnoreCase("customer@example.com")).thenReturn(Optional.of(customer));
        when(conversations.save(any(ChatConversation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ChatConversation result = service.start("customer@example.com",
                new ChatStartRequest("product-1", "PlayStation 5 Slim", "playstation-5-slim",
                        "/products/console.svg", "Máy này còn hàng không?"));

        assertThat(result.getProductId()).isEqualTo("product-1");
        assertThat(result.getMessages()).hasSize(1);
        assertThat(result.getUnreadForAdmin()).isEqualTo(1);
        assertThat(result.getMessages().getFirst().getBody()).isEqualTo("Máy này còn hàng không?");
    }

    @Test
    void preventsCustomerFromReplyingToAnotherCustomersConversation() {
        ChatConversation conversation = ChatConversation.builder().id("chat-1")
                .customerEmail("owner@example.com").messages(new ArrayList<>())
                .status(ChatConversation.ConversationStatus.OPEN).createdAt(Instant.now()).build();
        when(conversations.findById("chat-1")).thenReturn(Optional.of(conversation));

        assertThatThrownBy(() -> service.customerReply("chat-1", "other@example.com",
                new ChatMessageRequest("Xin chào")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("không có quyền");
    }
}
