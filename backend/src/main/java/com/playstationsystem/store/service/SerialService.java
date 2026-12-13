package com.playstationsystem.store.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.ProductVariant;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.repository.ProductVariantRepository;
import com.playstationsystem.store.repository.SerialNumberRepository;

@Service
public class SerialService {
    private final SerialNumberRepository serials;
    private final ProductVariantRepository variants;

    public SerialService(SerialNumberRepository serials, ProductVariantRepository variants) {
        this.serials = serials;
        this.variants = variants;
    }

    public synchronized List<SerialNumber> register(String sku, String warehouseCode, List<String> values) {
        ProductVariant variant = variants.findBySku(sku)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy SKU " + sku));
        if (!variant.isSerialTracked()) {
            throw new BusinessException(HttpStatus.CONFLICT, "SKU này không yêu cầu quản lý serial");
        }
        Instant now = Instant.now();
        List<SerialNumber> created = values.stream().map(String::trim).distinct().map(value -> {
            if (serials.findBySerialNumberIgnoreCase(value).isPresent()) {
                throw new BusinessException(HttpStatus.CONFLICT, "Serial đã tồn tại: " + value);
            }
            return SerialNumber.builder().serialNumber(value).sku(sku).warehouseCode(warehouseCode)
                    .status(SerialNumber.SerialStatus.AVAILABLE).createdAt(now).updatedAt(now).build();
        }).toList();
        return serials.saveAll(created);
    }

    public List<SerialNumber> list(String sku) {
        return sku == null || sku.isBlank() ? serials.findAll() : serials.findBySkuOrderByCreatedAtDesc(sku);
    }

    public synchronized List<String> assign(String sku, int quantity, String orderCode) {
        List<SerialNumber> available = availableForAssignment(sku, quantity);
        Instant now = Instant.now();
        List<SerialNumber> selected = available.stream().limit(quantity).peek(serial -> {
            serial.setStatus(SerialNumber.SerialStatus.SOLD);
            serial.setOrderCode(orderCode);
            serial.setWarrantyUntil(now.plus(365, ChronoUnit.DAYS));
            serial.setUpdatedAt(now);
        }).toList();
        serials.saveAll(selected);
        return selected.stream().map(SerialNumber::getSerialNumber).toList();
    }

    public synchronized void ensureAvailable(String sku, int quantity) {
        availableForAssignment(sku, quantity);
    }

    private List<SerialNumber> availableForAssignment(String sku, int quantity) {
        if (quantity < 1) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Số lượng serial phải lớn hơn 0");
        }
        List<SerialNumber> available = serials.findBySkuAndStatusOrderByCreatedAtAsc(
                sku, SerialNumber.SerialStatus.AVAILABLE);
        if (available.size() < quantity) {
            throw new BusinessException(HttpStatus.CONFLICT, "Không đủ serial sẵn sàng cho SKU " + sku);
        }
        return available;
    }
}
