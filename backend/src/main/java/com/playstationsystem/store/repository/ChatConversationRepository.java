package com.playstationsystem.store.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.ChatConversation;

public interface ChatConversationRepository extends MongoRepository<ChatConversation, String> {
    List<ChatConversation> findByCustomerEmailIgnoreCaseOrderByLastMessageAtDesc(String customerEmail);
    List<ChatConversation> findAllByOrderByLastMessageAtDesc();
}
