package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.ProfileUpdateRequest;
import static com.playstationsystem.store.dto.ApiDtos.UserView;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.UserRepository;

@Service
public class CustomerService {
    private final UserRepository users;
    private final OrderRepository orders;

    public CustomerService(UserRepository users, OrderRepository orders) {
        this.users = users;
        this.orders = orders;
    }

    public UserView profile(String email) { return toView(find(email)); }

    public UserView update(String email, ProfileUpdateRequest request) {
        User user = find(email);
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone().trim());
        user.setAddresses(request.addresses() == null ? List.of() : request.addresses());
        return toView(users.save(user));
    }

    public List<Order> orders(String email) { return orders.findByEmailIgnoreCaseOrderByCreatedAtDesc(email); }

    public List<UserView> customers() {
        return users.findByRolesContainingOrderByCreatedAtDesc("CUSTOMER").stream().map(this::toView).toList();
    }

    private User find(String email) {
        return users.findByEmailIgnoreCase(email).filter(User::isActive)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
    }

    private UserView toView(User user) {
        return new UserView(user.getId(), user.getEmail(), user.getFullName(), user.getPhone(), user.getAddresses(),
                user.getLoyaltyPoints(), user.getCustomerTier() == null ? "MEMBER" : user.getCustomerTier().name(),
                user.isActive(), user.getCreatedAt());
    }
}
