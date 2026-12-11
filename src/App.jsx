import React, { useState, useEffect, useCallback } from 'react';
import { api } from './api';
import LoginPage from './components/LoginPage';
import Layout from './components/Layout';
import DashboardView from './components/DashboardView';
import HouseholdsView from './components/HouseholdsView';
import BuddhistsView from './components/BuddhistsView';
import CauSieuView from './components/CauSieuView';
import DonationsView from './components/DonationsView';
import TuViView from './components/TuViView';
import LunarCalendarView from './components/LunarCalendarView';
import QuyYChucThoView from './components/QuyYChucThoView';
import SaoHanView from './components/SaoHanView';
import ImportExportView from './components/ImportExportView';
import SystemAdminView from './components/SystemAdminView';
import UsersView from './components/UsersView';
import PublicHouseholdPage from './components/PublicHouseholdPage';
import HouseholdFormModal from './components/HouseholdFormModal';
import BuddhistFormModal from './components/BuddhistFormModal';
import CauSieuFormModal from './components/CauSieuFormModal';
import { useToast } from './components/ToastProvider';

export default function App() {
  // Public QR Household Lookup route: /tra-cuu/:token (no login required)
  const publicMatch =
    typeof window !== 'undefined' ? window.location.pathname.match(/^\/tra-cuu\/([a-zA-Z0-9_-]+)/) : null;
  if (publicMatch) {
    return <PublicHouseholdPage token={publicMatch[1]} />;
  }

  const toast = useToast();
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedYear, setSelectedYear] = useState(2026);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [buddhistFilter, setBuddhistFilter] = useState(null);
  const [openHouseholdTarget, setOpenHouseholdTarget] = useState(null);

  // Quick-add modals from Dashboard
  const [quickModal, setQuickModal] = useState(null); // null | 'household' | 'buddhist' | 'cau_sieu'

  useEffect(() => {
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecking(false));
  }, []);

  const loadStats = useCallback(async () => {
    if (!user) return;
    setStatsLoading(true);
    try {
      const res = await api.getStats(selectedYear);
      setStats(res);
    } catch (err) {
      if (err.status === 401) setUser(null);
    } finally {
      setStatsLoading(false);
    }
  }, [user, selectedYear]);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  function handleDataChanged() {
    setRefreshKey((k) => k + 1);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch (_) {}
    setUser(null);
    setStats(null);
    toast.info('Đã đăng xuất khỏi hệ thống.');
  }

  function handleFilterBySao(sao, severity) {
    setBuddhistFilter({ sao, severity, ts: Date.now() });
    setActiveTab('buddhists');
  }

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-[#7B5D44]">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-[#E5D5BC] border-t-[#8C2318] rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium">Đang tải hệ thống Chùa Chơn Giác...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => {
          setUser(u);
          toast.success(`Chào mừng ${u.full_name} đăng nhập hệ thống!`);
        }}
      />
    );
  }

  return (
    <>
      <Layout
        user={user}
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab !== 'buddhists') setBuddhistFilter(null);
          setActiveTab(tab);
        }}
        selectedYear={selectedYear}
        availableYears={stats?.availableYears}
        yearCanChi={stats?.yearCanChi}
        pendingQrRequests={stats?.pendingQrRequests || 0}
        onYearChange={(y) => setSelectedYear(y)}
        onLogout={handleLogout}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={stats}
            loading={statsLoading}
            onNavigate={setActiveTab}
            onFilterBySao={handleFilterBySao}
            onQuickAddHousehold={() => setQuickModal('household')}
            onQuickAddBuddhist={() => setQuickModal('buddhist')}
            onQuickAddCauSieu={() => setQuickModal('cau_sieu')}
          />
        )}

        {activeTab === 'households' && (
          <HouseholdsView
            selectedYear={selectedYear}
            initialDetailId={openHouseholdTarget}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}

        {activeTab === 'buddhists' && (
          <BuddhistsView
            selectedYear={selectedYear}
            initialFilter={buddhistFilter}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}

        {activeTab === 'cau_sieu' && (
          <CauSieuView
            selectedYear={selectedYear}
            yearCanChi={stats?.yearCanChi}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}

        {activeTab === 'donations' && (
          <DonationsView
            selectedYear={selectedYear}
            refreshKey={refreshKey}
            onDataChanged={handleDataChanged}
          />
        )}

        {activeTab === 'tu_vi' && <TuViView selectedYear={selectedYear} />}

        {activeTab === 'lunar' && <LunarCalendarView />}

        {activeTab === 'quy_y' && <QuyYChucThoView selectedYear={selectedYear} />}

        {activeTab === 'sao_han' && (
          <SaoHanView
            selectedYear={selectedYear}
            onYearCreated={(y) => {
              setSelectedYear(y);
              handleDataChanged();
            }}
          />
        )}

        {activeTab === 'import_export' && (
          <ImportExportView selectedYear={selectedYear} onImported={handleDataChanged} />
        )}

        {activeTab === 'system_admin' && (
          <SystemAdminView
            currentUser={user}
            onOpenHousehold={(id) => {
              setOpenHouseholdTarget({ id, ts: Date.now() });
              setActiveTab('households');
            }}
            onDataChanged={handleDataChanged}
          />
        )}

        {activeTab === 'users' && <UsersView currentUser={user} />}
      </Layout>

      {/* Quick-add modals triggered from Dashboard */}
      {quickModal === 'household' && (
        <HouseholdFormModal
          onClose={() => setQuickModal(null)}
          onSelectExisting={(existingId) => {
            setQuickModal(null);
            setOpenHouseholdTarget({ id: existingId, ts: Date.now() });
            setActiveTab('households');
          }}
          onSaved={(saved) => {
            setQuickModal(null);
            handleDataChanged();
            if (saved?.id) setOpenHouseholdTarget({ id: saved.id, ts: Date.now() });
            setActiveTab('households');
          }}
        />
      )}

      {quickModal === 'buddhist' && (
        <BuddhistFormModal
          selectedYear={selectedYear}
          onClose={() => setQuickModal(null)}
          onSaved={() => {
            setQuickModal(null);
            handleDataChanged();
            setActiveTab('buddhists');
          }}
        />
      )}

      {quickModal === 'cau_sieu' && (
        <CauSieuFormModal
          selectedYear={selectedYear}
          onClose={() => setQuickModal(null)}
          onSaved={() => {
            setQuickModal(null);
            handleDataChanged();
            setActiveTab('cau_sieu');
          }}
        />
      )}
    </>
  );
}
