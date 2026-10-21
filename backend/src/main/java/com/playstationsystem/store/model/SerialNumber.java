package com.playstationsystem.store.model;

import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document("serial_numbers")
@CompoundIndex(name = "sku_status_idx", def = "{'sku': 1, 'status': 1}")
public class SerialNumber {
    @Id private String id;
    @Indexed(unique = true) private String serialNumber;
    private String sku;
    private String warehouseCode;
    private SerialStatus status;
    private String orderCode;
    private Instant warrantyUntil;
    private Instant createdAt;
    private Instant updatedAt;

    public enum SerialStatus { AVAILABLE, SOLD, WARRANTY, RETURNED }
}
