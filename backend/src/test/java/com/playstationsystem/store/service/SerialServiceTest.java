package com.playstationsystem.store.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.SerialNumberRepository;

@ExtendWith(MockitoExtension.class)
class SerialServiceTest {
    @Mock SerialNumberRepository serials;
    @Mock ProductVariantRepository variants;
    private SerialService service;

    @BeforeEach
    void setup() { service = new SerialService(serials, variants); }

    @Test
    void assignsOldestAvailableSerialsAndWarranty() {
        var first = SerialNumber.builder().id("s1").serialNumber("SERIAL-001").sku("PS5")
                .status(SerialNumber.SerialStatus.AVAILABLE).createdAt(Instant.now().minusSeconds(10)).build();
        var second = SerialNumber.builder().id("s2").serialNumber("SERIAL-002").sku("PS5")
                .status(SerialNumber.SerialStatus.AVAILABLE).createdAt(Instant.now()).build();
        when(serials.findBySkuAndStatusOrderByCreatedAtAsc("PS5", SerialNumber.SerialStatus.AVAILABLE))
                .thenReturn(List.of(first, second));

        var assigned = service.assign("PS5", 1, "PS-ORDER");

        assertThat(assigned).containsExactly("SERIAL-001");
        assertThat(first.getStatus()).isEqualTo(SerialNumber.SerialStatus.SOLD);
        assertThat(first.getOrderCode()).isEqualTo("PS-ORDER");
        assertThat(first.getWarrantyUntil()).isNotNull();
        verify(serials).saveAll(anyList());
    }
}
