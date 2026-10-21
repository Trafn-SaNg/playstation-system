package com.playstationsystem.store.repository;

import java.util.Optional;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.playstationsystem.store.model.User;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByEmailIgnoreCase(String email);
    List<User> findByRolesContainingOrderByCreatedAtDesc(String role);
}
