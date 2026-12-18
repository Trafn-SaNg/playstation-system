package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.WarrantyClaimCreateRequest;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.SerialNumberRepository;
import com.playstationsystem.store.repository.SupportTicketRepository;
import com.playstationsystem.store.repository.WarrantyClaimRepository;

@ExtendWith(MockitoExtension.class)
class AfterSalesServiceTest {
    @Mock SerialNumberRepository serials;
    @Mock WarrantyClaimRepository claims;
    @Mock SupportTicketRepository tickets;
    @Mock OrderRepository orders;
    private AfterSalesService service;

    @BeforeEach
    void setup() { service = new AfterSalesService(serials, claims, tickets, orders); }

    @Test
    void createsClaimAndMovesSerialIntoWarrantyWorkflow() {
        var serial = SerialNumber.builder().serialNumber("PS5S-VN-2026-0001").orderCode("PS-1001")
                .status(SerialNumber.SerialStatus.SOLD).warrantyUntil(Instant.now().plusSeconds(86400)).build();
        when(serials.findBySerialNumberIgnoreCase("PS5S-VN-2026-0001")).thenReturn(Optional.of(serial));
        when(orders.findByCodeAndEmailIgnoreCase("PS-1001", "customer@playstationsystem.vn"))
                .thenReturn(Optional.of(Order.builder().code("PS-1001").customerName("Nguyễn Minh Anh")
                        .email("customer@playstationsystem.vn").build()));
        when(claims.save(any(WarrantyClaim.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.createClaim(new WarrantyClaimCreateRequest("PS5S-VN-2026-0001", "PS-1001",
                "Nguyễn Minh Anh", "CUSTOMER@PLAYSTATIONSYSTEM.VN", "0901234567", "Tay cầm mất kết nối"));

        assertThat(result.getStatus()).isEqualTo(WarrantyClaim.ClaimStatus.RECEIVED);
        assertThat(result.getEmail()).isEqualTo("customer@playstationsystem.vn");
        assertThat(serial.getStatus()).isEqualTo(SerialNumber.SerialStatus.WARRANTY);
        verify(serials).save(serial);
    }

    @Test
    void rejectsClaimWhenSerialDoesNotBelongToOrder() {
        var serial = SerialNumber.builder().serialNumber("PS5S-VN-2026-0001").orderCode("PS-1001")
                .status(SerialNumber.SerialStatus.SOLD).warrantyUntil(Instant.now().plusSeconds(86400)).build();
        when(serials.findBySerialNumberIgnoreCase("PS5S-VN-2026-0001")).thenReturn(Optional.of(serial));

        assertThatThrownBy(() -> service.createClaim(new WarrantyClaimCreateRequest("PS5S-VN-2026-0001", "PS-WRONG",
                "Nguyễn Minh Anh", "customer@playstationsystem.vn", "0901234567", "Không lên nguồn")))
                .isInstanceOf(BusinessException.class).hasMessage("Serial không thuộc mã đơn đã nhập");
    }

    @Test
    void rejectsClaimWhenEmailDoesNotOwnOrder() {
        var serial = SerialNumber.builder().serialNumber("PS5S-VN-2026-0001").orderCode("PS-1001")
                .status(SerialNumber.SerialStatus.SOLD).warrantyUntil(Instant.now().plusSeconds(86400)).build();
        when(serials.findBySerialNumberIgnoreCase("PS5S-VN-2026-0001")).thenReturn(Optional.of(serial));
        when(orders.findByCodeAndEmailIgnoreCase("PS-1001", "attacker@example.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createClaim(new WarrantyClaimCreateRequest("PS5S-VN-2026-0001", "PS-1001",
                "Người lạ", "attacker@example.com", "0900000000", "Không lên nguồn")))
                .isInstanceOf(BusinessException.class).hasMessageContaining("chủ sở hữu");
    }
}
