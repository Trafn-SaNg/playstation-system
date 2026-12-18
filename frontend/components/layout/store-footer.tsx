import Link from '@/components/app-link';

export function StoreFooter() {
  return (
    <footer className="border-t bg-[#07132f] text-blue-100">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-9 text-sm sm:grid-cols-[1fr_auto] sm:px-8">
        <div>
          <strong className="text-base text-white">PLAYSTATION SYSTEM</strong>
          <p className="mt-2 max-w-xl leading-6 text-blue-100/65">Cửa hàng PlayStation chuyên biệt, quản lý sản phẩm theo SKU, tồn kho và bảo hành theo serial.</p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Liên kết chân trang">
          <Link href="/catalog" className="hover:text-white">Sản phẩm</Link>
          <Link href="/orders/track" className="hover:text-white">Tra cứu đơn</Link>
          <Link href="/warranty" className="hover:text-white">Bảo hành</Link>
          <Link href="/support" className="hover:text-white">Hỗ trợ</Link>
        </nav>
      </div>
    </footer>
  );
}
