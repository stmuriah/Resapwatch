import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Sparkles,
  MapPin,
  AlertTriangle,
  Wrench,
  Menu,
  X,
  LogOut,
  UserCheck,
  ChevronDown,
  Shield,
  FileText
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES, ROLE_LABELS } from '../data/authDemoData';

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const navigate = useNavigate();
  const { wells, inspections, maintenance, communityReports, patrolTasks } = useApp();
  const { currentUser, logout, getDashboardPathForRole } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const highPriorityCount = wells.filter((w) => w.priorityLevel === 'High').length;
  const blockageCount = wells.filter((w) => w.currentCondition === 'Visible Blockage').length;
  const pendingMaintenanceCount = maintenance.filter((m) => m.status === 'Pending' || m.status === 'In Progress').length;
  const unverifiedReportsCount = communityReports.filter((r) => r.status === 'Unverified').length;
  const pendingApprovalCount = maintenance.filter((m) => m.status === 'Pending Verification').length;
  const assignedPatrolCount = patrolTasks.filter((p) => p.status === 'Assigned').length;

  // Build dynamic navigation tabs based on user role
  const getNavItemsForRole = () => {
    if (!currentUser) {
      return [
        { to: '/login', label: 'Sign In', icon: UserCheck, badge: null }
      ];
    }

    switch (currentUser.role) {
      case USER_ROLES.COMMUNITY:
        return [
          {
            to: '/community',
            label: 'My Reports',
            shortLabel: 'Reports',
            icon: FileText,
            badge: unverifiedReportsCount > 0 ? `${unverifiedReportsCount}` : null
          },
          {
            to: '/map',
            label: 'Jakarta Well Map',
            shortLabel: 'Map',
            icon: MapPin,
            badge: `${wells.length}`
          }
        ];

      case USER_ROLES.INSPECTOR:
        return [
          {
            to: '/inspector',
            label: 'Assigned Patrols',
            shortLabel: 'Patrols',
            icon: ClipboardList,
            badge: assignedPatrolCount > 0 ? `${assignedPatrolCount}` : null,
            alertBadge: assignedPatrolCount > 0
          },
          {
            to: '/inspections',
            label: 'Audit Log',
            shortLabel: 'Audits',
            icon: LayoutDashboard,
            badge: `${inspections.length}`
          },
          {
            to: '/ai-analysis',
            label: 'AI Vision',
            shortLabel: 'AI Vision',
            icon: Sparkles,
            badge: 'v2.4',
            highlight: true
          },
          {
            to: '/priority',
            label: 'Priority Matrix',
            shortLabel: 'Priority',
            icon: AlertTriangle,
            badge: highPriorityCount > 0 ? `${highPriorityCount}` : null
          },
          {
            to: '/map',
            label: 'GIS Field Map',
            shortLabel: 'Map',
            icon: MapPin,
            badge: `${wells.length}`
          }
        ];

      case USER_ROLES.TECHNICIAN:
        return [
          {
            to: '/technician',
            label: 'My Work Orders',
            shortLabel: 'Orders',
            icon: Wrench,
            badge: pendingMaintenanceCount > 0 ? `${pendingMaintenanceCount}` : null,
            alertBadge: pendingMaintenanceCount > 0
          },
          {
            to: '/maintenance',
            label: 'Maintenance Board',
            shortLabel: 'Board',
            icon: LayoutDashboard,
            badge: `${maintenance.length}`
          },
          {
            to: '/map',
            label: 'GIS Map',
            shortLabel: 'Map',
            icon: MapPin,
            badge: `${wells.length}`
          }
        ];

      case USER_ROLES.ADMIN:
      default:
        return [
          {
            to: '/admin',
            label: 'Command Dashboard',
            shortLabel: 'Dashboard',
            icon: Shield,
            badge: unverifiedReportsCount + pendingApprovalCount > 0 ? `${unverifiedReportsCount + pendingApprovalCount}` : null,
            alertBadge: unverifiedReportsCount > 0
          },
          {
            to: '/map',
            label: 'GIS Map',
            shortLabel: 'Map',
            icon: MapPin,
            badge: `${wells.length}`
          },
          {
            to: '/inspections',
            label: 'Inspections',
            shortLabel: 'Inspections',
            icon: ClipboardList,
            badge: `${inspections.length}`
          },
          {
            to: '/ai-analysis',
            label: 'AI Vision',
            shortLabel: 'AI Vision',
            icon: Sparkles,
            badge: 'v2.4',
            highlight: true
          },
          {
            to: '/priority',
            label: 'Priority Matrix',
            shortLabel: 'Priority',
            icon: AlertTriangle,
            badge: highPriorityCount > 0 ? `${highPriorityCount}` : null
          },
          {
            to: '/maintenance',
            label: 'Maintenance',
            shortLabel: 'Maintenance',
            icon: Wrench,
            badge: pendingApprovalCount > 0 ? `${pendingApprovalCount}` : null
          }
        ];
    }
  };

  const navItems = getNavItemsForRole();

  const handleLogout = () => {
    setAccountMenuOpen(false);
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const getRoleBadgeClasses = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return 'bg-purple-400/25 text-purple-200 border-purple-400/40';
      case USER_ROLES.INSPECTOR:
        return 'bg-cyan-400/25 text-cyan-200 border-cyan-400/40';
      case USER_ROLES.TECHNICIAN:
        return 'bg-emerald-400/25 text-emerald-200 border-emerald-400/40';
      case USER_ROLES.COMMUNITY:
        return 'bg-sky-400/25 text-sky-200 border-sky-400/40';
      default:
        return 'bg-slate-400/25 text-slate-200 border-slate-400/40';
    }
  };

  return (
    <div className="min-h-screen flex flex-col antialiased text-slate-800">
      {/* ─── Top Navigation Bar ─── */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#061a30] via-[#0a2748] to-[#061a30] backdrop-blur-2xl border-b border-white/10 shadow-2xl text-white">
        <div className="max-w-[1760px] mx-auto px-3 sm:px-6 min-h-14 py-1 flex items-center gap-2 sm:gap-3">

          {/* Brand Logo & Title */}
          <div
            onClick={() => currentUser ? navigate(getDashboardPathForRole(currentUser.role)) : navigate('/login')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group mr-2"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden bg-white/10 p-0.5 shadow-md border border-white/30">
              <img
                src="/logo.png"
                alt="ResapWatch"
                className="w-full h-full object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm tracking-tight text-white">ResapWatch</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Jakarta
                </span>
              </div>
              <p className="text-[9px] text-white/40 font-medium leading-none mt-0.5">Infiltration Well Telemetry</p>
            </div>
          </div>

          {/* Desktop Nav — center, flex-1 */}
          <nav className="hidden lg:flex flex-1 min-w-0 items-center gap-0.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/' || item.to === '/admin' || item.to === '/inspector' || item.to === '/technician' || item.to === '/community'}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-[11px] xl:text-xs font-medium transition-all select-none whitespace-nowrap ${
                      isActive
                        ? 'bg-cyan-500/25 text-cyan-300 font-semibold border border-cyan-400/40'
                        : 'text-white/60 hover:text-white hover:bg-white/8 border border-transparent'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-mono px-1 py-0.5 rounded-md font-bold leading-none ${
                        item.alertBadge
                          ? 'bg-rose-500 text-white animate-pulse'
                          : item.highlight
                          ? 'bg-purple-500/30 text-purple-200 border border-purple-400/30'
                          : 'bg-white/10 text-white/50'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Section */}
          <div className="flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
            {/* Live Telemetry Pill — wide desktop only */}
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-mono text-emerald-400 font-semibold">LIVE</span>
              <span className="text-white/20 mx-0.5">•</span>
              <span className="text-white/60 font-mono">{wells.length} Wells</span>
              {blockageCount > 0 && (
                <>
                  <span className="text-white/20 mx-0.5">•</span>
                  <span className="text-rose-400 font-semibold">{blockageCount} Alerts</span>
                </>
              )}
            </div>

            {/* User Profile Account Menu */}
            {currentUser ? (
              <div className="relative" ref={accountMenuRef}>
                <button
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  className="flex items-center gap-2 px-2 py-1 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 transition-all text-left"
                  title="Account Menu"
                >
                  <img
                    src={currentUser.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}`}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-lg bg-white/20 border border-white/30 object-cover shrink-0"
                  />
                  <div className="hidden sm:block text-left">
                    <div className="text-[11px] font-semibold text-white/90 truncate max-w-[100px] leading-tight">
                      {currentUser.name}
                    </div>
                    <div className={`text-[9px] font-mono font-bold ${getRoleBadgeClasses(currentUser.role).includes('purple') ? 'text-purple-300' : getRoleBadgeClasses(currentUser.role).includes('cyan') ? 'text-cyan-300' : getRoleBadgeClasses(currentUser.role).includes('emerald') ? 'text-emerald-300' : 'text-sky-300'}`}>
                      {ROLE_LABELS[currentUser.role]?.label || currentUser.role}
                    </div>
                  </div>
                  <ChevronDown className="w-3 h-3 text-white/40 shrink-0" />
                </button>

                {/* Dropdown Menu */}
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 sm:w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#092241] border border-white/20 shadow-2xl p-3 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-3 py-2.5 border-b border-white/10 space-y-0.5">
                      <div className="text-[10px] font-mono text-cyan-300 uppercase tracking-wider font-bold">
                        Signed In As
                      </div>
                      <div className="font-bold text-white text-sm truncate">{currentUser.name}</div>
                      <div className="text-slate-300 text-[11px] truncate">{currentUser.email}</div>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-500/20 transition-all font-semibold"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                to="/login"
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 text-white font-bold text-xs shadow-md shadow-sky-600/30"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </NavLink>
            )}

            {/* Mobile Menu Drawer Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Slide-down Drawer (HP View) */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-4 pb-5 pt-3 border-t border-white/15 bg-[#07203d]/98 space-y-3 animate-in slide-in-from-top duration-200">
            {/* User chip in mobile drawer */}
            {currentUser && (
              <div className="p-3 rounded-2xl bg-white/10 border border-white/15 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={currentUser.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}`}
                    alt={currentUser.name}
                    className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono text-cyan-300 uppercase tracking-wider font-bold">
                      Signed In As
                    </div>
                    <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
                    <div className="text-[11px] text-slate-300 truncate">{currentUser.email}</div>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            {/* Mobile Navigation List */}
            <div className="space-y-1">
              <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase tracking-wider px-1">
                Navigation
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/' || item.to === '/admin' || item.to === '/inspector' || item.to === '/technician' || item.to === '/community'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `
                      flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all
                      ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-white font-bold'
                          : 'text-slate-200 hover:bg-white/10'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/20 text-white font-bold">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* ─── Main Content Viewport (Responsive: Compact on Mobile, Spacious on Laptop) ─── */}
      <main className="flex-1 max-w-[1760px] w-full mx-auto px-2.5 sm:px-5 lg:px-8 pt-2.5 sm:pt-5 lg:pt-8 pb-24 lg:pb-8">
        <div className="content-panel p-3.5 sm:p-6 lg:p-8 shadow-2xl">
          <Outlet />
        </div>
      </main>

      {/* ─── Dedicated Mobile Bottom Navigation Bar (HP View Only: lg:hidden) ─── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#07203d]/95 backdrop-blur-2xl border-t border-white/20 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/' || item.to === '/admin' || item.to === '/inspector' || item.to === '/technician' || item.to === '/community'}
              className={({ isActive }) => `
                flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all relative select-none min-w-[56px]
                ${
                  isActive
                    ? 'text-cyan-300 font-bold'
                    : 'text-slate-300 hover:text-white'
                }
              `}
            >
              <div className="relative">
                <Icon className="w-5 h-5 shrink-0" />
                {item.badge && (
                  <span className="absolute -top-1.5 -right-2 text-[9px] font-mono font-extrabold px-1 py-0.2 rounded-full bg-rose-500 text-white min-w-[14px] text-center shadow-xs">
                    {item.badge.length > 2 ? '•' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 leading-tight tracking-tight">
                {item.shortLabel || item.label}
              </span>
            </NavLink>
          );
        })}

        {/* Mobile Quick Menu / Profile trigger */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-slate-300 hover:text-white select-none min-w-[56px]"
        >
          <Menu className="w-5 h-5 shrink-0 text-cyan-400" />
          <span className="text-[10px] mt-0.5 leading-tight">Menu</span>
        </button>
      </nav>

      {/* Government/Telemetry Footer (Hidden on mobile or compact) */}
      <footer className="text-center py-4 text-xs text-white/85 font-medium select-none hidden lg:flex items-center justify-center gap-2">
        <img src="/logo.png" alt="ResapWatch" className="w-4 h-4 object-contain inline-block drop-shadow-sm" />
        <span>ResapWatch &bull; Sistem Monitoring Drainase &amp; Sumur Resapan DKI Jakarta &bull; Dinas Sumber Daya Air</span>
      </footer>
    </div>
  );
}