package com.playstationsystem.store.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.SupportTicket;

public interface SupportTicketRepository extends MongoRepository<SupportTicket, String> {
    Optional<SupportTicket> findByCodeIgnoreCaseAndEmailIgnoreCase(String code, String email);
    List<SupportTicket> findAllByOrderByCreatedAtDesc();
    List<SupportTicket> findByEmailIgnoreCaseOrderByCreatedAtDesc(String email);
}
