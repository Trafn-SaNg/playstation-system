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
import com.playstationsystem.store.model.Order;
import com.playstationsystem.store.repository.OrderRepository;
import com.playstationsystem.store.repository.SerialNumberRepository;
import com.playstationsystem.store.repository.SupportTicketRepository;
import com.playstationsystem.store.repository.WarrantyClaimRepository;

@Service
public class AfterSalesService {
    private static final DateTimeFormatter CODE_TIME = DateTimeFormatter.ofPattern("yyMMddHHmm").withZone(ZoneOffset.UTC);
    private final SerialNumberRepository serials;
    private final WarrantyClaimRepository claims;
    private final SupportTicketRepository tickets;
    private final OrderRepository orders;

    public AfterSalesService(SerialNumberRepository serials, WarrantyClaimRepository claims,
                             SupportTicketRepository tickets, OrderRepository orders) {
        this.serials = serials; this.claims = claims; this.tickets = tickets; this.orders = orders;
    }

    public SerialNumber lookupWarranty(String serialNumber) {
        return serials.findBySerialNumberIgnoreCase(serialNumber.trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Không tìm thấy serial"));
    }

    public synchronized WarrantyClaim createClaim(WarrantyClaimCreateRequest request) {
        return createClaim(request, null);
    }

    public synchronized WarrantyClaim createClaim(WarrantyClaimCreateRequest request, String authenticatedEmail) {
        SerialNumber serial = lookupWarranty(request.serialNumber());
        if (serial.getOrderCode() == null || !serial.getOrderCode().equalsIgnoreCase(request.orderCode())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Serial không thuộc mã đơn đã nhập");
        }
        if (serial.getWarrantyUntil() == null || serial.getWarrantyUntil().isBefore(Instant.now())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Sản phẩm đã hết thời hạn bảo hành");
        }
        String email = authenticatedEmail == null || authenticatedEmail.isBlank()
                ? request.email().trim().toLowerCase() : authenticatedEmail.trim().toLowerCase();
        Order ownerOrder = orders.findByCodeAndEmailIgnoreCase(request.orderCode().trim().toUpperCase(), email)
                .orElseThrow(() -> new BusinessException(HttpStatus.FORBIDDEN,
                        "Email không khớp với chủ sở hữu đơn hàng"));
        Instant now = Instant.now();
        String code = code("WR", now);
        WarrantyClaim claim = claims.save(WarrantyClaim.builder().code(code).serialNumber(serial.getSerialNumber())
                .orderCode(ownerOrder.getCode()).customerName(ownerOrder.getCustomerName()).email(email)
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
        return createTicket(request, null);
    }

    public SupportTicket createTicket(SupportTicketCreateRequest request, String authenticatedEmail) {
        Instant now = Instant.now();
        String email = authenticatedEmail == null || authenticatedEmail.isBlank()
                ? request.email().trim().toLowerCase() : authenticatedEmail.trim().toLowerCase();
        return tickets.save(SupportTicket.builder().code(code("SP", now)).category(request.category())
                .subject(request.subject()).message(request.message()).email(email)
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
