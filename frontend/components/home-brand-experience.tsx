'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/app-link';
import {
  ArrowRight, BadgeCheck, Boxes, ChevronRight, Cpu, Gamepad2, Headphones,
  Layers3, Pause, Play, Radio, ShieldCheck, Trophy, WifiOff, X, Zap,
} from 'lucide-react';

const technologyCards = [
  {
    icon: Cpu,
    eyebrow: 'AI graphics',
    title: 'PSSR & QSSR',
    description: 'Tái tạo hình ảnh bằng AI để tăng độ rõ, độ ổn định chuyển động và cân bằng giữa chất lượng với hiệu năng.',
    metric: 'Pixel-level clarity',
    tone: 'from-violet-500/25 via-blue-500/10 to-transparent',
  },
  {
    icon: Gamepad2,
    eyebrow: 'DualSense',
    title: 'Cảm giác trong từng thao tác',
    description: 'Haptic Feedback và Adaptive Triggers mô phỏng bề mặt, lực kéo cò và phản hồi của thế giới trong game.',
    metric: 'Haptic + adaptive',
    tone: 'from-cyan-400/25 via-blue-500/10 to-transparent',
  },
  {
    icon: Headphones,
    eyebrow: 'Spatial audio',
    title: 'Tempest 3D AudioTech',
    description: 'Không gian âm thanh giàu chiều sâu giúp định vị chuyển động và tăng cảm giác hiện diện trong thế giới ảo.',
    metric: '360° sound field',
    tone: 'from-fuchsia-500/20 via-indigo-500/10 to-transparent',
  },
  {
    icon: Zap,
    eyebrow: 'Ultra-high speed',
    title: 'SSD & I/O thế hệ mới',
    description: 'Tải cảnh nhanh, di chuyển xuyên thế giới liền mạch và rút ngắn thời gian chờ để bạn trở lại cuộc chơi.',
    metric: 'Near-instant load',
    tone: 'from-emerald-400/20 via-cyan-500/10 to-transparent',
  },
];

const stories = [
  {
    date: '13.11.2026',
    category: 'Công nghệ hình ảnh',
    title: 'QSSR đến với Spider-Man 2, Control Resonant và nhiều trò chơi PS5',
    description: 'Công nghệ upscaling mới hướng tới chi tiết sắc nét, đường biên sạch và hình ảnh ổn định hơn trong chuyển động.',
    href: 'https://blog.playstation.com/?p=425724',
    color: 'from-violet-600 to-blue-600',
  },
  {
    date: '01.10.2026',
    category: 'AI trên PlayStation',
    title: 'AI upscaling mở rộng từ PS5 Pro đến PS5',
    description: 'QSSR mang một phần lợi ích của PSSR đến PS5 với kiến trúc mạng gọn hơn và triển khai tối ưu cho hiệu năng.',
    href: 'https://blog.playstation.com/?p=424016',
    color: 'from-blue-600 to-cyan-500',
  },
  {
    date: '16.03.2026',
    category: 'PS5 Pro',
    title: 'PSSR nâng cấp cải thiện độ rõ và độ ổn định khung hình',
    description: 'Phiên bản PSSR mới phân tích từng khung hình để tái tạo chi tiết chính xác hơn trên các trò chơi được hỗ trợ.',
    href: 'https://blog.playstation.com/2026/03/16/upgraded-pssr-rolling-out-to-silent-hill-f-monster-hunter-wilds-final-fantasy-vii-rebirth-crimson-desert-and-more/',
    color: 'from-slate-800 to-violet-700',
  },
];

const faqs = [
  ['Làm sao biết sản phẩm là hàng chính hãng?', 'Mỗi máy và phụ kiện đủ điều kiện đều được quản lý theo SKU/serial. Anh có thể tra cứu serial, ngày mua và trạng thái bảo hành ngay trên hệ thống.'],
  ['Đơn hàng có thể hủy khi nào?', 'Khách hàng có thể hủy khi đơn còn ở trạng thái Chờ xác nhận. Sau khi cửa hàng xác nhận và chuyển sang Chờ lấy hàng, hệ thống sẽ khóa thao tác hủy.'],
  ['Bảo hành được theo dõi như thế nào?', 'Nhập serial tại Trung tâm bảo hành để xem thời hạn, tạo yêu cầu và theo dõi ghi chú kỹ thuật theo từng bước xử lý.'],
  ['Tôi nên chọn PS5 Slim hay PS5 Pro?', 'PS5 Slim phù hợp nhu cầu chơi game thế hệ mới cân bằng chi phí. PS5 Pro hướng tới người dùng ưu tiên chất lượng hình ảnh, hiệu năng và công nghệ upscaling nâng cao.'],
  ['Có thể hỏi trực tiếp về một sản phẩm không?', 'Có. Tại trang chi tiết sản phẩm, chọn Chat với shop để gửi đúng sản phẩm, phiên bản và SKU đang xem cho nhân viên tư vấn.'],
];

export function HomeSignalRail() {
  const [paused, setPaused] = useState(false);
  const signals = ['PS5 Pro', 'PSSR', 'DualSense', 'Haptic Feedback', 'Tempest 3D Audio', 'PlayStation Portal', 'SSD tốc độ cao'];
  return (
    <section className="signal-rail relative border-y border-blue-100/70 bg-white" aria-label="Công nghệ PlayStation nổi bật" data-paused={paused ? 'true' : 'false'}>
      <div className="signal-track py-3.5">
        {[...signals, ...signals].map((signal, index) => (
          <span key={`${signal}-${index}`} aria-hidden={index >= signals.length ? true : undefined} className="flex shrink-0 items-center gap-3 px-5 text-[11px] font-bold uppercase tracking-[.18em] text-slate-500">
            <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_rgba(37,99,235,.8)]" />{signal}
          </span>
        ))}
      </div>
      <button type="button" onClick={() => setPaused((current) => !current)} aria-label={paused ? 'Tiếp tục dải công nghệ' : 'Tạm dừng dải công nghệ'} aria-pressed={paused} title={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'} className="absolute right-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-blue-100 bg-white/95 text-primary shadow-md backdrop-blur hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
        {paused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5 fill-current" />}
      </button>
    </section>
  );
}

export function HomeAbout({ productCount }: { productCount: number }) {
  const stats = [
    [`${productCount}`, 'sản phẩm đang hiển thị'],
    ['04', 'nhóm danh mục chính'],
    ['Theo serial', 'quản lý bảo hành'],
    ['Theo SKU', 'quản lý tồn kho'],
  ];
  return (
    <section id="ve-chung-toi" className="relative overflow-hidden py-20 sm:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_50%,rgba(37,99,235,.08),transparent_28%),radial-gradient(circle_at_85%_20%,rgba(139,92,246,.08),transparent_24%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.88fr_1.12fr] lg:items-center">
        <div data-reveal="left">
          <p className="section-kicker">Về PlayStation System</p>
          <h2 className="mt-4 max-w-xl text-4xl font-black leading-[1.04] tracking-[-.055em] sm:text-5xl">Không chỉ bán thiết bị.<br /><span className="text-primary">Chúng tôi xây trải nghiệm chơi.</span></h2>
          <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground">Một cửa hàng chuyên biệt cho hệ sinh thái PlayStation: tư vấn đúng cấu hình, tồn kho theo từng SKU, bảo hành theo serial và hậu mãi trong cùng một tài khoản.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/catalog" className="tech-button inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white">Khám phá sản phẩm <ArrowRight className="size-4" /></Link>
            <Link href="/support" className="inline-flex h-11 items-center gap-2 rounded-xl border bg-white px-5 text-sm font-semibold shadow-sm hover:border-primary/30 hover:text-primary">Tư vấn cùng shop <ChevronRight className="size-4" /></Link>
          </div>
        </div>
        <div data-reveal="right" data-spotlight className="brand-orbit tech-frame relative min-h-[430px] overflow-hidden rounded-[2rem] bg-[#07132f] p-7 text-white sm:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(59,130,246,.36),transparent_30%)]" />
          <div className="orbit-ring orbit-ring-one" /><div className="orbit-ring orbit-ring-two" />
          <Image src="/products/console.svg" width={560} height={560} unoptimized alt="Hệ máy PlayStation" className="tech-float relative z-10 mx-auto h-64 w-full object-contain drop-shadow-[0_28px_36px_rgba(0,0,0,.4)] sm:h-72" />
          <div className="relative z-10 mt-6 grid grid-cols-2 gap-3">
            {stats.map(([value, label], index) => <div key={label} data-reveal="up" data-reveal-delay={String(index + 1)} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"><strong className="block text-2xl font-black text-white">{value}</strong><span className="mt-1 block text-[11px] leading-5 text-blue-100/65">{label}</span></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeCinema() {
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateConnection = () => setOnline(window.navigator.onLine);
    updateConnection();
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  const closeVideo = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return <>
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-16">
      <article data-reveal="scale" data-spotlight className="cinema-cta group relative min-h-[520px] w-full overflow-hidden rounded-[2rem] bg-[#030817] text-left text-white shadow-[0_35px_100px_rgba(7,19,47,.28)]">
        <div className="cinema-stars absolute inset-0" /><div className="cinema-beam absolute inset-0" />
        <Image src="/products/console.svg" width={900} height={900} unoptimized alt="PlayStation 5 trong không gian trình diễn" className="cinema-console absolute -bottom-12 right-[-8%] h-[68%] w-[64%] object-contain opacity-90 transition duration-1000 group-hover:scale-105 lg:right-[2%]" />
        <div className="relative z-10 flex min-h-[520px] max-w-2xl flex-col justify-end p-8 sm:p-12 lg:p-16">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] backdrop-blur"><Radio className="size-3.5 text-cyan-300" /> PlayStation Film</span>
          <h2 className="text-4xl font-black leading-none tracking-[-.055em] sm:text-6xl">The future<br />of gaming.</h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100/70 sm:text-base">Bước vào thế giới nơi tốc độ, âm thanh và cảm giác điều khiển kết hợp thành một trải nghiệm liền mạch.</p>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="mt-8 inline-flex w-fit items-center gap-4 rounded-full pr-5 font-bold outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-4 focus-visible:ring-offset-[#030817]"><span className="video-play grid size-14 place-items-center rounded-full bg-white text-primary"><Play className="ml-0.5 size-5 fill-current" /></span> Xem video giới thiệu</button>
        </div>
      </article>
    </section>
    {open && <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); closeVideo(); }} onClose={() => { setOpen(false); window.requestAnimationFrame(() => triggerRef.current?.focus()); }} className="video-modal-enter fixed inset-0 z-[200] m-0 h-screen max-h-none w-screen max-w-none place-items-center border-0 bg-[#020617]/90 p-4 backdrop-blur-xl open:grid" aria-label="Video giới thiệu PlayStation 5" aria-describedby="playstation-video-note">
      <div className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl">
        <button type="button" onClick={closeVideo} className="absolute right-3 top-3 z-10 grid size-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" aria-label="Đóng video"><X className="size-5" /></button>
        {online ? <div className="aspect-video"><iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/aS-yUjK2OD8?autoplay=1&rel=0" title="PS5 - The Future of Gaming" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div> : <div className="relative grid aspect-video place-items-center overflow-hidden bg-[#07132f] p-8 text-center text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(59,130,246,.35),transparent_34%)]" /><Image src="/products/console.svg" width={700} height={700} unoptimized alt="" className="absolute inset-0 h-full w-full object-contain opacity-25" /><div className="relative z-10 max-w-md"><WifiOff className="mx-auto size-10 text-cyan-300" /><h3 className="mt-4 text-2xl font-black">Video cần kết nối Internet</h3><p className="mt-3 text-sm leading-6 text-blue-100/70">Trang bán hàng vẫn hoạt động đầy đủ ở localhost. Hãy kết nối mạng rồi mở lại video giới thiệu.</p></div></div>}
        <div id="playstation-video-note" className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950 px-5 py-3 text-xs text-slate-300"><span>Video giới thiệu từ kênh PlayStation chính thức.</span><a href="https://www.youtube.com/watch?v=aS-yUjK2OD8" target="_blank" rel="noreferrer" className="font-bold text-cyan-300 hover:text-white">Mở trên YouTube <ArrowRight className="ml-1 inline size-3.5" /></a></div>
      </div>
    </dialog>}
  </>;
}

export function HomeTechnology() {
  return (
    <section id="cong-nghe" className="tech-lab relative overflow-hidden bg-[#050b1d] py-20 text-white sm:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,.22),transparent_34%)]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div data-reveal="up" className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div><p className="section-kicker text-cyan-300">PlayStation Technology Lab</p><h2 className="mt-4 max-w-3xl text-4xl font-black leading-[1.04] tracking-[-.055em] sm:text-5xl">Công nghệ biến phần cứng<br />thành cảm xúc.</h2></div>
          <p className="max-w-md text-sm leading-7 text-blue-100/60">Di chuột qua từng vùng để khám phá cách hình ảnh, điều khiển, âm thanh và tốc độ cùng tạo nên trải nghiệm thế hệ mới.</p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {technologyCards.map(({ icon: Icon, eyebrow, title, description, metric, tone }, index) => (
            <article key={title} data-reveal={index % 2 ? 'right' : 'left'} data-spotlight className="sensor-card group relative min-h-72 overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[.045] p-7 sm:p-9">
              <div className={`absolute inset-0 bg-gradient-to-br ${tone} opacity-70 transition duration-700 group-hover:opacity-100`} />
              <div className="relative z-10 flex h-full flex-col">
                <div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/10 text-cyan-200 transition duration-500 group-hover:rotate-6 group-hover:scale-110"><Icon className="size-5" /></span><span className="font-mono text-xs text-blue-200/45">0{index + 1}</span></div>
                <p className="mt-8 text-[10px] font-bold uppercase tracking-[.2em] text-cyan-300">{eyebrow}</p><h3 className="mt-2 text-2xl font-black tracking-[-.035em]">{title}</h3><p className="mt-4 max-w-lg text-sm leading-7 text-blue-100/60">{description}</p>
                <span className="mt-auto pt-6 text-xs font-bold text-white/80">{metric} <ArrowRight className="ml-1 inline size-3.5 transition-transform group-hover:translate-x-1" /></span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeStories() {
  return (
    <section id="stories" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div data-reveal="up" className="flex flex-wrap items-end justify-between gap-5"><div><p className="section-kicker">PlayStation Stories</p><h2 className="mt-3 text-4xl font-black tracking-[-.05em] sm:text-5xl">Tin công nghệ mới nhất</h2></div><a href="https://blog.playstation.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Đọc PlayStation Blog <ArrowRight className="size-4" /></a></div>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {stories.map((story, index) => <a key={story.title} href={story.href} target="_blank" rel="noreferrer" data-reveal="up" data-reveal-delay={String(index + 1)} data-spotlight className="story-card tech-card group relative overflow-hidden rounded-[1.75rem] border bg-white shadow-sm">
            <div className={`relative h-52 overflow-hidden bg-gradient-to-br ${story.color} p-7 text-white`}><div className="story-grid absolute inset-0" /><span className="relative z-10 font-mono text-xs text-white/65">{story.date}</span><Cpu className="absolute -bottom-8 -right-6 size-44 rotate-[-12deg] text-white/10 transition duration-700 group-hover:rotate-0 group-hover:scale-110" /><span className="absolute bottom-6 left-7 z-10 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur">{story.category}</span></div>
            <div className="p-6"><h3 className="text-xl font-black leading-7 tracking-[-.03em] transition-colors group-hover:text-primary">{story.title}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">{story.description}</p><span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-primary">Đọc bài viết <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" /></span></div>
          </a>)}
        </div>
      </div>
    </section>
  );
}

export function HomeTrustAndFaq() {
  const ecosystem = ['SONY', 'PLAYSTATION', 'AMD', 'DOLBY ATMOS', 'INSOMNIAC', 'NAUGHTY DOG'];
  return <>
    <section className="border-y bg-[#f7f9ff] py-14">
      <div className="mx-auto max-w-7xl px-5 text-center sm:px-8"><p data-reveal="up" className="text-[10px] font-bold uppercase tracking-[.22em] text-muted-foreground">Hệ sinh thái công nghệ & studio nổi bật</p><div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{ecosystem.map((name, index) => <div key={name} data-reveal="up" data-reveal-delay={String(index % 6)} className="partner-cell grid h-20 place-items-center rounded-2xl border bg-white px-3 text-center text-xs font-black tracking-[.12em] text-slate-400 shadow-sm transition hover:border-primary/30 hover:text-primary hover:shadow-lg">{name}</div>)}</div><p className="mt-5 text-[11px] text-muted-foreground">Các tên gọi trên đại diện cho nền tảng, công nghệ và studio trong hệ sinh thái PlayStation; không phải tuyên bố quan hệ đại lý trực tiếp.</p></div>
    </section>
    <section id="faq" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.72fr_1.28fr]">
        <div data-reveal="left" className="lg:sticky lg:top-28 lg:h-fit"><p className="section-kicker">Câu hỏi thường gặp</p><h2 className="mt-3 text-4xl font-black leading-[1.05] tracking-[-.05em]">Hiểu rõ trước khi<br />bắt đầu cuộc chơi.</h2><p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">Thông tin rõ ràng về sản phẩm, đơn hàng và hậu mãi. Nếu cần thêm, đội ngũ shop luôn sẵn sàng trong khung chat.</p><Link href="/support" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-primary">Trung tâm hỗ trợ <ArrowRight className="size-4" /></Link></div>
        <div data-reveal="right" className="divide-y rounded-[1.75rem] border bg-white px-6 shadow-sm sm:px-8">{faqs.map(([question, answer], index) => <details key={question} className="faq-item group py-5" open={index === 0}><summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-bold"><span>{question}</span><span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-50 text-primary transition group-open:rotate-90 group-open:bg-primary group-open:text-white"><ChevronRight className="size-4" /></span></summary><p className="max-w-2xl pb-2 pr-10 pt-4 text-sm leading-7 text-muted-foreground">{answer}</p></details>)}</div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8"><div data-reveal="scale" data-spotlight className="closing-cta tech-surface relative overflow-hidden rounded-[2rem] bg-primary px-7 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:py-14"><div className="relative z-10 max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-100">Ready for Play</p><h2 className="mt-3 text-3xl font-black tracking-[-.045em] sm:text-4xl">Tìm hệ PlayStation dành cho anh.</h2><p className="mt-3 text-sm leading-7 text-blue-100/75">So sánh cấu hình, kiểm tra tồn kho và nhận tư vấn trực tiếp từ sản phẩm đang quan tâm.</p></div><div className="relative z-10 mt-7 flex flex-wrap gap-3 lg:mt-0"><Link href="/catalog" className="tech-button inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-primary">Bắt đầu mua sắm <ArrowRight className="size-4" /></Link><Link href="/compare" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"><Layers3 className="size-4" /> So sánh ngay</Link></div></div></section>
  </>;
}

export function HomePromiseStrip() {
  return <section className="border-y bg-muted/40"><div className="mx-auto grid max-w-7xl gap-7 px-5 py-9 sm:grid-cols-3 sm:px-8">{[
    [BadgeCheck, 'Nguồn gốc minh bạch', 'SKU, serial và lịch sử mua được quản lý tập trung'],
    [ShieldCheck, 'Bảo hành theo serial', 'Tra cứu trực tuyến và theo dõi tiến độ xử lý'],
    [Boxes, 'Tồn kho theo SKU', 'Quản lý số lượng theo từng phiên bản sản phẩm'],
  ].map(([Icon, title, text], index) => { const ItemIcon = Icon as typeof Trophy; return <div key={title as string} data-reveal="up" data-reveal-delay={String(index + 1)} className="flex items-center gap-4"><ItemIcon className="size-7 shrink-0 text-primary transition-transform hover:-rotate-6 hover:scale-110" /><div><strong className="text-sm">{title as string}</strong><p className="mt-1 text-xs leading-5 text-muted-foreground">{text as string}</p></div></div>; })}</div></section>;
}
