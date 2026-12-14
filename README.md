# PlayStation System — Website bán hàng và quản lý kho PlayStation

Hệ thống full-stack cho đồ án tốt nghiệp gồm cửa hàng trực tuyến, cổng thành viên, dịch vụ hậu mãi, trung tâm vận hành, REST API và cơ sở dữ liệu MongoDB.

**Phiên bản:** `1.0.0`

## Công nghệ

- Frontend: React 19, TypeScript, Vinext, Tailwind CSS, shadcn, Recharts.
- Backend: Java 21, Spring Boot 3.5, Spring Security, Spring Data MongoDB.
- Database: MongoDB 8.
- Chạy môi trường: Docker Compose.

## Chức năng đã có

- Danh mục nâng cao với tìm kiếm, lọc danh mục/khoảng giá, sắp xếp và hiển thị tồn khả dụng.
- So sánh song song tối đa 3 sản phẩm và biến thể PlayStation.
- Trang chi tiết sản phẩm, lựa chọn biến thể, thông số kỹ thuật và đánh giá khách hàng.
- Danh sách yêu thích lưu trên thiết bị, giỏ hàng và quy trình đặt hàng đầy đủ.
- Áp dụng voucher (`PLAYSTATION10`, `GAME200`) và ghi chú giao hàng.
- Tra cứu trạng thái đơn, tiến trình vận chuyển, serial và thời hạn bảo hành.
- Đăng ký/đăng nhập khách hàng, quản lý hồ sơ, địa chỉ, lịch sử đơn hàng và điểm thành viên.
- Tra cứu bảo hành theo serial, gửi yêu cầu sửa chữa và theo dõi tiến độ hậu mãi.
- Trung tâm hỗ trợ gồm FAQ, tạo phiếu và tra cứu trạng thái xử lý.
- Backend tính giá lại từ dữ liệu gốc, giữ hàng và chống tồn kho âm.
- Luồng trạng thái: chờ xác nhận → xác nhận → đóng gói → giao → đã giao → hoàn thành.
- Hủy đơn tự động giải phóng lượng hàng đang giữ.
- Đăng nhập quản trị bằng JWT và phân quyền `ADMIN`.
- Dashboard, danh sách đơn, chuyển trạng thái và nhập bổ sung tồn kho.
- Quản lý sản phẩm, biến thể, giá bán và tồn đầu kỳ.
- Quản lý serial riêng cho máy PlayStation, tự gắn serial khi xuất giao.
- Quản lý nhà cung cấp, tạo phiếu nhập, nhận hàng từng phần hoặc toàn bộ.
- Trung tâm CSKH cho quản trị viên: danh sách thành viên, luồng bảo hành và phiếu hỗ trợ.
- Nhật ký biến động tồn kho cho nhập hàng, giữ hàng, hoàn giữ và xuất bán.
- Dữ liệu PlayStation mẫu được tạo tự động lần đầu.

## Cài đặt và chạy bằng Docker trên Windows

Các lệnh dưới đây dùng PowerShell. Docker Compose sẽ chạy frontend, backend và MongoDB; không cần cài riêng Node.js, Java, Maven hay MongoDB trên máy để chạy theo cách này. Cần Internet để tải bộ cài, image và dependency trong lần build đầu.

### 1. Chuẩn bị WSL 2

Dùng Windows được Docker Desktop hỗ trợ, bật ảo hóa CPU trong BIOS/UEFI (có thể kiểm tra tại Task Manager → Performance → CPU → Virtualization). Đối chiếu yêu cầu máy tại [hướng dẫn Docker Desktop cho Windows](https://docs.docker.com/desktop/setup/install/windows-install/).

Mở **PowerShell → Run as administrator**. Nếu máy chưa có WSL, chạy:

```powershell
wsl --install --no-distribution
```

Khởi động lại Windows khi được yêu cầu. Sau đó cập nhật và kiểm tra WSL:

```powershell
wsl --update
wsl --set-default-version 2
wsl --version
wsl --status
```

Không cần cài Ubuntu riêng để chạy các lệnh Docker từ PowerShell. Nếu lệnh WSL không được hỗ trợ, xem [hướng dẫn cài WSL của Microsoft](https://learn.microsoft.com/en-us/windows/wsl/install) và [tham chiếu lệnh WSL](https://learn.microsoft.com/en-us/windows/wsl/reference).

### 2. Cài Docker Desktop

Tải bộ cài phù hợp với kiến trúc máy tại [Docker Desktop cho Windows](https://docs.docker.com/desktop/setup/install/windows-install/), chạy bộ cài và chọn WSL 2 khi được hỏi. Mở Docker Desktop từ Start Menu sau khi cài; bật **Settings → General → Use the WSL 2 based engine** nếu tùy chọn xuất hiện. Dự án dùng **Linux containers**.

Đợi Docker Engine khởi động xong, mở cửa sổ PowerShell mới rồi chạy:

```powershell
docker --version
docker compose version
docker info
docker run --rm hello-world
```

`docker --version` chỉ xác nhận có CLI; `docker info` phải kết nối được Engine. `hello-world` kiểm tra khả năng tải và chạy container. Nếu chưa đạt bước này, xử lý Docker Desktop trước khi chạy dự án.

### 3. Build và khởi động PlayStation System

Chuyển đến thư mục **Playstation System** có `docker-compose.yml`:

```powershell
Set-Location -LiteralPath '.\Playstation System'
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 backend frontend mongodb
```

Nếu lệnh kiểm tra cấu hình hoặc build thất bại, đọc lỗi và xử lý trước khi tiếp tục. Lần đầu có thể mất thời gian tải image và dependency. MongoDB có healthcheck; backend chờ MongoDB healthy. Frontend chỉ phụ thuộc thứ tự khởi động backend, nên cần kiểm tra API sẵn sàng ở bước tiếp theo.

| Dịch vụ        | Địa chỉ trên máy                             | Tên container              |
| -------------- | -------------------------------------------- | -------------------------- |
| Frontend       | http://localhost:3000                        | playstation-system-web     |
| Backend API    | http://localhost:8080/api/products           | playstation-system-api     |
| Backend health | http://localhost:8080/actuator/health        | playstation-system-api     |
| MongoDB        | mongodb://localhost:27017/playstation_system | playstation-system-mongodb |

### 4. Kiểm tra sau khi khởi động

```powershell
Invoke-RestMethod -Uri 'http://localhost:8080/actuator/health'
Invoke-RestMethod -Uri 'http://localhost:8080/api/products'
(Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing).StatusCode
docker compose exec mongodb mongosh --quiet --eval 'db.adminCommand({ ping: 1 })'
```

Kết quả mong đợi: health trả `UP`, API trả danh sách sản phẩm, trang chủ trả HTTP `200`, MongoDB trả `ok: 1`. Nếu API chưa sẵn sàng, xem `docker compose logs --tail=100 backend` rồi thử lại. Mở website và đăng nhập bằng tài khoản mẫu bên dưới để kiểm tra giao diện.

Đây là kiểm tra kết nối ban đầu, chưa phải nghiệm thu đặt hàng, trừ tồn hoặc bảo hành. Frontend có dữ liệu demo dự phòng, vì vậy chỉ nhìn thấy sản phẩm trên giao diện chưa chứng minh API/MongoDB hoạt động. Dockerfile backend chạy `mvn package`, bao gồm bộ kiểm thử backend trước khi tạo image.

### 5. Các lệnh sử dụng hằng ngày

Chạy tại thư mục chứa `docker-compose.yml`:

```powershell
# Chạy lại hệ thống đã build
docker compose up -d

# Xem trạng thái và theo dõi log; Ctrl+C chỉ thoát theo dõi log
docker compose ps
docker compose logs -f --tail=100

# Build lại sau khi thay đổi mã nguồn hoặc cấu hình build
docker compose up -d --build

# Khởi động lại riêng backend (không build lại mã nguồn)
docker compose restart backend

# Dừng các container, giữ nguyên container và dữ liệu
docker compose stop

# Gỡ container và network của dự án, giữ volume dữ liệu MongoDB
docker compose down
```

MongoDB lưu dữ liệu trong named volume `playstation-system-mongodb-data`. **Không thêm `-v` vào lệnh `down` nếu cần giữ dữ liệu**: tùy chọn đó sẽ xóa volume và dữ liệu bên trong.

### 6. Xử lý lỗi thường gặp

| Hiện tượng                                       | Cách kiểm tra và xử lý                                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Không nhận diện lệnh `docker`                    | Kiểm tra đã cài Docker Desktop, đóng rồi mở lại PowerShell.                                                               |
| Cannot connect to Docker daemon / lỗi named pipe | Mở Docker Desktop, đợi Engine sẵn sàng; kiểm tra `docker info` và chế độ Linux containers.                                |
| WSL hoặc virtualization chưa sẵn sàng            | Kiểm tra `wsl --status`, chạy `wsl --update`, bật ảo hóa và khởi động lại khi được yêu cầu.                               |
| Port is already allocated                        | Kiểm tra lệnh bên dưới; dừng đúng dịch vụ đang chiếm cổng, chẳng hạn phiên chạy thủ công của dự án, rồi chạy lại Compose. |
| Image/dependency không tải được                  | Kiểm tra Internet, proxy/VPN và log build; chạy lại `docker compose up -d --build` sau khi xử lý kết nối.                 |
| Website mở được nhưng đăng nhập/API lỗi          | Xem log backend và kiểm tra health/API trực tiếp; kiểm tra địa chỉ API và CORS.                                           |

Kiểm tra tiến trình đang nghe trên các cổng dự án:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,8080,27017 -ErrorAction SilentlyContinue |
    Select-Object LocalAddress,LocalPort,OwningProcess
# Thay 1234 bằng OwningProcess cần xác minh trước khi dừng ứng dụng
Get-Process -Id 1234
```

Cấu hình hiện tại dành cho truy cập trên chính máy chạy Docker. Backend kết nối MongoDB bằng hostname nội bộ `mongodb`; trình duyệt gọi API tại `http://localhost:8080/api`. Nếu đổi cổng hoặc truy cập từ máy khác, cần cập nhật `NEXT_PUBLIC_API_URL` trong build args của frontend và `CORS_ORIGINS` của backend trong Compose, sau đó chạy lại `docker compose up -d --build`. Biến API frontend được đưa vào lúc build; chỉ restart container sẽ không cập nhật giá trị này.

## Tài khoản quản trị mẫu

- Email: `admin@playstationsystem.vn`
- Mật khẩu: `Admin@123`

Chỉ dùng tài khoản này để demo. Hãy đổi mật khẩu và `JWT_SECRET` trước khi triển khai thực tế.

Mã mời tạo tài khoản quản trị trong môi trường local: `PLAYSTATION-SYSTEM-ADMIN-2026`. Có thể đổi mã này cùng `JWT_SECRET` bằng file `.env`; không commit file `.env` lên GitHub.

## Tài khoản khách hàng mẫu

- Email: `customer@playstationsystem.vn`
- Mật khẩu: `Customer@123`
- Serial bảo hành: `PS5S-VN-2026-0001`
- Phiếu hỗ trợ: `SP260902DEMO`

## Chạy thủ công

1. Khởi động MongoDB ở `mongodb://localhost:27017/playstation_system`.
2. Cài Java 21 và Maven, sau đó chạy `mvn spring-boot:run` trong `backend`.
3. Chạy `npm install` và `npm run dev` trong `frontend`.

## API chính

| Method       | Endpoint                                  | Mô tả                                   |
| ------------ | ----------------------------------------- | --------------------------------------- |
| POST         | `/api/auth/login`                         | Đăng nhập quản trị hoặc khách hàng      |
| POST         | `/api/auth/register`                      | Đăng ký tài khoản khách hàng            |
| GET          | `/api/products`                           | Danh sách sản phẩm và tồn khả dụng      |
| GET          | `/api/products/{slug}`                    | Chi tiết sản phẩm                       |
| GET/POST     | `/api/products/{slug}/reviews`            | Xem và gửi đánh giá                     |
| POST         | `/api/coupons/validate`                   | Kiểm tra voucher                        |
| POST         | `/api/orders`                             | Tạo đơn và giữ tồn kho                  |
| GET          | `/api/orders/{code}`                      | Tra cứu đơn                             |
| GET/PATCH    | `/api/customer/profile`                   | Xem và cập nhật hồ sơ thành viên        |
| GET          | `/api/customer/orders`                    | Lịch sử đơn hàng của thành viên         |
| GET/POST     | `/api/warranty/*`                         | Tra cứu serial và tạo yêu cầu bảo hành  |
| GET/POST     | `/api/support/*`                          | Tạo và tra cứu phiếu hỗ trợ             |
| GET          | `/api/admin/dashboard`                    | Số liệu dashboard                       |
| GET/PATCH    | `/api/admin/inventory`                    | Xem và điều chỉnh kho                   |
| GET          | `/api/admin/orders`                       | Danh sách đơn                           |
| PATCH        | `/api/admin/orders/{id}/status`           | Chuyển trạng thái đơn                   |
| GET/POST     | `/api/admin/serials`                      | Quản lý serial thiết bị                 |
| GET/POST/PUT | `/api/admin/suppliers`                    | Quản lý nhà cung cấp                    |
| GET/POST     | `/api/admin/purchase-orders`              | Danh sách và tạo phiếu nhập             |
| PATCH        | `/api/admin/purchase-orders/{id}/receive` | Nhận hàng vào kho                       |
| GET/PATCH    | `/api/admin/customer-care/*`              | Quản trị khách hàng, bảo hành và hỗ trợ |

## Cấu trúc

```text
.
├── frontend/              React UI cho khách hàng và quản trị
├── backend/               Spring Boot REST API
├── scripts/               Thiết lập, chạy và kiểm tra môi trường local
├── .env.example           Mẫu biến môi trường không chứa bí mật thật
├── docker-compose.yml     Frontend + API + MongoDB
└── README.md
```

## Hướng phát triển tiếp

Thanh toán sandbox qua cổng bên thứ ba, upload ảnh vào object storage, kiểm kê bằng máy quét, xuất Excel/PDF, thông báo email và phân quyền nhân viên chi tiết có thể được bổ sung trong giai đoạn tiếp theo.

## Kiểm thử liên tục

Workflow GitHub Actions tại `.github/workflows/ci.yml` tự động chạy lint/build frontend và test backend khi push hoặc tạo pull request vào nhánh `main`.
