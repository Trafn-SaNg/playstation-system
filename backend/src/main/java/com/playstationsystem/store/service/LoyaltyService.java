package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.LoyaltySummaryView;
import static com.playstationsystem.store.dto.ApiDtos.LoyaltyTransactionView;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.LoyaltyTransaction;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.model.User;
import com.playstationsystem.store.repository.LoyaltyTransactionRepository;
import com.playstationsystem.store.repository.UserRepository;

@Service
public class LoyaltyService {
    public static final int EARN_RATE_AMOUNT = 10_000;
    public static final int EARN_RATE_POINTS = 1;

    private final UserRepository users;
    private final LoyaltyTransactionRepository transactions;

    public LoyaltyService(UserRepository users, LoyaltyTransactionRepository transactions) {
        this.users = users;
        this.transactions = transactions;
    }

    public synchronized void awardForDeliveredOrder(Order order) {
        if (order == null || order.getCode() == null || order.getEmail() == null) return;
        String sourceKey = "ORDER_EARNED:" + order.getCode().trim().toUpperCase(Locale.ROOT);
        if (transactions.existsBySourceKey(sourceKey)) {
            reconcileExistingAward(sourceKey, order.getEmail());
            return;
        }

        User user = users.findByEmailIgnoreCase(order.getEmail())
                .filter(User::isActive)
                .filter(candidate -> candidate.getRoles().contains("CUSTOMER"))
                .orElse(null);
        if (user == null) return;

        List<LoyaltyTransaction> history = transactions
                .findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail());
        reconcileLedger(user, history);

        int earned = calculateEarnedPoints(order);
        if (earned <= 0) return;

        int previousBalance = Math.max(0, user.getLoyaltyPoints());
        int previousLifetime = Math.max(user.getLifetimePoints(), previousBalance);
        int newBalance = previousBalance + earned;
        int newLifetime = previousLifetime + earned;
        User.CustomerTier tier = tierFor(newLifetime);

        LoyaltyTransaction transaction = LoyaltyTransaction.builder()
                .customerEmail(user.getEmail().trim().toLowerCase(Locale.ROOT))
                .sourceKey(sourceKey)
                .type(LoyaltyTransaction.TransactionType.EARNED)
                .points(earned)
                .balanceAfter(newBalance)
                .lifetimeAfter(newLifetime)
                .orderId(order.getId())
                .orderCode(order.getCode())
                .description("Tích điểm đơn hàng " + order.getCode())
                .createdAt(Instant.now())
                .build();
        try {
            transactions.save(transaction);
        } catch (DuplicateKeyException duplicate) {
            reconcileExistingAward(sourceKey, order.getEmail());
            return;
        }

        user.setLoyaltyPoints(newBalance);
        user.setLifetimePoints(newLifetime);
        user.setCustomerTier(tier);
        users.save(user);
    }

    private void reconcileExistingAward(String sourceKey, String email) {
        LoyaltyTransaction award = transactions.findBySourceKey(sourceKey).orElse(null);
        if (award == null) return;
        User user = users.findByEmailIgnoreCase(email).filter(User::isActive).orElse(null);
        if (user == null) return;

        if (award.getCustomerEmail() != null
                && !award.getCustomerEmail().equalsIgnoreCase(user.getEmail())) return;

        List<LoyaltyTransaction> history = transactions
                .findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail());
        if (reconcileLedger(user, history)) users.save(user);
    }

    public LoyaltySummaryView summary(String email) {
        User user = users.findByEmailIgnoreCase(email).filter(User::isActive)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        List<LoyaltyTransaction> stored = transactions
                .findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail());
        if (reconcileLedger(user, stored)) users.save(user);
        List<LoyaltyTransactionView> history = new ArrayList<>(stored.stream().map(this::toView).toList());

        int recordedNet = stored.stream().mapToInt(LoyaltyTransaction::getPoints).sum();
        int openingBalance = user.getLoyaltyPoints() - recordedNet;
        if (openingBalance != 0) {
            history.add(new LoyaltyTransactionView(
                    "opening-balance", LoyaltyTransaction.TransactionType.ADJUSTMENT.name(),
                    openingBalance, Math.max(0, openingBalance), null, null,
                    "Số dư điểm trước khi kích hoạt sổ giao dịch",
                    user.getCreatedAt() == null ? Instant.EPOCH : user.getCreatedAt()));
        }

        int lifetime = Math.max(user.getLifetimePoints(), user.getLoyaltyPoints());
        User.CustomerTier tier = tierFor(lifetime);
        TierProgress progress = progressFor(lifetime, tier);
        return new LoyaltySummaryView(
                Math.max(0, user.getLoyaltyPoints()), lifetime, tier.name(),
                progress.nextTier(), progress.nextTierThreshold(), progress.pointsToNextTier(),
                progress.progressPercent(), EARN_RATE_AMOUNT, EARN_RATE_POINTS, history);
    }

    int calculateEarnedPoints(Order order) {
        BigDecimal eligible = value(order.getSubtotal()).subtract(value(order.getDiscount())).max(BigDecimal.ZERO);
        return eligible.divide(BigDecimal.valueOf(EARN_RATE_AMOUNT), 0, RoundingMode.FLOOR).intValue();
    }

    private BigDecimal value(BigDecimal amount) { return amount == null ? BigDecimal.ZERO : amount; }

    private boolean reconcileLedger(User user, List<LoyaltyTransaction> history) {
        if (history.isEmpty()) return false;
        LoyaltyTransaction oldest = history.getLast();
        long baseBalance = (long) oldest.getBalanceAfter() - oldest.getPoints();
        long expectedBalance = baseBalance + history.stream().mapToLong(LoyaltyTransaction::getPoints).sum();
        long baseLifetime = (long) oldest.getLifetimeAfter() - lifetimeContribution(oldest);
        long expectedLifetime = baseLifetime + history.stream().mapToLong(this::lifetimeContribution).sum();
        int safeBalance = (int) Math.max(0, Math.min(Integer.MAX_VALUE, expectedBalance));
        int safeLifetime = (int) Math.max(safeBalance, Math.min(Integer.MAX_VALUE, expectedLifetime));
        User.CustomerTier expectedTier = tierFor(safeLifetime);
        if (user.getLoyaltyPoints() == safeBalance
                && user.getLifetimePoints() == safeLifetime
                && user.getCustomerTier() == expectedTier) return false;
        user.setLoyaltyPoints(safeBalance);
        user.setLifetimePoints(safeLifetime);
        user.setCustomerTier(expectedTier);
        return true;
    }

    private int lifetimeContribution(LoyaltyTransaction transaction) {
        return switch (transaction.getType()) {
            case EARNED, WELCOME -> Math.max(0, transaction.getPoints());
            case REDEEMED, ADJUSTMENT -> 0;
        };
    }

    private User.CustomerTier tierFor(int lifetimePoints) {
        if (lifetimePoints >= 5_000) return User.CustomerTier.PLATINUM;
        if (lifetimePoints >= 2_000) return User.CustomerTier.GOLD;
        if (lifetimePoints >= 1_000) return User.CustomerTier.SILVER;
        return User.CustomerTier.MEMBER;
    }

    private TierProgress progressFor(int lifetime, User.CustomerTier tier) {
        int currentThreshold;
        int nextThreshold;
        String nextTier;
        switch (tier) {
            case MEMBER -> { currentThreshold = 0; nextThreshold = 1_000; nextTier = User.CustomerTier.SILVER.name(); }
            case SILVER -> { currentThreshold = 1_000; nextThreshold = 2_000; nextTier = User.CustomerTier.GOLD.name(); }
            case GOLD -> { currentThreshold = 2_000; nextThreshold = 5_000; nextTier = User.CustomerTier.PLATINUM.name(); }
            case PLATINUM -> { return new TierProgress(null, 5_000, 0, 100); }
            default -> throw new IllegalStateException("Hạng thành viên không hợp lệ");
        }
        int pointsToNext = Math.max(0, nextThreshold - lifetime);
        int progress = Math.min(100, Math.max(0,
                (int) Math.round((lifetime - currentThreshold) * 100.0 / (nextThreshold - currentThreshold))));
        return new TierProgress(nextTier, nextThreshold, pointsToNext, progress);
    }

    private LoyaltyTransactionView toView(LoyaltyTransaction transaction) {
        return new LoyaltyTransactionView(transaction.getId(), transaction.getType().name(),
                transaction.getPoints(), transaction.getBalanceAfter(), transaction.getOrderId(),
                transaction.getOrderCode(), transaction.getDescription(), transaction.getCreatedAt());
    }

    private record TierProgress(String nextTier, int nextTierThreshold, int pointsToNextTier,
                                int progressPercent) {}
}
