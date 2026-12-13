package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.model.LoyaltyTransaction;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.LoyaltyTransactionRepository;
import com.playstationsystem.store.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class LoyaltyServiceTest {
    @Mock UserRepository users;
    @Mock LoyaltyTransactionRepository transactions;
    private LoyaltyService service;

    @BeforeEach
    void setup() { service = new LoyaltyService(users, transactions); }

    @Test
    void awardsEligibleSpendAndUpdatesTier() {
        User user = User.builder().id("u1").email("buyer@example.com").active(true)
                .roles(Set.of("CUSTOMER")).loyaltyPoints(1_950).lifetimePoints(1_950)
                .customerTier(User.CustomerTier.SILVER).build();
        Order order = Order.builder().id("o1").code("PS01").email(user.getEmail())
                .subtotal(new BigDecimal("1000000")).discount(new BigDecimal("100000")).build();
        when(transactions.existsBySourceKey("ORDER_EARNED:PS01")).thenReturn(false);
        when(users.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(transactions.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(users.save(user)).thenReturn(user);

        service.awardForDeliveredOrder(order);

        assertThat(user.getLoyaltyPoints()).isEqualTo(2_040);
        assertThat(user.getLifetimePoints()).isEqualTo(2_040);
        assertThat(user.getCustomerTier()).isEqualTo(User.CustomerTier.GOLD);
        ArgumentCaptor<LoyaltyTransaction> captor = ArgumentCaptor.forClass(LoyaltyTransaction.class);
        verify(transactions).save(captor.capture());
        assertThat(captor.getValue().getPoints()).isEqualTo(90);
        assertThat(captor.getValue().getBalanceAfter()).isEqualTo(2_040);
        assertThat(captor.getValue().getOrderCode()).isEqualTo("PS01");
    }

    @Test
    void duplicateOrderAwardIsIdempotent() {
        Order order = Order.builder().code("PS01").email("buyer@example.com")
                .subtotal(new BigDecimal("1000000")).build();
        when(transactions.existsBySourceKey("ORDER_EARNED:PS01")).thenReturn(true);

        service.awardForDeliveredOrder(order);

        verify(users, never()).findByEmailIgnoreCase(any());
        verify(transactions, never()).save(any());
    }

    @Test
    void duplicateAwardReconcilesUserWhenLedgerWasSavedFirst() {
        User user = User.builder().id("u1").email("buyer@example.com").active(true)
                .roles(Set.of("CUSTOMER")).loyaltyPoints(1_950).lifetimePoints(1_950).build();
        LoyaltyTransaction award = LoyaltyTransaction.builder().id("tx1")
                .customerEmail(user.getEmail()).sourceKey("ORDER_EARNED:PS01")
                .type(LoyaltyTransaction.TransactionType.EARNED).points(90)
                .balanceAfter(2_040).lifetimeAfter(2_040).createdAt(Instant.now()).build();
        Order order = Order.builder().code("PS01").email(user.getEmail())
                .subtotal(new BigDecimal("900000")).build();
        when(transactions.existsBySourceKey("ORDER_EARNED:PS01")).thenReturn(true);
        when(transactions.findBySourceKey("ORDER_EARNED:PS01")).thenReturn(Optional.of(award));
        when(transactions.findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail()))
                .thenReturn(List.of(award));
        when(users.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));

        service.awardForDeliveredOrder(order);

        assertThat(user.getLoyaltyPoints()).isEqualTo(2_040);
        assertThat(user.getLifetimePoints()).isEqualTo(2_040);
        assertThat(user.getCustomerTier()).isEqualTo(User.CustomerTier.GOLD);
        verify(users).save(user);
        verify(transactions, never()).save(any());
    }

    @Test
    void reconciliationIncludesAnEarlierAwardEvenWhenANewerLedgerEntryExists() {
        User user = User.builder().id("u1").email("buyer@example.com").active(true)
                .roles(Set.of("CUSTOMER")).loyaltyPoints(2_050).lifetimePoints(2_050).build();
        LoyaltyTransaction firstAward = LoyaltyTransaction.builder().id("tx1")
                .customerEmail(user.getEmail()).sourceKey("ORDER_EARNED:PS01")
                .type(LoyaltyTransaction.TransactionType.EARNED).points(90)
                .balanceAfter(2_040).lifetimeAfter(2_040)
                .createdAt(Instant.parse("2026-01-01T00:00:00Z")).build();
        LoyaltyTransaction secondAward = LoyaltyTransaction.builder().id("tx2")
                .customerEmail(user.getEmail()).sourceKey("ORDER_EARNED:PS02")
                .type(LoyaltyTransaction.TransactionType.EARNED).points(100)
                .balanceAfter(2_050).lifetimeAfter(2_050)
                .createdAt(Instant.parse("2026-01-02T00:00:00Z")).build();
        Order order = Order.builder().code("PS01").email(user.getEmail()).build();
        when(transactions.existsBySourceKey("ORDER_EARNED:PS01")).thenReturn(true);
        when(transactions.findBySourceKey("ORDER_EARNED:PS01")).thenReturn(Optional.of(firstAward));
        when(transactions.findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail()))
                .thenReturn(List.of(secondAward, firstAward));
        when(users.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));

        service.awardForDeliveredOrder(order);

        assertThat(user.getLoyaltyPoints()).isEqualTo(2_140);
        assertThat(user.getLifetimePoints()).isEqualTo(2_140);
        assertThat(user.getCustomerTier()).isEqualTo(User.CustomerTier.GOLD);
        verify(users).save(user);
        verify(transactions, never()).save(any());
    }

    @Test
    void guestOrderDoesNotCreatePoints() {
        Order order = Order.builder().code("PS02").email("guest@example.com")
                .subtotal(new BigDecimal("1000000")).build();
        when(transactions.existsBySourceKey("ORDER_EARNED:PS02")).thenReturn(false);
        when(users.findByEmailIgnoreCase("guest@example.com")).thenReturn(Optional.empty());

        service.awardForDeliveredOrder(order);

        verify(transactions, never()).save(any());
    }

    @Test
    void summaryIncludesOpeningBalanceAndTierProgress() {
        User user = User.builder().id("u1").email("buyer@example.com").active(true)
                .roles(Set.of("CUSTOMER")).loyaltyPoints(2_450).lifetimePoints(2_450)
                .customerTier(User.CustomerTier.GOLD).createdAt(Instant.parse("2026-01-01T00:00:00Z")).build();
        when(users.findByEmailIgnoreCase(user.getEmail())).thenReturn(Optional.of(user));
        when(transactions.findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail())).thenReturn(List.of());

        var summary = service.summary(user.getEmail());

        assertThat(summary.balance()).isEqualTo(2_450);
        assertThat(summary.tier()).isEqualTo("GOLD");
        assertThat(summary.nextTier()).isEqualTo("PLATINUM");
        assertThat(summary.pointsToNextTier()).isEqualTo(2_550);
        assertThat(summary.progressPercent()).isEqualTo(15);
        assertThat(summary.transactions()).singleElement().satisfies(transaction -> {
            assertThat(transaction.type()).isEqualTo("ADJUSTMENT");
            assertThat(transaction.points()).isEqualTo(2_450);
        });
    }
}
