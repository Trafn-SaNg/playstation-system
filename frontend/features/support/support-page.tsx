'use client';

import { type SyntheticEvent, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Mail,
  MessageCircle,
  Search,
  Send,
  ShieldQuestion,
} from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { readAuthSession } from '@/features/auth/session';
import { supportApi } from '@/features/support/api';
import type { SupportTicket } from '@/types';

const faqs = [
  [
    'Làm sao kiểm tra sản phẩm chính hãng?',
    'Mỗi máy PlayStation bán tại PlayStation System được lưu serial. Bạn có thể nhập serial tại Trung tâm bảo hành để kiểm tra thông tin.',
  ],
  [
    'Đơn hàng được giữ tồn kho trong bao lâu?',
    'Tồn kho được giữ ngay khi đơn được tạo và giải phóng tự động nếu quản trị viên hủy đơn.',
  ],
  [
    'Tôi có thể đổi sản phẩm không?',
    'Sản phẩm lỗi kỹ thuật được tiếp nhận theo chính sách bảo hành; phụ kiện chưa sử dụng có thể được kiểm tra đổi theo điều kiện cửa hàng.',
  ],
  [
    'Bao lâu tôi nhận được phản hồi?',
    'Phiếu ưu tiên cao về thanh toán và đơn hàng được xử lý trước. Thời gian phản hồi mục tiêu là trong 4 giờ làm việc.',
  ],
];

export default function SupportPage() {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [lookup, setLookup] = useState<SupportTicket | null>(null);
  const [error, setError] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTicketError('');
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const text = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value : '';
    };
    const payload = {
      category: text('category'),
      subject: text('subject'),
      message: text('message'),
      email: text('email'),
      phone: text('phone'),
    };
    try {
      setTicket(await supportApi.createTicket(payload, readAuthSession()?.accessToken));
    } catch (caught) {
      setTicket(null);
      setTicketError(caught instanceof Error ? caught.message : 'Không thể tạo phiếu hỗ trợ');
    } finally {
      setSubmitting(false);
    }
  };
  const findTicket = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    const codeValue = form.get('code');
    const emailValue = form.get('lookupEmail');
    const code =
      typeof codeValue === 'string' ? codeValue.trim().toUpperCase() : '';
    const email = typeof emailValue === 'string' ? emailValue.trim() : '';
    try {
      setLookup(await supportApi.lookupTicket(code, email));
    } catch (caught) {
      setLookup(null);
      setError(caught instanceof Error ? caught.message : 'Không tìm thấy phiếu hỗ trợ phù hợp.');
    }
  };
  return (
    <main className="min-h-screen bg-muted/25">
      <section className="tech-surface relative border-b bg-[#07132f] px-5 py-14 text-white">
        <div data-reveal="up" className="relative z-10 mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[1fr_.75fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-300">
                Customer care
              </p>
              <h1 className="mt-3 text-5xl font-black tracking-[-.055em]">
                Chúng tôi có thể giúp gì?
              </h1>
              <p className="mt-4 max-w-xl text-blue-100/70">
                Tìm câu trả lời nhanh hoặc gửi phiếu để đội ngũ PlayStation System xử lý
                theo mức độ ưu tiên.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
                  <MessageCircle className="size-4" /> Live chat 8:00–22:00
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
                  <Mail className="size-4" /> support@playstationsystem.vn
                </span>
              </div>
            </div>
            <form
              onSubmit={findTicket}
              data-reveal="right"
              className="tech-frame rounded-3xl border border-white/10 bg-white/5 p-5"
            >
              <h2 className="flex items-center gap-2 font-bold">
                <Search className="size-4" /> Tra cứu phiếu hỗ trợ
              </h2>
              <Input
                name="code"
                required
                className="mt-4 border-white/15 bg-white text-[#12213d]"
                placeholder="Ví dụ: SP..."
                aria-label="Mã phiếu hỗ trợ"
              />
              <Input
                name="lookupEmail"
                required
                type="email"
                className="mt-3 border-white/15 bg-white text-[#12213d]"
                placeholder="Email đã gửi"
                aria-label="Email đã dùng để gửi phiếu"
              />
              <Button type="submit" className="mt-3 w-full bg-white text-[#07132f] hover:bg-blue-50">
                Kiểm tra trạng thái
              </Button>
              {lookup && (
                <div className="mt-4 rounded-2xl bg-white p-4 text-[#12213d]">
                  <div className="flex justify-between">
                    <strong>{lookup.code}</strong>
                    <Badge>{lookup.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm">{lookup.subject}</p>
                </div>
              )}
              {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
            </form>
          </div>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-7 px-5 py-10 lg:grid-cols-[.8fr_1.2fr] sm:px-8">
        <section data-reveal="left">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
            Câu hỏi thường gặp
          </p>
          <h2 className="mt-2 text-3xl font-black">Giải đáp nhanh</h2>
          <Accordion className="mt-6 rounded-3xl border bg-card px-5">
            {faqs.map(([question, answer], index) => (
              <AccordionItem key={question} value={`faq-${index}`}>
                <AccordionTrigger className="py-4">{question}</AccordionTrigger>
                <AccordionContent className="pb-4 leading-6 text-muted-foreground">
                  {answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
        {ticket ? (
          <section data-reveal="right" data-spotlight className="tech-card relative h-fit rounded-3xl border bg-card p-8 text-center shadow-sm">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 />
            </span>
            <h2 className="mt-5 text-2xl font-black">Phiếu đã được tạo</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Mã phiếu:{' '}
              <strong className="text-foreground">{ticket.code}</strong>
            </p>
            <p className="mt-4 rounded-xl bg-muted p-4 text-sm">
              Đội CSKH sẽ phản hồi qua email của bạn.
            </p>
            <Button className="mt-5" onClick={() => setTicket(null)}>
              Tạo phiếu khác
            </Button>
          </section>
        ) : (
          <form
            onSubmit={submit}
            data-reveal="right"
            data-spotlight
            className="tech-card relative rounded-3xl border bg-card p-6 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-primary">
                <Headphones />
              </span>
              <div>
                <h2 className="font-bold">Gửi yêu cầu hỗ trợ</h2>
                <p className="text-xs text-muted-foreground">
                  Điền đủ thông tin để được phân loại tự động.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium"><span>Nhóm yêu cầu</span><select
                  required
                  name="category"
                  className="h-10 w-full rounded-lg border bg-transparent px-3 text-sm"
                >
                  <option value="ORDER">Đơn hàng</option>
                  <option value="PAYMENT">Thanh toán</option>
                  <option value="PRODUCT">Tư vấn sản phẩm</option>
                  <option value="ACCOUNT">Tài khoản</option>
                  <option value="OTHER">Khác</option>
                </select></label>
              <label htmlFor="support-subject" className="space-y-1.5 text-sm font-medium"><span>Tiêu đề</span><Input id="support-subject" required name="subject" placeholder="Nội dung cần hỗ trợ" /></label>
              <label htmlFor="support-email" className="space-y-1.5 text-sm font-medium"><span>Email liên hệ</span><Input id="support-email" required name="email" type="email" placeholder="ten@email.com" /></label>
              <label htmlFor="support-phone" className="space-y-1.5 text-sm font-medium"><span>Số điện thoại</span><Input id="support-phone" required name="phone" inputMode="tel" placeholder="09..." /></label>
              <label htmlFor="support-message" className="space-y-1.5 text-sm font-medium sm:col-span-2"><span>Mô tả chi tiết</span><Textarea
                  id="support-message"
                  required
                  name="message"
                  className="min-h-32"
                  placeholder="Mô tả chi tiết vấn đề bạn cần hỗ trợ..."
                /></label>
            </div>
            {ticketError && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{ticketError}</p>}
            <Button type="submit" disabled={submitting} className="mt-5 w-full">
              <Send /> {submitting ? 'Đang gửi…' : 'Gửi phiếu hỗ trợ'}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <ShieldQuestion className="size-3.5" /> Thông tin chỉ dùng để xử
              lý yêu cầu
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
