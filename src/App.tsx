import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { connectRealtimeSocket } from './services/realtimeSocket';
import { REALTIME_EVENTS } from './constants/realtimeEvents';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from './auth/AuthGate';
import { useQuoteRequests } from './hooks/useQuoteRequests';
import type { Role, User } from './types';
import { OWNER_FILTER_ASSIGNED_TO_ME } from './constants';

import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { NavProgressBar } from './components/NavProgressBar';
import { Toast } from './components/Toast';
import { LoadingOverlay } from './components/LoadingOverlay';
import { RouteFallback } from './components/RouteFallback';
import { ErrorBoundary } from './components/ErrorBoundary';

import { LoginPage } from './pages/LoginPage';

// Global modals: lazy-loaded và chỉ mount khi mở, tránh chạy hook/effect của cả 7 modal
// trên mỗi lần AppShell render khi người dùng chỉ đang duyệt bảng danh sách.
const CreateModal = lazy(() => import('./components/CreateModal').then((m) => ({ default: m.CreateModal })));
const PricingModal = lazy(() => import('./components/PricingModal').then((m) => ({ default: m.PricingModal })));
const RejectModal = lazy(() => import('./components/RejectModal').then((m) => ({ default: m.RejectModal })));
const ReturnModal = lazy(() => import('./components/ReturnModal').then((m) => ({ default: m.ReturnModal })));
const MarkClosedModal = lazy(() => import('./components/MarkClosedModal').then((m) => ({ default: m.MarkClosedModal })));
const ClosedNoticeModal = lazy(() => import('./components/ClosedNoticeModal').then((m) => ({ default: m.ClosedNoticeModal })));
const ExportModal = lazy(() => import('./components/ExportModal').then((m) => ({ default: m.ExportModal })));

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const RequestsPage = lazy(() => import('./pages/RequestsPage').then((m) => ({ default: m.RequestsPage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const CalculatorPage = lazy(() => import('./pages/CalculatorPage').then((m) => ({ default: m.CalculatorPage })));
const DetailPage = lazy(() => import('./pages/DetailPage').then((m) => ({ default: m.DetailPage })));
const StaffPage = lazy(() => import('./pages/StaffPage').then((m) => ({ default: m.StaffPage })));
const CustomersPage = lazy(() => import('./pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const PricingConfigPage = lazy(() => import('./pages/PricingConfigPage').then((m) => ({ default: m.PricingConfigPage })));
const NotificationConfigPage = lazy(() => import('./pages/NotificationConfigPage').then((m) => ({ default: m.NotificationConfigPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

import './index.css';

// ─── Layout Shell (chỉ render khi đã đăng nhập) ─────────────────────────────
interface AppShellProps {
  currentUser: User;
  currentRole: Role;
  handleLogout: () => Promise<void>;
  onUserUpdate: (user: User) => void;
}

function AppShell({ currentUser, currentRole, handleLogout, onUserUpdate }: AppShellProps) {
  const [isExportOpen, setIsExportOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Danh Sách Yêu Cầu (/requests) luôn đọc `requests[]` + `counts`. Tổng Quan (/) chỉ SALE/ORDER
  // cần list (bảng "Yêu cầu gần đây") — ADMIN lấy hết số liệu từ /stats do DashboardPage tự gọi,
  // không cần list lẫn counts từ hook nên bỏ qua request đó.
  const onDashboard = location.pathname === '/';
  const onRequestsList = location.pathname.startsWith('/requests');
  const listDataEnabled = onRequestsList || (onDashboard && currentRole !== 'ADMIN');
  // Danh mục/chất liệu: chỉ dropdown lọc ở Danh sách + Thư viện dùng prop này (modal tạo/sửa tự
  // kích hoạt qua isCreateOpen trong hook). Không tải lúc login.
  const masterDataEnabled = onRequestsList || location.pathname.startsWith('/library');

  const {
    requests, categories, materials, departments, teams, saleUsers, pricerUsers, selectedId, setSelectedId,
    selectedReq, pricingReq, statusSubFilter, setStatusSubFilter, searchTerm, setSearchTerm,
    categoryFilter, setCategoryFilter, materialFilter, setMaterialFilter,
    saleFilter, setSaleFilter, pricerFilter, setPricerFilter, assignedOrderFilter, setAssignedOrderFilter, departmentFilter, setDepartmentFilter, supplierFilter, setSupplierFilter, teamFilter, setTeamFilter,
    ownerFilter, setOwnerFilter, timeRangeFilter, setTimeRangeFilter,
    startDateFilter, setStartDateFilter, endDateFilter, setEndDateFilter, currentPage, setCurrentPage,
    includeLocked, setIncludeLocked,
    pageSize, setPageSize, totalRecords, totalPages, counts,
    loading, loadingMessage, uploadProgress,
    listLoading, toastMessage, setToastMessage, isCreateOpen, setIsCreateOpen, editingReq,
    calculatorData, pricingReqId, setPricingReqId, rejectReqId, setRejectReqId,
    returnReqId, setReturnReqId, closeOptionReq, setCloseOptionReq, closedNoticeCode, setClosedNoticeCode, actionTick,
    handleTabChange, handleResetFilters,
    handleOpenCreate, handleOpenEdit, handleCreateOrUpdateSubmit, handleDeleteRequest, handleAccept,
    handleQuoteNow,
    handlePricingSubmit,
    handleRejectSubmit, handleReturnSubmit, handleResubmitDirect,
    handleCancelRequest, handleRestoreRequest,
    handleMarkClosedClick, handleUnmarkClosed, handleCloseOptionSubmit,
    refreshQuietly,
  } = useQuoteRequests(currentUser, currentRole, listDataEnabled, masterDataEnabled);

  // Socket /realtime — 1 kết nối duy nhất suốt phiên đăng nhập (dùng chung cho cả Realtime trạng thái & Chat)
  const [globalSocket, setGlobalSocket] = useState<any>(null);

  // refreshQuietly được tạo lại mỗi render của useQuoteRequests — giữ bản mới nhất qua ref để
  // effect dưới không phải reconnect socket mỗi lần nó đổi tham chiếu.
  const refreshQuietlyRef = useRef(refreshQuietly);
  useEffect(() => {
    refreshQuietlyRef.current = refreshQuietly;
  }, [refreshQuietly]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const socket = connectRealtimeSocket();
    setGlobalSocket(socket);

    // Nhiều đơn đổi trạng thái dồn dập (1 người xử lý hàng loạt, hoặc nhiều người thao tác cùng lúc)
    // sẽ bắn 1 loạt STATUS_CHANGED. Debounce ~800ms: cả loạt gộp thành đúng 1 lần refresh danh sách.
    let statusChangedTimer: ReturnType<typeof setTimeout> | null = null;
    const handleStatusChanged = () => {
      if (statusChangedTimer) clearTimeout(statusChangedTimer);
      statusChangedTimer = setTimeout(() => refreshQuietlyRef.current(), 800);
    };
    socket.on(REALTIME_EVENTS.STATUS_CHANGED, handleStatusChanged);

    return () => {
      if (statusChangedTimer) clearTimeout(statusChangedTimer);
      socket.off(REALTIME_EVENTS.STATUS_CHANGED, handleStatusChanged);
      socket.disconnect();
      setGlobalSocket(null);
    };
  }, [currentUser?.id]);

  const getSidebarKey = () => {
    const p = location.pathname;
    if (p === '/') return 'OVERVIEW';
    if (p.startsWith('/requests')) return 'ALL';
    if (p.startsWith('/library')) return 'LIBRARY';
    if (p.startsWith('/calculator')) return 'CALCULATOR';
    if (p.startsWith('/staff')) return 'STAFF';
    if (p.startsWith('/customers')) return 'CUSTOMERS';
    if (p.startsWith('/pricing-config')) return 'PRICING_CONFIG';
    if (p.startsWith('/notification-config')) return 'NOTIFICATION_CONFIG';
    return 'OVERVIEW';
  };

  const handleSidebarChange = (filter: string) => {
    const map: Record<string, string> = {
      OVERVIEW: '/', ALL: '/requests', LIBRARY: '/library', CALCULATOR: '/calculator', STAFF: '/staff', CUSTOMERS: '/customers', PRICING_CONFIG: '/pricing-config', NOTIFICATION_CONFIG: '/notification-config',
    };
    navigate(map[filter] ?? '/requests');
    // Chỉ Tổng Quan (OVERVIEW) và Danh Sách Yêu Cầu (ALL) thật sự dùng requests/counts từ
    // useQuoteRequests — Thư viện/Máy tính giá/Nhân viên/Khách hàng/Cấu hình giá đều tự fetch data
    // riêng (nhận 0 prop requests/counts, xem route trong Routes bên dưới), gọi handleTabChange cho
    // mấy trang này chỉ tốn 1 query DB ngầm vô ích, không trang nào đọc kết quả.
    if (filter === 'OVERVIEW' || filter === 'ALL') {
      handleTabChange(filter);
    }
  };

  const handleOpenDetail = (id: string) => {
    setSelectedId(id);
    // Nếu item đã có sẵn trong danh sách đang tải (trường hợp phổ biến nhất khi bấm
    // từ 1 dòng trong bảng), chỉ cần điều hướng — không cần load lại toàn bộ danh sách.
    const alreadyLoaded = requests.some((r) => r.id === id || r.code === id);
    if (!alreadyLoaded) {
      handleTabChange('DETAIL');
    }
    navigate(`/requests/${id}`);
  };

  // "Xem thêm" từ search tổng ở Header (mục Yêu Cầu) — nhảy qua trang Danh Sách với đúng từ khóa,
  // bỏ giới hạn "chỉ đơn của tôi" (ownerFilter) để search tổng không bị bó hẹp phạm vi.
  const handleSearchRequestsFromHeader = (query: string) => {
    setSearchTerm(query);
    setOwnerFilter('ALL');
    setCurrentPage(1);
    navigate('/requests');
  };

  return (
    <div
      className={`w-screen h-screen flex flex-row overflow-hidden bg-white ${currentRole === 'ORDER' ? 'order-mode-active' : ''}`}
    >
      <Sidebar
        currentFilter={getSidebarKey()}
        onFilterChange={handleSidebarChange}
        counts={counts}
        user={currentUser!}
        currentRole={currentRole}
        onOpenCreate={handleOpenCreate}
      />

      <div className="flex-1 flex flex-col h-screen overflow-visible min-w-0 ml-[72px]">
        <Header
          user={currentUser!}
          currentRole={currentRole}
          onOpenCreateModal={handleOpenCreate}
          onLogout={handleLogout}
          onUserUpdate={onUserUpdate}
          onSelectReq={handleOpenDetail}
          onSearchRequests={handleSearchRequestsFromHeader}
        />

        <main className="flex-1 min-w-0 p-[20px] overflow-y-auto flex flex-col gap-[20px] box-border animate-page-fade" key={location.pathname}>
          <ErrorBoundary inline>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={
              <DashboardPage requests={requests} counts={counts} currentRole={currentRole}
                currentUser={currentUser} ownerFilter={ownerFilter} setOwnerFilter={setOwnerFilter}
                onSelectReq={handleOpenDetail} onOpenCreateModal={handleOpenCreate}
                onFilterStatus={(status) => { setStatusSubFilter(status); setCurrentPage(1); navigate('/requests'); }} />
            } />

            <Route path="/requests" element={
              <RequestsPage
                requests={requests} categories={categories} materials={materials}
                departments={departments} saleUsers={saleUsers} pricerUsers={pricerUsers}
                currentRole={currentRole} currentUser={currentUser!} socket={globalSocket} counts={counts}
                statusSubFilter={statusSubFilter} setStatusSubFilter={setStatusSubFilter}
                searchTerm={searchTerm} setSearchTerm={setSearchTerm}
                categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter}
                materialFilter={materialFilter} setMaterialFilter={setMaterialFilter}
                saleFilter={saleFilter} setSaleFilter={setSaleFilter}
                pricerFilter={pricerFilter} setPricerFilter={setPricerFilter}
                assignedOrderFilter={assignedOrderFilter} setAssignedOrderFilter={setAssignedOrderFilter}
                departmentFilter={departmentFilter} setDepartmentFilter={setDepartmentFilter}
                supplierFilter={supplierFilter} setSupplierFilter={setSupplierFilter}
                teamFilter={teamFilter} setTeamFilter={setTeamFilter} teams={teams}
                ownerFilter={ownerFilter} setOwnerFilter={setOwnerFilter}
                timeRangeFilter={timeRangeFilter} setTimeRangeFilter={setTimeRangeFilter}
                startDateFilter={startDateFilter} setStartDateFilter={setStartDateFilter}
                endDateFilter={endDateFilter} setEndDateFilter={setEndDateFilter}
                includeLocked={includeLocked} setIncludeLocked={setIncludeLocked}
                currentPage={currentPage} setCurrentPage={setCurrentPage}
                pageSize={pageSize} setPageSize={setPageSize}
                totalRecords={totalRecords} totalPages={totalPages}
                scopeFilter={ownerFilter}
                setScopeFilter={(sc) => {
                  setOwnerFilter(sc === 'MY_REQ' || sc === OWNER_FILTER_ASSIGNED_TO_ME ? sc : 'ALL');
                  // Chọn "Đơn được giao cho tôi" thì bỏ ô "Người được giao" đích danh — 2 điều kiện cùng lúc mâu thuẫn nhau.
                  if (sc === OWNER_FILTER_ASSIGNED_TO_ME) setAssignedOrderFilter('ALL');
                  setCurrentPage(1);
                }}
                onSelectReq={handleOpenDetail} onEdit={handleOpenEdit}
                onAccept={handleAccept}
                onQuoteNow={handleQuoteNow}
                onPricing={(id) => setPricingReqId(id)}
                onReject={(id) => setRejectReqId(id)}
                onReturn={(id) => setReturnReqId(id)}
                onResubmit={handleResubmitDirect}
                onCancel={handleCancelRequest}
                onRestore={handleRestoreRequest}
                onDelete={handleDeleteRequest}
                onMarkClosed={handleMarkClosedClick}
                onUnmarkClosed={handleUnmarkClosed}
                onOpenCreate={handleOpenCreate}
                onOpenExport={currentRole === 'SALE' ? undefined : () => setIsExportOpen(true)}
                onResetFilters={() => { handleResetFilters(); }}
                selectedId={selectedReq?.id || selectedId || null}
              />
            } />

            <Route path="/requests/:id" element={
              <DetailPage
                selectedReq={selectedReq} currentRole={currentRole} currentUser={currentUser!}
                socket={globalSocket}
                refreshKey={actionTick}
                onEdit={handleOpenEdit}
                onAccept={handleAccept}
                onQuoteNow={handleQuoteNow}
                onPricing={(id) => setPricingReqId(id)}
                onReject={(id) => setRejectReqId(id)}
                onReturn={(id) => setReturnReqId(id)}
                onResubmit={handleResubmitDirect}
                onMarkClosed={handleMarkClosedClick}
                onUnmarkClosed={handleUnmarkClosed}
                onCancel={handleCancelRequest}
                onRestore={handleRestoreRequest}
              />
            } />

            <Route path="/library" element={
              <LibraryPage categories={categories} materials={materials}
                currentRole={currentRole}
                initialTimeRange={
                  (['ALL', 'TODAY', 'THIS_WEEK', 'THIS_MONTH'] as const).includes(
                    timeRangeFilter as never,
                  )
                    ? (timeRangeFilter as 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH')
                    : 'ALL'
                }
                onSelectReq={handleOpenDetail} />
            } />

            <Route path="/calculator" element={
              <CalculatorPage currentRole={currentRole} onApplyToNewRequest={handleOpenCreate} />
            } />

            <Route path="/staff" element={
              currentRole === 'ADMIN' ? <StaffPage /> : <Navigate to="/" replace />
            } />

            <Route path="/customers" element={
              currentRole === 'ADMIN' ? <CustomersPage /> : <Navigate to="/" replace />
            } />

            <Route path="/pricing-config" element={
              currentRole === 'ORDER' || currentRole === 'ADMIN' ? <PricingConfigPage /> : <Navigate to="/" replace />
            } />

            <Route path="/notification-config" element={
              currentRole === 'ADMIN' ? <NotificationConfigPage /> : <Navigate to="/" replace />
            } />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Modals — chỉ mount khi đang mở (state !== null / true) */}
      <Suspense fallback={<LoadingOverlay message="Đang mở..." />}>
        {isCreateOpen && (
          <CreateModal isOpen onClose={() => setIsCreateOpen(false)}
            onSubmit={handleCreateOrUpdateSubmit} categories={categories} materials={materials}
            editingReq={editingReq}
            saleName={currentUser!.name} calculatorData={calculatorData} />
        )}

        {pricingReqId !== null && (
          <PricingModal isOpen onClose={() => setPricingReqId(null)}
            onSubmit={handlePricingSubmit} selectedReq={pricingReq} currentRole={currentRole} materials={materials} />
        )}

        {rejectReqId !== null && (
          <RejectModal isOpen onClose={() => setRejectReqId(null)}
            onSubmit={handleRejectSubmit} />
        )}

        {returnReqId !== null && (
          <ReturnModal isOpen onClose={() => setReturnReqId(null)}
            onSubmit={handleReturnSubmit} />
        )}

        {closeOptionReq !== null && (
          <MarkClosedModal
            isOpen
            reqCode={closeOptionReq.code}
            options={(closeOptionReq.options || []).filter((o) => o.quotedPrice != null)}
            onClose={() => setCloseOptionReq(null)}
            onSubmit={handleCloseOptionSubmit}
          />
        )}

        {closedNoticeCode !== null && (
          <ClosedNoticeModal isOpen reqCode={closedNoticeCode} onClose={() => setClosedNoticeCode(null)} />
        )}

        {isExportOpen && currentRole !== 'SALE' && (
          <ExportModal isOpen onClose={() => setIsExportOpen(false)}
            categories={categories} materials={materials}
            initialFilters={{
              status: statusSubFilter,
              categoryId: categoryFilter,
              materialId: materialFilter,
              ownerId: ownerFilter === 'MY_REQ' ? currentUser.id : undefined,
              timeRange: timeRangeFilter,
              startDate: startDateFilter,
              endDate: endDateFilter,
              search: searchTerm,
            }} />
        )}
      </Suspense>

      {loading && <LoadingOverlay message={loadingMessage} progress={uploadProgress} />}

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <NavProgressBar show={listLoading} />
    </div>
  );
}

// ─── App Root: Điều hướng chính với Route /login độc lập ─────────────────
export function App() {
  const { currentUser, currentRole, authLoading, handleLoginSuccess, handleLogout, updateCurrentUser } = useAuth();

  // Chờ khôi phục phiên từ cookie (getProfileApi) trước khi quyết định điều hướng —
  // nếu không, login Lark (chỉ set cookie rồi redirect) sẽ bị đá về /login ngay.
  if (authLoading) {
    return <LoadingOverlay />;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={<LoginPage currentUser={currentUser} onLoginSuccess={handleLoginSuccess} />}
      />
      <Route
        path="/*"
        element={
          currentUser ? (
            <AppShell
              currentUser={currentUser}
              currentRole={currentRole}
              handleLogout={handleLogout}
              onUserUpdate={updateCurrentUser}
            />
          ) : <Navigate to="/login" replace />
        }
      />
    </Routes>
  );
}

export default App;
