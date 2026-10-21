package com.playstationsystem.store.service;

import static com.playstationsystem.store.dto.ApiDtos.SupportTicketCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.SupportTicketStatusRequest;
import static com.playstationsystem.store.dto.ApiDtos.WarrantyClaimCreateRequest;
import static com.playstationsystem.store.dto.ApiDtos.WarrantyClaimStatusRequest;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.playstationsystem.store.exception.BusinessException;
import com.playstationsystem.store.model.SerialNumber;
import com.playstationsystem.store.model.SupportTicket;
import com.playstationsystem.store.model.WarrantyClaim;
import com.playstationsystem.store.repository.SerialNumberRepository;
import com.playstationsystem.store.repository.SupportTicketRepository;
import com.playstationsystem.store.repository.WarrantyClaimRepository;

@Service
public class AfterSalesService {
    private static final DateTimeFormatter CODE_TIME = DateTimeFormatter.ofPattern("yyMMddHHmm").withZone(ZoneOffset.UTC);
    private final SerialNumberRepository serials;
    private final WarrantyClaimRepository claims;
    private final SupportTicketRepository tickets;

    public AfterSalesService(SerialNumberRepository serials, WarrantyClaimRepository claims,
                             SupportTicketRepository tickets) {
        this.serials = serials; this.claims = claims; this.tickets = tickets;
    }

    public SerialNumber lookupWarranty(String serialNumber) {
        return serials.findBySerialNumberIgnoreCase(serialNumber.trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy serial"));
    }

    public synchronized WarrantyClaim createClaim(WarrantyClaimCreateRequest request) {
        SerialNumber serial = lookupWarranty(request.serialNumber());
        if (serial.getOrderCode() == null || !serial.getOrderCode().equalsIgnoreCase(request.orderCode())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Serial không thuộc mã đơn đã nhập");
        }
        if (serial.getWarrantyUntil() == null || serial.getWarrantyUntil().isBefore(Instant.now())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Sản phẩm đã hết thời hạn bảo hành");
        }
        Instant now = Instant.now();
        String code = code("WR", now);
        WarrantyClaim claim = claims.save(WarrantyClaim.builder().code(code).serialNumber(serial.getSerialNumber())
                .orderCode(request.orderCode()).customerName(request.customerName()).email(request.email().toLowerCase())
                .phone(request.phone()).issueDescription(request.issueDescription()).status(WarrantyClaim.ClaimStatus.RECEIVED)
                .createdAt(now).updatedAt(now).build());
        serial.setStatus(SerialNumber.SerialStatus.WARRANTY); serial.setUpdatedAt(now); serials.save(serial);
        return claim;
    }

    public List<WarrantyClaim> claims() { return claims.findAllByOrderByCreatedAtDesc(); }
    public List<WarrantyClaim> customerClaims(String email) { return claims.findByEmailIgnoreCaseOrderByCreatedAtDesc(email); }

    public synchronized WarrantyClaim updateClaim(String id, WarrantyClaimStatusRequest request) {
        WarrantyClaim claim = claims.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy yêu cầu bảo hành"));
        claim.setStatus(request.status()); claim.setTechnicianNote(request.technicianNote());
        claim.setAppointmentAt(request.appointmentAt()); claim.setUpdatedAt(Instant.now());
        if (request.status() == WarrantyClaim.ClaimStatus.COMPLETED || request.status() == WarrantyClaim.ClaimStatus.REJECTED) {
            serials.findBySerialNumberIgnoreCase(claim.getSerialNumber()).ifPresent(serial -> {
                serial.setStatus(SerialNumber.SerialStatus.SOLD); serial.setUpdatedAt(Instant.now()); serials.save(serial);
            });
        }
        return claims.save(claim);
    }

    public SupportTicket createTicket(SupportTicketCreateRequest request) {
        Instant now = Instant.now();
        return tickets.save(SupportTicket.builder().code(code("SP", now)).category(request.category())
                .subject(request.subject()).message(request.message()).email(request.email().toLowerCase())
                .phone(request.phone()).priority(priority(request.category())).status(SupportTicket.TicketStatus.OPEN)
                .createdAt(now).updatedAt(now).build());
    }

    public SupportTicket lookupTicket(String code, String email) {
        return tickets.findByCodeIgnoreCaseAndEmailIgnoreCase(code, email)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu hỗ trợ"));
    }

    public List<SupportTicket> tickets() { return tickets.findAllByOrderByCreatedAtDesc(); }
    public List<SupportTicket> customerTickets(String email) { return tickets.findByEmailIgnoreCaseOrderByCreatedAtDesc(email); }

    public SupportTicket updateTicket(String id, SupportTicketStatusRequest request) {
        SupportTicket ticket = tickets.findById(id)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu hỗ trợ"));
        ticket.setStatus(request.status()); ticket.setAssignedTo(request.assignedTo());
        ticket.setResolution(request.resolution()); ticket.setUpdatedAt(Instant.now());
        return tickets.save(ticket);
    }

    private String code(String prefix, Instant now) {
        return prefix + CODE_TIME.format(now) + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
    }

    private SupportTicket.TicketPriority priority(String category) {
        return "PAYMENT".equalsIgnoreCase(category) || "ORDER".equalsIgnoreCase(category)
                ? SupportTicket.TicketPriority.HIGH : SupportTicket.TicketPriority.NORMAL;
    }
}
