# Tài Liệu Kỹ Thuật Form Engine

Công cụ biểu mẫu (Form Engine) là một giải pháp mạnh mẽ, hướng schema (schema-driven), được xây dựng để cung cấp khả năng render biểu mẫu linh hoạt và có thể mở rộng cao.

## Kiến Trúc Tổng Quan

Form Engine hoạt động dựa trên 5 thành phần cốt lõi:

1.  **Schema**: Định nghĩa cấu trúc, trường dữ liệu, quy tắc xác thực (validation) và các sự kiện (events) của form.
2.  **Registry**: Quản lý việc đăng ký các Component, Event Handler và Command Handler.
3.  **Pipeline Event**: Xử lý logic khi người dùng tương tác với các trường (biến đổi dữ liệu, xác thực).
4.  **Command System**: Thực hiện các hành động toàn cục lên form (submit, reset, validate toàn bộ).
5.  **Renderer**: Thành phần React nhận schema và dữ liệu để hiển thị giao diện.

## Thành Phần Chi Tiết

### 1. Schema Định Nghĩa (Schema Definition)

Schema là trung tâm của Form Engine. Nó được cấu tạo từ các hàng (rows), mỗi hàng chứa các trường (fields).

```typescript
interface FieldSchema {
  type: string; // Loại component (input, select,...)
  path: string; // Đường dẫn trong object data (ví dụ: "profile.email")
  label?: string; // Nhãn hiển thị
  required?: boolean; // Bắt buộc hay không
  events?: Event[]; // Các event xử lý (validate, transform)
  props?: any; // Thuộc tính bổ sung cho component
}
```

### 2. Hệ Thống Event (Event Pipeline)

Mỗi trường có thể đăng ký các event được kích hoạt bởi các trigger: `change`, `blur`, `submit`, hoặc `always`. Các event được thực hiện theo chuỗi (pipeline), kết quả của event trước là đầu vào của event sau.

Các loại event tích hợp sẵn:

- **Transforms**: `trim`, `lowercase`, `uppercase`, `toNumber`, `format`.
- **Validation**: `required`, `email`, `minLength`, `maxLength`, `range`.

### 3. Hệ Thống Lệnh (Command System)

Commands cho phép thực hiện các thao tác phức tạp trên toàn bộ form.

- `setValue`: Cập nhật giá trị một trường.
- `submit`: Chạy validate toàn bộ và gọi callback hoàn tất.
- `validateAll`: Kiểm tra tính hợp lệ của tất cả các trường dựa trên schema.
- `resetForm`: Đưa form về trạng thái ban đầu.

### 4. Đăng Ký Thành Phần (Component Registry)

Bạn có thể mở rộng Form Engine bằng cách đăng ký các component React của riêng mình.

```typescript
registerComponent("my-custom-type", MyCustomComponent);
```

## Cách Sử Dụng

### Khởi Tạo

Trước khi sử dụng, cần gọi `initializeFormEngine()` để đăng ký các thành phần mặc định.

```tsx
import { initializeFormEngine } from "./form-engine";

initializeFormEngine();
```

### Sử Dụng Trong React

Dữ liệu (`data`) và lỗi (`errors`) được quản lý bên ngoài (controlled) để đảm bảo tính minh bạch và dễ tích hợp với các thư viện quản lý state khác.

```tsx
import { FormEngineRenderer } from "./form-engine";

function MyForm() {
  const [data, setData] = useState({});
  const [errors, setErrors] = useState({});

  return (
    <FormEngineRenderer
      schema={mySchema}
      data={data}
      errors={errors}
      onChange={setData}
      onError={setErrors}
    />
  );
}
```

## Mở Rộng (Extensibility)

Form Engine được thiết kế theo hướng plugin. Bạn có thể tự viết:

- **Custom Validator**: Kiểm tra logic nghiệp vụ phức tạp.
- **Custom Transform**: Định dạng dữ liệu theo yêu cầu (ví dụ: tiền tệ, số điện thoại).
- **Custom Field**: Tạo giao diện nhập liệu phức tạp (ví dụ: trình chọn ngày, trình tải lên tệp).

---

_Tài liệu này được soạn thảo bằng tiếng Việt để hỗ trợ các nhà phát triển trong quá trình sử dụng và bảo trì hệ thống Form Engine._
