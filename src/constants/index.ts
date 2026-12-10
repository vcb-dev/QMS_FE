export const STORAGE_KEYS = {
  USER: 'vcb_qms_user',
  // Unsent "create quote request" form, one per account (key suffix: user id). Text/select fields only.
  QUOTE_REQUEST_DRAFT: 'vcb_qms_quote_request_draft',
} as const;

// Giá trị "Phạm vi" của danh sách yêu cầu (ownerFilter) ngoài 'ALL' / 'MY_REQ': đơn được hệ thống tự
// giao cho chính Order đang đăng nhập (assignedOrderId). Chỉ role ORDER có lựa chọn này, và là mặc định.
export const OWNER_FILTER_ASSIGNED_TO_ME = 'ASSIGNED_TO_ME';

export const UI_CONSTANTS = {
  FALLBACK_PRODUCT_IMAGE: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36', // TODO: thay bằng ảnh local trong public/
  DEFAULT_PRICER_EMAIL: import.meta.env.VITE_DEFAULT_PRICER_EMAIL || '',

  PRODUCT_LIBRARY: {
    // Lưới sản phẩm cố định 5 cột (grid-cols-5) — page size là bội số 5 để hàng cuối luôn đầy.
    DEFAULT_PAGE_SIZE: 10,
    PAGE_SIZE_OPTIONS: [10, 15, 20, 30, 45],
    GRID_COLUMNS_DESKTOP: 5,
  },

  DASHBOARD: {
    RECENT_REQUESTS_LIMIT: 5,
    RECENT_PRODUCTS_LIMIT: 2,
    GRID_COLUMNS_DESKTOP: 4,
  },

  CREATE_QUOTE_REQUEST: {
    MAX_IMAGES: 5,
    MAX_VIDEO_SIZE_MB: 100,
    // Số khách hàng tối đa hiển thị trong dropdown chọn khách (danh sách mặc định lẫn kết quả tìm)
    CUSTOMER_DROPDOWN_LIMIT: 10,
    // Photos are shrunk in the browser before upload (see utils/imageCompression.ts), the same
    // settings as ChatVCB: longest edge, JPEG/WebP quality, and the size under which an image that
    // already fits the edge is sent untouched.
    IMAGE_MAX_EDGE: 2048,
    IMAGE_QUALITY: 0.85,
    IMAGE_KEEP_BELOW_BYTES: 300 * 1024,
  },

  QUOTE_TABLE: {
    // Số đo khách nhập tự do, có khi cả đoạn văn — dài hơn ngưỡng này thì cột chỉ hiện 1 dòng cắt
    // "...", bấm để xổ hết (xem MeasurementsCell).
    MEASUREMENTS_PREVIEW_CHARS: 20,
  },
};

export const PRICING_DEFAULTS = {
  WEIGHT_CHI: '1.2',
  LABOR_COST: 500000,
  VAT_PCT: 10,
  REFRESH_MS: 24 * 60 * 60 * 1000,
};

// Ánh xạ status -> field đếm trong các object StatusCounts (FilterBar, SaleStatusStatsGrid).
export const STATUS_COUNT_KEYS: Record<string, string> = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  NEED_MORE_INFO: 'needMoreInfo',
  QUOTED: 'quoted',
  REJECTED: 'rejected',
  CLOSED: 'closed',
};

// Màu/label dùng cho biểu đồ, ô lọc trạng thái (FilterBar, SaleStatusStatsGrid, DashboardPage).
export const STATUS_CHART_META: { value: string; label: string; color: string }[] = [
  { value: 'PENDING', label: 'Mới tạo', color: '#3b82f6' },
  { value: 'PROCESSING', label: 'Đang xử lý', color: '#f59e0b' },
  { value: 'NEED_MORE_INFO', label: 'Cần bổ sung', color: '#f97316' },
  { value: 'QUOTED', label: 'Hoàn thành', color: '#22c55e' },
  { value: 'CLOSED', label: 'Đã chốt', color: '#8b5cf6' },
  { value: 'REJECTED', label: 'Từ chối', color: '#ef4444' },
];

// Màu/label/nền dùng cho badge trạng thái trong bảng (QuoteTable, CustomersPage).
export const STATUS_BADGE_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  PENDING: { label: 'Mới tạo', color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  PROCESSING: { label: 'Đang xử lý', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  NEED_MORE_INFO: { label: 'Cần bổ sung', color: '#c2410c', bg: '#fff7ed', border: '#ffedd5' },
  QUOTED: { label: 'Đã báo giá', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
  REJECTED: { label: 'Từ chối', color: '#be123c', bg: '#fff1f2', border: '#fecdd3' },
  CLOSED: { label: 'Đã chốt', color: '#6d28d9', bg: '#f5f3ff', border: '#ddd6fe' },
  // Chỉ ADMIN thấy đơn đã hủy. CỐ Ý không có trong STATUS_CHART_META / STATUS_COUNT_KEYS: biểu đồ,
  // Dashboard và ô lọc xuất Excel không được hiển thị đơn hủy.
  CANCELLED: { label: 'Đã hủy', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
};

// Trạng thái ADMIN được phép hủy (khớp CANCELLABLE_QUOTE_STATUSES ở BE), kể cả đơn khách đã chốt. REJECTED/CANCELLED là trạng thái cuối.
export const CANCELLABLE_STATUSES: readonly string[] = ['PENDING', 'PROCESSING', 'NEED_MORE_INFO', 'QUOTED', 'CLOSED'];

// Ô lọc "Đã hủy" của ADMIN trong FilterBar (đếm riêng bằng counts.cancelled, không nằm trong tổng).
export const CANCELLED_TAB = { value: 'CANCELLED', label: 'Đã hủy', color: '#64748b' } as const;
// Nhãn hiển thị cho dropdown xem-thử-giao-diện-theo-role của Admin (Header.tsx)
export const ROLE_SWITCH_LABEL: Record<'SALE' | 'ORDER' | 'ADMIN', string> = {
  SALE: 'Sale',
  ORDER: 'Order',
  ADMIN: 'Admin',
};

export  const COMPANY_LOGO_URL = 'https://vienchibao.com/wp-content/uploads/2025/01/logo.png';
// Ảnh vuông (1024x1024) — đặt trong public/ nên tham chiếu thẳng qua URL gốc, không import qua src/assets
export const BACKGROUND_IMAGE_URL = '/screen.png';

export const STONE_PAGE_SIZE = 5;
export const CATEGORY_PAGE_SIZE = 10;
// Giá trị đại diện "không giới hạn" cho bậc lợi nhuận cuối cùng — hiển thị dạng ∞/toggle thay vì bắt nhập số khổng lồ
export const UNLIMITED_MAX_COST = 999_999_999_999;

// Map lựa chọn "Khách tỷ lệ chốt" (CreateModal) sang closeRatePct (%) gửi BE.
// Mọi lựa chọn đều có pct → luôn gửi field khi tạo/sửa đơn.
export const CLOSE_RATE_OPTIONS: { value: string; label: string; pct: number }[] = [
  { value: 'NOT_YET', label: 'Khách chưa chốt báo giá', pct: 50 },
  { value: 'DEPOSITED', label: 'Khách đã đặt cọc', pct: 100 },
  { value: 'SURE', label: 'Chắc chắn lấy hàng', pct: 90 },
  { value: 'REFERENCE', label: 'Khách đang tham khảo giá', pct: 25 },
];

export const PRIMARY_BLUE = '#2563eb';
export const PRIMARY_DARK = '#0f172a';