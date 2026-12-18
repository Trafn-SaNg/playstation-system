'use client';

import { useState } from 'react';
import { Headphones, ShieldCheck, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CustomerProfile, SupportTicket, WarrantyClaim } from '@/types';
import { Metric } from '../../shared/components/admin-ui';

export function CustomerCarePanel({
  customers,
  claims,
  tickets,
  onAdvanceClaim,
  onAdvanceTicket,
}: {
  customers: CustomerProfile[];
  claims: WarrantyClaim[];
  tickets: SupportTicket[];
  onAdvanceClaim: (claim: WarrantyClaim) => void;
  onAdvanceTicket: (ticket: SupportTicket) => void;
}) {
  const [section, setSection] = useState<'customers' | 'warranty' | 'support'>(
    'customers',
  );
  const openClaims = claims.filter(
    (claim) => !['COMPLETED', 'REJECTED'].includes(claim.status),
  ).length;
  const openTickets = tickets.filter(
    (ticket) => !['RESOLVED', 'CLOSED'].includes(ticket.status),
  ).length;
  return (
    <section>
      <p className="text-sm text-muted-foreground">
        Hồ sơ thành viên, hậu mãi và yêu cầu hỗ trợ
      </p>
      <h2 className="mt-1 text-3xl font-black tracking-tight">
        Trung tâm chăm sóc khách hàng
      </h2>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <Metric
          icon={Users}
          label="Khách hàng thành viên"
          value={String(customers.length)}
          note={`${customers.filter((customer) => ['GOLD', 'PLATINUM'].includes(customer.customerTier)).length} thành viên hạng cao`}
        />
        <Metric
          icon={ShieldCheck}
          label="Bảo hành đang xử lý"
          value={String(openClaims)}
          note={`${claims.length} yêu cầu trong hệ thống`}
          danger={openClaims > 0}
        />
        <Metric
          icon={Headphones}
          label="Phiếu hỗ trợ mở"
          value={String(openTickets)}
          note={`${tickets.length} cuộc hội thoại`}
          danger={openTickets > 0}
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant={section === 'customers' ? 'default' : 'outline'}
          onClick={() => setSection('customers')}
        >
          <Users /> Khách hàng
        </Button>
        <Button
          variant={section === 'warranty' ? 'default' : 'outline'}
          onClick={() => setSection('warranty')}
        >
          <ShieldCheck /> Bảo hành
        </Button>
        <Button
          variant={section === 'support' ? 'default' : 'outline'}
          onClick={() => setSection('support')}
        >
          <Headphones /> Hỗ trợ
        </Button>
      </div>
      {section === 'customers' && (
        <div className="mt-5 rounded-3xl border bg-white p-6 shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Liên hệ</TableHead>
                <TableHead>Hạng</TableHead>
                <TableHead>Điểm thưởng</TableHead>
                <TableHead>Tham gia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <strong className="block">{customer.fullName}</strong>
                    <small className="text-muted-foreground">
                      {customer.email}
                    </small>
                  </TableCell>
                  <TableCell>{customer.phone || '—'}</TableCell>
                  <TableCell>
                    <Badge className="bg-blue-100 text-blue-700">
                      {customer.customerTier}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-bold">
                    {customer.loyaltyPoints.toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell>
                    {new Date(customer.createdAt).toLocaleDateString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {section === 'warranty' && (
        <div className="mt-5 space-y-4">
          {claims.map((claim) => (
            <article
              key={claim.id}
              className="rounded-3xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{claim.code}</strong>
                    <Badge className="bg-amber-100 text-amber-700">
                      {claim.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-medium">
                    {claim.customerName} · {claim.phone}
                  </p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {claim.serialNumber} · {claim.orderCode}
                  </p>
                </div>
                {!['COMPLETED', 'REJECTED'].includes(claim.status) && (
                  <Button size="sm" onClick={() => onAdvanceClaim(claim)}>
                    Chuyển bước xử lý
                  </Button>
                )}
              </div>
              <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">
                {claim.issueDescription}
              </p>
              {claim.technicianNote && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Kỹ thuật: {claim.technicianNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      {section === 'support' && (
        <div className="mt-5 space-y-4">
          {tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="rounded-3xl border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{ticket.code}</strong>
                    <Badge variant="outline">{ticket.category}</Badge>
                    <Badge
                      className={
                        ticket.priority === 'URGENT' ||
                        ticket.priority === 'HIGH'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-blue-100 text-blue-700'
                      }
                    >
                      {ticket.priority}
                    </Badge>
                  </div>
                  <h3 className="mt-3 font-bold">{ticket.subject}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ticket.email} · {ticket.phone}
                  </p>
                </div>
                <div className="text-right">
                  <Badge className="bg-violet-100 text-violet-700">
                    {ticket.status}
                  </Badge>
                  {!['CLOSED'].includes(ticket.status) && (
                    <Button
                      size="sm"
                      className="ml-2"
                      onClick={() => onAdvanceTicket(ticket)}
                    >
                      Cập nhật trạng thái
                    </Button>
                  )}
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-muted/60 p-3 text-sm">
                {ticket.message}
              </p>
              {ticket.assignedTo && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Phụ trách: {ticket.assignedTo}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

