export type Role = 'SALE' | 'ORDER' | 'ADMIN';

// CANCELLED ("Đã hủy") chỉ ADMIN nhận được từ BE; Sale/Order không bao giờ thấy đơn ở trạng thái này.
export type QuoteStatus = 'PENDING' | 'PROCESSING' | 'QUOTED' | 'REJECTED' | 'NEED_MORE_INFO' | 'CLOSED' | 'CANCELLED';

export interface StatusCounts {
  total: number;
  myReq?: number;
  pending: number;
  processing: number;
  needMoreInfo: number;
  quoted: number;
  rejected: number;
  closed: number;
  // Chỉ ADMIN có số khác 0 (tab "Đã hủy"); không cộng vào `total`.
  cancelled?: number;
}

// Team của người dùng — khác Department (phòng ban chọn theo từng đơn). `_count` chỉ có ở bản phân trang.
export interface Team {
  id: string;
  name: string;
  _count?: { users: number };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string | null;
  department?: {
    id: string;
    name: string;
  };
  team?: { id: string; name: string } | null;
  createdAt?: string;
}

export interface BaseMetal {
  id: string;
  name: string;
  isActive: boolean;
  isDefault: boolean;
  priceVnd: number;
  changePct: number | null;
  updatedAt: string | null;
  updatedByName: string | null;
}

export interface BaseMetalPriceHistoryItem {
  id: string;
  baseMetalId: string;
  baseMetalName: string;
  priceVnd: number;
  changePct: number | null;
  isActive: boolean;
  updatedById: string | null;
  updatedByName: string | null;
  createdAt: string;
  source: string | null;
}

export interface Material {
  id: string;
  name: string;
  // % dùng nhân với giá kim loại gốc lúc tính giá (vàng theo tuổi: vd 18K=75; Bạc/Bạch kim = 100)
  priceRatioPct: number;
  // Kim loại gốc dùng để tra giá thị trường — undefined/null = phi kim loại (đá/phụ kiện)
  baseMetalId?: string | null;
  baseMetal?: { id: string; name: string; isDefault: boolean } | null;
  // Công thức tính lãi chất liệu này dùng — nhiều chất liệu có thể trỏ chung 1 công thức
  pricingFormulaId: string;
  pricingFormula?: PricingFormula;
}

export interface ProductCategory {
  id: string;
  name: string;
  laborCost?: number | null;
  // VAT chuẩn theo danh mục sản phẩm — mỗi danh mục có thể có mức VAT riêng (giống laborCost)
  vatRate?: number | null;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  province?: { id: string; name: string; code?: string };
  ward?: { id: string; name: string; code?: string };
  note?: string;
}

export interface CustomerStatRow {
  customer: Customer;
  totalOrders: number;
  totalClosed: number;
  closedValue: number;
  lastOrder: string | null;
}

export interface CustomerStatsResponse {
  data: CustomerStatRow[];
  meta: { total: number; page: number; limit: number; totalPages: number };
  totalClosedValueAll: number;
}

export interface CustomerMonthComparisonResponse {
  current: { customerCount: number; closedValue: number };
  previous: { customerCount: number; closedValue: number };
  // null = tháng trước bằng 0, không có mốc để tính % tăng/giảm
  customerCountDeltaPct: number | null;
  closedValueDeltaPct: number | null;
}

export interface QuoteRequestImage {
  id: string;
  imageUrl: string;
}

export interface QuoteOptionMaterial {
  id?: string;
  optionId?: string;
  materialId: string;
  materialName?: string;
  weightChi?: number;
  // Giá vốn kim loại thô RIÊNG của dòng chất liệu này (khác metalRawCost trên QuoteOption là
  // tổng cả phương án) — BE tính sẵn, FE chỉ đọc. NULL ở record cũ tạo trước khi có field này.
  rawCost?: number | null;
  material?: {
    id: string;
    name: string;
    code?: string;
  };
}

export interface QuoteOptionStone {
  id?: string;
  optionId?: string;
  stoneId: string;
  stoneName?: string;
  // BE mapOptionDetail (dùng cho response chi tiết) trả stoneType PHẲNG ở đây, không lồng trong
  // `stone` nữa — `stone` bên dưới chỉ còn dùng ở vài chỗ khác đọc dữ liệu chưa qua mapOptionDetail.
  stoneType?: string;
  // Giác cắt / size — cũng PHẲNG từ mapOptionDetail. 2 đá cùng tên khác size là 2 loại khác giá.
  stoneCut?: string | null;
  stoneSize?: string | null;
  quantity: number;
  // Trỏ tới id (ở trên) của dòng đá CHỦ (MAIN) mà đá tấm này gắn riêng — null/undefined = đá chủ,
  // hoặc đá tấm orphan (dùng chung, không gắn đá chủ cụ thể nào). Chỉ có khi load lại option đã lưu.
  parentStoneId?: string | null;
  stone?: {
    id: string;
    name: string;
    stoneType?: string;
    price?: number;
  };
}

export interface QuoteOption {
  id?: string;
  quoteRequestId?: string;
  optionName: string;
  materialName?: string;
  weightChi?: number;
  laborCost?: number;
  stoneCost?: number;
  stoneDescription?: string;
  totalMetalCost?: number;
  metalRawCost?: number;
  stonePrice?: number;
  vat?: number;
  quotedPrice: number;
  // Giá tính LẠI theo config hiện tại (giá kim loại/đá/tỷ lệ/VAT hôm nay) — BE trang Thư Viện/
  // Quản Lý Sản Phẩm luôn tính kèm. null = không tính được (thiếu config), fallback hiển thị
  // quotedPrice gốc. undefined = trang không yêu cầu tính live.
  livePrice?: number | null;
  priceBreakdown?: { material: number; stone: number };
  livePriceBreakdown?: { material: number; stone: number };
  // Cấu thành lãi/VAT do BE tính sẵn (option-mapper.util computeCostBreakdown) — FE CHỈ hiển thị,
  // không tự tính. null/undefined khi option chưa đủ dữ liệu (nháp chưa có giá / đơn cũ).
  costBreakdown?: {
    metalVatAmount: number;
    metalProfit: number;
    stoneVatAmount: number;
    stoneProfit: number;
  } | null;
  quotedDate?: string;
  isSelected?: boolean;
  // Trạng thái được chọn lưu ở BE (QuoteOption.selectionStatus) — SELECTED = đang dùng báo giá chính,
  // CLOSED = khách đã chốt đúng phương án này, NONE = không có gì đặc biệt (mặc định).
  selectionStatus?: 'NONE' | 'SELECTED' | 'CLOSED';
  // true = Order không được chọn làm giá chính (PricingModal) — option Sale gửi kèm nhưng KHÁC
  // chất liệu Sale thực sự yêu cầu (vd phương án so sánh tuổi vàng tự sinh lúc Sale tạo đơn). Vẫn
  // hiển thị để tham khảo, chỉ khóa hành động chọn/thêm.
  locked?: boolean;
  // Gắn cụm cho các phương án đính kèm (locked) đi kèm ĐÚNG 1 phương án chính (locked=false) —
  // cùng groupId = cùng 1 lần "Tính Giá Ngay" (hoặc cùng 1 yêu cầu Sale gửi lên), dùng để lồng
  // hiển thị các phương án đính kèm bên trong card của phương án chính, không hiện dạng list rời.
  groupId?: string;
  note?: string;
  materials?: QuoteOptionMaterial[];
  stones?: QuoteOptionStone[];
}

// Input thô của 1 phương án trước khi qua sanitizeQuoteOption (services/api.ts) — dữ liệu đến
// thẳng từ state form (CalculatorPage/PricingModal/CreateModal), số có thể là string (input
// chưa parse), và materials/stones chấp nhận cả `id` lẫn `materialId`/`stoneId` do nhiều nơi
// tạo option theo quy ước field khác nhau.
export interface QuoteOptionDraftMaterial {
  materialId?: string;
  id?: string;
  weightChi?: number | string;
}

export interface QuoteOptionDraftStone {
  stoneId?: string;
  id?: string;
  quantity?: number | string;
  qty?: number | string;
  // Vị trí (index 0-based) của dòng đá CHỦ trong CHÍNH mảng stones[] gửi lên — BE resolve thành
  // parentStoneId thật lúc insert. Chỉ set khi đá tấm này gắn riêng cho 1 đá chủ cụ thể.
  parentIndex?: number;
}

export interface QuoteOptionDraft {
  id?: string;
  optionName?: string;
  isSelected?: boolean;
  weightChi?: number | string;
  laborCost?: number | string;
  stoneCost?: number | string;
  vat?: number | string;
  quotedPrice?: number | string;
  totalMetalCost?: number | string;
  metalRawCost?: number | string;
  stonePrice?: number | string;
  note?: string;
  stoneDescription?: string;
  materials?: QuoteOptionDraftMaterial[];
  stones?: QuoteOptionDraftStone[];
}

// Nhà cung cấp (NCC) — chỉ ORDER/ADMIN thấy. Mã `code` (NCC-0001) do DB tự sinh.
export interface Supplier {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: { id: string; name: string } | null;
  // null = chưa từng sửa
  updatedBy?: { id: string; name: string } | null;
}

// NCC gắn trên 1 yêu cầu. deletedAt có giá trị = NCC đã bị xóa mềm sau khi gắn (vẫn hiện tên, kèm "(đã xóa)").
export interface QuoteRequestSupplier {
  id: string;
  code: string;
  name: string;
  deletedAt?: string | null;
}

export interface QuoteRequest {
  id: string;
  code: string;
  status: QuoteStatus;
  // Tên + mã sản phẩm do Sale nhập lúc tạo yêu cầu (BE lưu ở quote_requests.product_name/product_code).
  productName: string;
  productCode?: string | null;
  department?: { id: string; name: string };
  desiredLeadTime?: string;
  desiredDate?: string;
  customerMeasurements?: string;
  // Ghi chú thêm Sale nhập lúc tạo/sửa yêu cầu — có thể chứa link ảnh/video, hiển thị dạng
  // clickable link ở trang chi tiết cho Order xem.
  note?: string;
  closeRatePct?: number;
  // Tiền kiểm định Order nhập lúc báo giá — đã cộng sẵn vào quotedPrice của từng option.
  inspectionFee?: number;
  vat?: number;
  quotedPrice?: number;
  quotedDate?: string;
  rejectReason?: string;
  returnReason?: string;
  acceptedAt?: string;
  returnedAt?: string;
  // Chỉ có khi ADMIN xem đơn đã hủy: mốc hủy + trạng thái ngay trước khi hủy (để hiện banner/khôi phục).
  cancelledAt?: string | null;
  cancelledFromStatus?: QuoteStatus | null;
  options?: QuoteOption[];
  // Khối lượng ở cấp yêu cầu — chỉ có ở dữ liệu cũ / một số response thô; UI ưu tiên đọc
  // weightChi của phương án, đây chỉ là fallback hiển thị badge.
  weightChi?: number | string | null;
  version: number;
  createdAt: string;
  updatedAt: string;

  customerName?: string;
  customerId?: string;
  categoryId?: string;
  requesterId?: string;
  assigneeId?: string;
  // Order được hệ thống tự giao lúc Sale tạo đơn (chia đều theo ngày) — khác assignee là người
  // thực sự tiếp nhận/báo giá. null với đơn cũ.
  assignedOrderId?: string | null;
  assignedOrder?: Pick<User, 'id' | 'name' | 'email'> | null;
  // NCC do ORDER/ADMIN chọn lúc báo giá. BE KHÔNG trả hai trường này cho Sale; null/undefined với đơn
  // chưa báo giá hoặc đơn cũ.
  supplierId?: string | null;
  supplier?: QuoteRequestSupplier | null;
  customer?: Customer;
  material?: Material;
  materials?: Material[];
  category?: ProductCategory;
  requester?: User;
  assignee?: User;
  createdBy?: User;
  images?: QuoteRequestImage[];
  videoUrl?: string;
}

export interface FilterOptions {
  status?: QuoteStatus;
  search?: string;
  page?: number;
  limit?: number;
  customerId?: string;
}
export interface CalculatorPageProps {
  currentRole?: Role;
  onApplyToNewRequest?: (productData: CalculatorHandoff) => void;
}

// Dữ liệu "Áp dụng sang yêu cầu mới" — CalculatorPage bàn giao cho CreateModal qua
// useQuoteRequests.calculatorData. Không phải payload gửi BE; CreateModal đọc để prefill form.
export interface CalculatorHandoff {
  categoryId?: string;
  materialType?: string;
  materials?: MaterialRow[];
  stones?: { id?: string; stoneId?: string; quantity?: number }[];
  suggestedPrice?: number | null;
  note?: string;
  options?: QuoteOption[];
}

export type MaterialRow = {
  id: string;
  materialId: string;
  materialName: string;
  weightChi: string;
};

 export type StoneRow = {
  id: string;
  stoneType: 'MAIN' | 'SIDE' | '';
  stoneId: string;
  qty: number;
  // Chỉ set khi stoneType SIDE — id của dòng đá chủ (MAIN) mà viên đá tấm này đính kèm riêng.
  parentId?: string;
  // Tên đá tại thời điểm load — dùng làm nhãn dự phòng khi đá đã ngừng bán (isActive=false, không
  // còn trong stoneCatalog để chọn) nhưng option cũ vẫn tham chiếu tới, tránh hiện dropdown trống.
  stoneName?: string;
};

export type StoneCatalogItem = { id: string; stoneType: 'MAIN' | 'SIDE'; name: string; cut?: string; size?: string; price: number };

export type CalcResult = {
  totalMetalCost: number;
  metalRawCost?: number;
  laborCost: number;
  stoneCost: number;
  stonePrice: number;
  materialPrice?: number;
  vatRate: number;
  vatAmount: number;
  quotedPrice: number;
  profitMarginLabel?: string;
  // Cấu thành lãi/VAT — BE tính sẵn, FE chỉ hiển thị.
  metalVatAmount?: number;
  metalProfit?: number;
  stoneVatAmount?: number;
  stoneProfit?: number;
  breakdown?: { materialId: string; materialName: string; weightChi: number; cost: number }[];
};

export type SortMode = 'RECENT' | 'TOP_SPEND' | 'MOST_ORDERS';

export interface DashboardPageProps {
  requests: QuoteRequest[];
  counts: StatusCounts;
  currentRole: Role;
  currentUser: User;
  // Phạm vi "Chỉ mình tôi" — dùng chung state với trang Danh Sách (SALE/ORDER), Admin không đọc.
  ownerFilter: string;
  setOwnerFilter: (v: string) => void;
  onSelectReq: (id: string) => void;
  onOpenCreateModal?: () => void;
  // Bấm vào 1 ô trạng thái trong "Số lượng yêu cầu theo trạng thái" (SALE) — điều hướng sang
  // trang danh sách và lọc sẵn theo đúng trạng thái đó.
  onFilterStatus?: (status: string) => void;
}

export interface DashboardTimelineBucket {
  key: string; label: string;
  pending: number; processing: number; needMoreInfo: number;
  quoted: number; rejected: number; closed: number; total: number;
}

export interface DashboardChartsResponse {
  timeline: DashboardTimelineBucket[];
  saleStats: { id: string; name: string; total: number; closed: number }[];
  categoryDistribution: { name: string; value: number }[];
  materialDistribution: { name: string; value: number }[];
  priceRangeDistribution: { label: string; value: number }[];
  featuredProducts: { key: string; productName: string; price: number; materialPrice?: number; stonePrice?: number; images?: QuoteRequestImage[] }[];
}

// Trang chi tiết có dropdown trạng thái giống bảng danh sách (quy tắc theo role/trạng thái dùng chung ở
// utils/statusActions.tsx), nên nhận đủ các handler đổi trạng thái. Modal (Từ chối/Trả lại/Chốt/Báo giá/
// Sửa) render ở cấp AppShell nên mở được từ cả hai trang.
export interface DetailPageProps {
  selectedReq: QuoteRequest | null;
  currentRole: Role;
  currentUser: User;
  socket?: import('socket.io-client').Socket | null;
  // Tăng mỗi khi có action ghi dữ liệu thành công (từ App) — trang chi tiết tải lại đơn đang xem.
  refreshKey?: number;
  onEdit: (req: QuoteRequest) => void;
  // Tiếp nhận / Báo giá luôn (ORDER/ADMIN) — cùng hành vi với trang Danh Sách: PENDING -> tiếp nhận (+ mở
  // modal nhập giá ngay với Báo giá luôn); PROCESSING -> "Chốt giá" mở thẳng modal nhập giá.
  onAccept: (id: string, version: number) => void | Promise<void>;
  onQuoteNow: (id: string, version: number) => void | Promise<void>;
  onPricing: (id: string) => void;
  onReject: (id: string) => void;
  onReturn: (id: string) => void;
  onResubmit: (id: string, req?: QuoteRequest) => void | Promise<void>;
  onMarkClosed: (id: string, req?: QuoteRequest) => void | Promise<void>;
  onUnmarkClosed: (id: string) => void | Promise<void>;
  // Chỉ ADMIN: hủy yêu cầu / khôi phục yêu cầu đã hủy (DetailPage tự hỏi xác nhận trước khi gọi).
  onCancel: (id: string) => void | Promise<void>;
  onRestore: (id: string) => void | Promise<void>;
}


export interface LibraryPageProps {
  categories: ProductCategory[];
  materials: Material[];
  currentRole: Role;
  onSelectReq: (id: string) => void;
  // Khoảng thời gian đang chọn ở filter toàn cục (Dashboard/Danh sách) — dùng làm MẶC ĐỊNH cho
  // bộ lọc thời gian của trang Thư Viện lúc mở (người dùng vẫn đổi tự do trong trang). Thu hẹp
  // working set khi vào Thư Viện, không phải luôn quét toàn bộ lịch sử.
  initialTimeRange?: TimeRange;
}

export type SortModeLibrary = 'PRICE_DESC' | 'PRICE_ASC' | 'RECENT';
export type TimeRange = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH';

// 1 yêu cầu báo giá đã QUOTED/CLOSED = 1 sản phẩm trên trang Thư Viện / Quản Lý Sản Phẩm (không gộp
// các yêu cầu giống nhau). Chi tiết sản phẩm là "Lịch sử báo giá": các phương án đã báo của yêu cầu.
export interface LibraryProduct {
  key: string;
  requestId: string;
  // Phương án chốt của thẻ — chỉ có với đơn chốt ≥ 2 phương án (mỗi phương án chốt 1 thẻ), còn lại null.
  // Cùng requestId, đây là danh tính thẻ khi gắn/bỏ sao.
  optionId: string | null;
  // Sao DÙNG CHUNG: ai gắn thì mọi role đều thấy, thẻ có sao luôn nằm đầu danh sách.
  isStarred: boolean;
  code: string;
  images?: QuoteRequestImage[];
  // Tên + mã sản phẩm Sale đã nhập lúc tạo yêu cầu.
  productName: string;
  productCode?: string | null;
  matStr: string;
  weightDisplay: string | null;
  stoneDisplay: string;
  saleName: string;
  pricerName?: string | null;
  // Ngày báo giá gần nhất của yêu cầu (fallback ngày tạo đơn).
  quotedAt?: string;
  // Khoảng giá ĐÃ BÁO của các phương án (đóng băng) — min === max khi chỉ 1 giá.
  priceMin?: number;
  priceMax?: number;
  // Khoảng giá HÔM NAY (giá sống của các phương án) — null khi không phương án nào tính được.
  livePriceMin?: number | null;
  livePriceMax?: number | null;
  // Lịch sử báo giá: từng phương án đã báo, giá thấp → cao.
  options: QuoteHistoryOption[];
  // Chỉ có khi đơn đã chốt từ 2 phương án: thẻ này là sản phẩm thứ `index` trong `count` sản phẩm của yêu cầu
  // (khi đó `options` chỉ gồm đúng phương án chốt của sản phẩm này).
  closedProduct?: { index: number; count: number };
}

export interface QuoteHistoryOption {
  optionName: string;
  // Giá đã báo khách ngày đó (đóng băng).
  price: number;
  // Giá tính lại hôm nay cho đúng cấu hình phương án này — null nếu BE không tính được.
  livePrice?: number | null;
  // % chênh lệch giá hôm nay so với lúc báo (BE tính sẵn) — null nếu không so được.
  livePriceDeltaPct?: number | null;
  priceBreakdown?: { material: number; stone: number };
  livePriceBreakdown?: { material: number; stone: number };
  selectionStatus?: string;
}

export interface LibraryProductsResponse {
  data: LibraryProduct[];
  // starredTotal: tổng thẻ có sao khớp bộ lọc (mọi trang) — huy hiệu xếp hạng "#n" chỉ đúng khi = 0.
  meta: { total: number; page: number; limit: number; totalPages: number; starredTotal: number };
}

// Kết quả "Sản phẩm" trong dropdown search tổng ở Header — rút gọn từ các option đã có giá
// (QUOTED/CLOSED) của các đơn khớp search, KHÔNG phải toàn bộ LibraryProduct của Thư Viện.
export interface HeaderSearchProduct {
  key: string;
  requestId: string;
  productName: string;
  price: number | null;
  materialPrice: number | null;
  stonePrice: number | null;
}

export interface ProductSpecModalProps {
  item: LibraryProduct;
  onClose: () => void;
  // Gắn/bỏ sao ngay trong modal; không truyền thì không hiện nút sao.
  onToggleStar?: (item: LibraryProduct) => void;
  starBusy?: boolean;
}

export interface LoginPageProps {
  currentUser: User | null;
  onLoginSuccess: (user: User) => void;
}

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export type MarginTier = { maxCost: number; divisor: number; margin: string };
export type PricingFormulaType = 'MARGIN_TIERS' | 'MULTIPLIER';
// Công thức tính lãi gắn theo NHÓM chất liệu (Material.pricingFormulaId) — MARGIN_TIERS dùng
// `config.tiers`, MULTIPLIER dùng `config.multipliers`.
export type PricingFormula = {
  id: string;
  name: string;
  formulaType: PricingFormulaType;
  config: { tiers?: MarginTier[]; multipliers?: number[] };
  isDefault: boolean;
  updatedAt?: string;
};
export type StoneItem = { id: string; stoneType: 'MAIN' | 'SIDE'; name: string; cut?: string; size?: string; price: number; updatedAt?: string; };
export type CategoryItem = { id: string; name: string; laborCost?: number | null; vatRate?: number | null };


export interface RequestsPageProps {
  requests: QuoteRequest[];
  categories: ProductCategory[];
  materials: Material[];
  currentRole: Role;
  currentUser: User;
  // Badge tin nhắn chưa đọc + mở chat ngay tại bảng — không truyền thì không hiện badge/chat.
  socket?: import('socket.io-client').Socket | null;
  counts: StatusCounts;
  statusSubFilter: string;
  setStatusSubFilter: (v: string) => void;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  categoryFilter: string;
  setCategoryFilter: (v: string) => void;
  materialFilter: string;
  setMaterialFilter: (v: string) => void;
  saleFilter?: string;
  setSaleFilter?: (v: string) => void;
  pricerFilter?: string;
  setPricerFilter?: (v: string) => void;
  assignedOrderFilter?: string;
  setAssignedOrderFilter?: (v: string) => void;
  departmentFilter?: string;
  setDepartmentFilter?: (v: string) => void;
  // Lọc theo NCC — chỉ ORDER/ADMIN (Sale không có bộ lọc này).
  supplierFilter?: string;
  setSupplierFilter?: (v: string) => void;
  departments?: { id: string; name: string }[];
  teamFilter?: string;
  setTeamFilter?: (v: string) => void;
  teams?: Team[];
  saleUsers?: User[];
  pricerUsers?: User[];
  ownerFilter: string;
  setOwnerFilter: (v: string) => void;
  timeRangeFilter: string;
  setTimeRangeFilter: (v: string) => void;
  startDateFilter: string;
  setStartDateFilter: (v: string) => void;
  endDateFilter: string;
  setEndDateFilter: (v: string) => void;
  includeLocked?: boolean;
  setIncludeLocked?: (v: boolean) => void;
  currentPage: number;
  setCurrentPage: (v: number) => void;
  pageSize: number;
  setPageSize: (v: number) => void;
  totalRecords: number;
  totalPages: number;
  scopeFilter: string;
  setScopeFilter: (v: string) => void;
  onSelectReq: (id: string) => void;
  onEdit: (req: QuoteRequest) => void;
  onAccept: (id: string, version: number) => void;
  // "Báo giá luôn" từ đơn PENDING: tiếp nhận (khóa đơn) rồi mở modal nhập giá ngay. Tách khỏi
  // onAccept vì onSuccess phải mở PricingModal, không chỉ reload danh sách.
  onQuoteNow: (id: string, version: number) => void;
  onPricing: (id: string) => void;
  onReject: (id: string) => void;
  onReturn: (id: string) => void;
  // `req`: đơn đang thao tác — trang chi tiết truyền kèm vì đơn có thể không nằm trong trang danh sách đã tải.
  onResubmit?: (id: string, req?: QuoteRequest) => void;
  onDelete?: (id: string) => void;
  onMarkClosed?: (id: string, req?: QuoteRequest) => void | Promise<void>;
  // Bỏ "Đã chốt" (chốt nhầm) — Sale tạo đơn hoặc Admin.
  onUnmarkClosed?: (id: string) => void | Promise<void>;
  onOpenCreate: () => void;
  // Không truyền khi role không được export (SALE) — RequestsPage ẩn nút khi prop vắng.
  onOpenExport?: () => void;
  onResetFilters: () => void;
  selectedId?: string | null;
    // Chỉ ADMIN được hủy/khôi phục — không truyền (hoặc role khác) thì QuoteTable không hiện option.
  onCancel?: (id: string) => void | Promise<void>;
  onRestore?: (id: string) => void | Promise<void>;

}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string | null;
  isApproved: boolean;
  isActive: boolean;
  department?: { id: string; name: string } | null;
  team?: { id: string; name: string } | null;
  createdAt: string;
}

export interface UserStatsResponse {
  totalUsers: number;
  byRole: { SALE: number; ORDER: number; ADMIN: number };
  byDept: { name: string; count: number }[];
  pendingCount: number;
}

export interface StaffPerformanceResponse {
  saleStats: {
    items: { id: string; name: string; total: number; closed: number; closeRate: number }[];
    total: number;
  };
  pricerStats: {
    items: { id: string; name: string; assignedCount: number; quotedCount: number; medianQuoteMs: number | null }[];
    total: number;
  };
}

// Hiệu suất của CHÍNH Order đang đăng nhập (GET /quote-requests/my-performance), theo kỳ lọc (ngày tạo
// đơn). quotedCount + medianQuoteMs cùng tập: đơn do chính Order này báo giá (dù giao cho người khác);
// medianQuoteMs = trung vị từ lúc tạo đơn tới lúc báo giá, cùng cách tính với cột "Thời gian trung bình"
// bên StaffPage.
export interface MyPerformanceResponse {
  assignedCount: number;
  quotedCount: number;
  medianQuoteMs: number | null;
}

// Hiệu suất TẤT CẢ Order (GET /quote-requests/pricer-performance) — Order xem được của nhau, không kèm
// số của Sale. BE đã xếp theo số đơn đã báo giá giảm dần. Cùng cách tính với cột bảng bên StaffPage.
export interface PricerPerformanceResponse {
  items: { id: string; name: string; assignedCount: number; quotedCount: number; medianQuoteMs: number | null }[];
}

export interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  // true = saved; false = failed (error already shown to the user).
  onSubmit: (payload: any) => Promise<boolean>;
  categories: ProductCategory[];
  materials: Material[];
  editingReq: QuoteRequest | null;
  saleName: string;
  calculatorData?: CalculatorHandoff | null;
}

export interface ChatMessage {
  id: string;
  quoteRequestId: string;
  senderId: string;
  senderName: string;
  content: string | null;
  imageUrl: string | null;
  createdAt: string;
  status?: 'sending' | 'sent' | 'failed';
}

export interface ChatPopupProps {
  quoteRequestId: string;
  currentUserId: string;
  currentUserName?: string;
  socket: import('socket.io-client').Socket;
  unreadCount: number;
  onOpenChange: (isOpen: boolean) => void;
  // Mở sẵn lúc mount — dùng khi bấm icon tin nhắn ở bảng Danh Sách, khỏi phải bấm lại nút nổi.
  initialOpen?: boolean;
}

// ── Cấu hình thông báo Lark (trang admin) ─────────────────────────────
// 1 bản ghi = 1 webhook Custom Bot của 1 nhóm Lark (bảng lark_webhook). `actions` = các hành động
// hệ thống (audit_logs.action) mà nhóm này nhận thông báo — nhiều nhóm có thể cùng nhận 1 hành động.
export interface LarkWebhook {
  id: string;
  chatName: string; // nhóm / phòng chat Lark đích (cột chat_name, NOT NULL)
  botName: string | null; // tên Custom Bot — tùy chọn, chỉ để nhận diện (cột bot_name)
  webhookUrl: string;
  hasSecret: boolean; // webhook_secret không trả về client, chỉ báo có/không
  isEnabled: boolean; // bật/tắt gửi qua webhook này (cột is_enabled)
  actions: string[]; // AuditAction đang bật cho webhook này (bảng lark_webhook_subscription)
  updatedByName: string | null; // updatedBy?.name
  updatedAt: string | null;
}

// Mục trong checklist "đăng ký hành động" — GET /lark-webhooks/actions
export interface LarkActionInfo {
  action: string; // key AuditAction, vd QUOTE_PRICE
  label: string; // nhãn tiếng Việt
  richCard: boolean; // true = gửi thẻ chi tiết (ảnh + giá), false = thẻ tóm tắt
}

// GET /lark-webhooks — lọc + phân trang HẾT ở BE, FE chỉ hiển thị.
export interface LarkWebhookListResponse {
  data: LarkWebhook[];
  meta: { total: number; page: number; limit: number; totalPages: number };
  stats: { total: number; enabled: number; actionsCovered: number };
}

// GET /lark-webhooks/updaters — cho dropdown lọc "người cập nhật"
export interface LarkUpdater {
  id: string;
  name: string;
}

// GET/PATCH /lark-webhooks/dm-bridge — công tắc tổng cầu chat web <-> Lark DM.
export interface LarkDmBridgeStatus {
  isEnabled: boolean;
  changedByName: string | null;
  changedAt: string | null;
}
export type CompareRow = { id: string; materialId: string; materialName: string; weightChi: string };

