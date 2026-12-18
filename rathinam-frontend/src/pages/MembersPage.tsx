import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { memberApi } from '../api/memberApi';
import { pathwayApi } from '../api/pathwayApi';
import { useSearchParams } from 'react-router-dom';
import { Member } from '../types';
import { useAuth } from '../context/AuthContext';
import { ExcomHero } from '../components/stage/ExcomHero';
import { 
  Users, 
  GraduationCap, 
  TrendingUp, 
  Trophy, 
  Search, 
  Plus, 
  MoreHorizontal, 
  ChevronLeft, 
  ChevronRight,
  X,
  Sparkles
} from 'lucide-react';
import '../styles/MembersPage.css';

interface DisplayMember {
  id: string;
  name: string;
  role: string;
  speeches: number;
  attendance: string;
  pathway: string;
  status: 'Active' | 'Inactive' | 'Alumni';
  category: 'All Members' | 'Executive Committee' | 'Mentors' | 'Alumni';
  avatarUrl?: string;
}




const PATHWAY_NAMES = ['Dynamic Leadership', 'Effective Coaching', 'Engaging Humor', 'Innovative Planning', 'Leadership Development', 'Motivational Strategies', 'Persuasive Influence', 'Presentation Mastery', 'Strategic Relationships', 'Team Collaboration', 'Visionary Communication'];

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrator',
  PRESIDENT: 'President',
  OFFICER: 'Officer',
  MEMBER: 'Member',
};

/** The committee named on the ExComm poster. */
const EXCOM = [
  { role: 'President', name: 'TM Pravin Lenin Naidu', tone: 'maroon' },
  { role: 'VP Education', name: 'TM Dharsini', tone: 'blue' },
  { role: 'VP Public Relations', name: 'TM Swaathy Sahaana', tone: 'sky' },
  { role: 'VP Membership', name: 'TM Benita Biju', tone: 'maroon' },
  { role: 'Secretary', name: 'TM Ashleenin Shamma', tone: 'blue' },
  { role: 'Treasurer', name: 'TM Boomika', tone: 'yellow' },
  { role: 'Sergeant at Arms', name: 'TM Kalvin Paul', tone: 'sky' },
] as const;

export const MembersPage: React.FC = () => {
  const { isOfficer } = useAuth();

  const [activeTab, setActiveTab] = useState<'All Members' | 'Executive Committee' | 'Mentors' | 'Alumni'>('All Members');
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') ?? '');
  const [pathwayFilter, setPathwayFilter] = useState('All');
  const urlSearch = searchParams.get('search') ?? '';
  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [creating, setCreating] = useState(false);

  // Backend members list
  const [backendMembers, setBackendMembers] = useState<DisplayMember[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLiveMembers = useCallback(async () => {
    setLoading(true);
    try {
      const [res, stats, paths] = await Promise.all([
        memberApi.getMembers(),
        memberApi.getStats().catch(() => []),
        pathwayApi.enrollments().catch(() => []),
      ]);
      const statsById = new Map(stats.map((st) => [st.memberId, st]));
      const pathById = new Map(paths.map((pw) => [pw.memberId, pw]));
      const mapped: DisplayMember[] = (res ?? []).map((m: Member) => {
        const role = ROLE_LABELS[m.accountRole ?? 'MEMBER'] ?? 'Member';
        const isExComm = m.accountRole === 'ADMIN' || m.accountRole === 'PRESIDENT' || m.accountRole === 'OFFICER';
        const statusVal: DisplayMember['status'] = m.status?.toUpperCase() === 'ALUMNI'
          ? 'Alumni'
          : (m.status?.toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active');
        const category: DisplayMember['category'] = statusVal === 'Alumni'
          ? 'Alumni'
          : (isExComm ? 'Executive Committee' : 'All Members');
        const st = statsById.get(m.id);
        return {
          id: m.id,
          name: m.displayName || `${m.firstName || ''} ${m.lastName || ''}`.trim() || 'Member',
          role,
          speeches: st?.speechesGiven ?? 0,
          attendance: st?.attendanceRate != null ? `${Math.round(st.attendanceRate)}%` : '—',
          pathway: pathById.get(m.id) ? `${pathById.get(m.id)!.pathwayName}${pathById.get(m.id)!.completed ? ' (complete)' : ` · Level ${pathById.get(m.id)!.currentLevel}`}` : '—',
          status: statusVal,
          category,
          avatarUrl: m.profilePictureUrl || undefined,
        };
      });
      setBackendMembers(mapped);
    } catch (err) {
      console.error('Failed to fetch members:', err);
      setBackendMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveMembers();
  }, [fetchLiveMembers]);

  // Real backend members list only (dummy data removed)
  const allMembersList = useMemo(() => {
    return backendMembers;
  }, [backendMembers]);

  // Tab Filtering + Search + Dropdown Filters
  const filteredMembers = useMemo(() => {
    return allMembersList.filter((m) => {
      // Tab check
      if (activeTab === 'Executive Committee' && m.category !== 'Executive Committee' && !m.role.includes('VP') && m.role !== 'President' && m.role !== 'Secretary' && m.role !== 'Treasurer' && m.role !== 'Sergeant At Arms') {
        return false;
      }
      if (activeTab === 'Mentors' && m.category !== 'Mentors' && m.role !== 'Mentor') {
        return false;
      }
      if (activeTab === 'Alumni' && m.category !== 'Alumni' && m.status !== 'Alumni') {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match = m.name.toLowerCase().includes(q) || 
                      m.role.toLowerCase().includes(q) ||
                      m.pathway.toLowerCase().includes(q);
        if (!match) return false;
      }

      // Dropdowns
      if (roleFilter !== 'All' && m.role !== roleFilter) return false;
      if (pathwayFilter !== 'All' && (pathwayFilter === 'None' ? m.pathway !== '—' : !m.pathway.startsWith(pathwayFilter))) return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;

      return true;
    });
  }, [allMembersList, activeTab, searchQuery, roleFilter, pathwayFilter, statusFilter]);

  // Pagination calculation
  const totalItems = filteredMembers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const displayedMembers = filteredMembers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await memberApi.createMember({
        firstName: newFirstName,
        lastName: newLastName,
        email: newEmail,
        joinDate: new Date().toISOString()
      });

      await fetchLiveMembers();
      setIsAddModalOpen(false);
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppLayout fluid={true}>
      <div className="members-page-wrapper">
        
        <div className="members-stage-top">
          <ExcomHero
            kicker="Rathinam Toastmasters Club · Club No. 28679922 · District 230"
            title={<>People make<br />great clubs</>}
            subtitle="Meet our members: a community of learners, leaders and changemakers."
            quote="“Better Speakers, A Better World”"
          />

          <section className="members-roster" aria-label="Meet the ExComm, July to December">
            <figure className="members-poster">
              <img src="/assets/excomm-banner.png" alt="Meet the ExComm, July to December: the Rathinam Toastmasters Club executive committee" />
            </figure>
            <div className="members-roster-list">
              <h2>Meet the ExComm</h2>
              <p className="members-roster-term">July to December</p>
              <ul>
                {EXCOM.map((o) => (
                  <li key={o.role}>
                    <span className="members-roster-role" data-tone={o.tone}>{o.role}</span>
                    <span className="members-roster-name">{o.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* ==================================================================
            2. INSPIRATIONAL QUOTE STRIP
            ================================================================== */}
        <div className="members-quote-strip">
          <div className="members-quote-strip-inner">
            <Sparkles size={16} color="var(--st-maroon)" />
            <span>
              “We learn best in moments of enjoyment.” — <strong>Dr. Ralph C. Smedley</strong>, Founder of Toastmasters International
            </span>
          </div>
        </div>

        {/* ==================================================================
            3. CATEGORY SUB-TABS (ALL MEMBERS, EXCOMM, MENTORS, ALUMNI)
            ================================================================== */}
        <div className="members-tabs-bar">
          {(['All Members', 'Executive Committee', 'Mentors', 'Alumni'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`members-tab-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab);
                setCurrentPage(1);
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="members-content-container">

          {/* ================================================================
              4. 4 METRIC KPI STAT CARDS
              ================================================================ */}
          <div className="members-kpi-grid">
            {/* KPI 1 */}
            <div className="members-kpi-card">
              <div className="members-kpi-icon-box" style={{ background: 'var(--st-rose-soft)' }}>
                <Users size={24} color="#BE185D" />
              </div>
              <div className="members-kpi-info">
                <span className="members-kpi-number">{allMembersList.length}</span>
                <span className="members-kpi-label">Total Members</span>
                <span className="members-kpi-trend">Registered members</span>
              </div>
            </div>

            {/* KPI 2 */}
            <div className="members-kpi-card">
              <div className="members-kpi-icon-box" style={{ background: 'var(--st-rose-soft)' }}>
                <GraduationCap size={24} color="#7C3AED" />
              </div>
              <div className="members-kpi-info">
                <span className="members-kpi-number">
                  {allMembersList.filter((m) => m.category === 'Executive Committee' || m.role.includes('VP') || m.role === 'President').length}
                </span>
                <span className="members-kpi-label">Executive Committee</span>
                <span className="members-kpi-trend">Club officers</span>
              </div>
            </div>

            {/* KPI 3 */}
            <div className="members-kpi-card">
              <div className="members-kpi-icon-box" style={{ background: '#dff5ea' }}>
                <TrendingUp size={24} color="#059669" />
              </div>
              <div className="members-kpi-info">
                <span className="members-kpi-number">
                  {allMembersList.filter((m) => m.status === 'Active').length}
                </span>
                <span className="members-kpi-label">Active Members</span>
                <span className="members-kpi-trend">In good standing</span>
              </div>
            </div>

            {/* KPI 4 */}
            <div className="members-kpi-card">
              <div className="members-kpi-icon-box" style={{ background: 'var(--st-yellow-soft)' }}>
                <Trophy size={24} color="#D97706" />
              </div>
              <div className="members-kpi-info">
                <span className="members-kpi-number">
                  {allMembersList.filter((m) => m.status === 'Alumni' || m.category === 'Alumni').length}
                </span>
                <span className="members-kpi-label">Alumni</span>
                <span className="members-kpi-trend">Past members</span>
              </div>
            </div>
          </div>

          {/* ================================================================
              5. SEARCH AND FILTER ACTION BAR
              ================================================================ */}
          <div className="members-filter-bar">
            {/* Search Field */}
            <div className="members-search-box">
              <Search size={18} className="members-search-icon" />
              <input
                type="text"
                placeholder="Search members by name, role or pathway..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="members-search-input"
              />
            </div>

            {/* Filter Dropdowns & Add Button */}
            <div className="members-dropdown-group">
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="members-select"
              >
                <option value="All">All Roles</option>
                <option value="Member">Member</option>
                <option value="Officer">Officer</option>
                <option value="President">President</option>
                <option value="Administrator">Administrator</option>
              </select>

              <select
                value={pathwayFilter}
                onChange={(e) => {
                  setPathwayFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="members-select"
                aria-label="Filter by pathway"
              >
                <option value="All">All Pathways</option>
                <option value="None">No pathway yet</option>
                {PATHWAY_NAMES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="members-select"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Alumni">Alumni</option>
              </select>

              {/* Add Member Button (Toastmasters Maroon) */}
              <button
                type="button"
                className="members-add-btn"
                onClick={() => setIsAddModalOpen(true)}
              >
                <Plus size={18} />
                <span>Add Member</span>
              </button>
            </div>
          </div>

          {/* ================================================================
              6. MEMBERS DATA TABLE
              ================================================================ */}
          <div className="members-table-card">
            <div className="members-table-container">
              <table className="members-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>#</th>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Pathway</th>
                    <th style={{ textAlign: 'center' }}>Speeches</th>
                    <th style={{ textAlign: 'center' }}>Attendance</th>
                    <th>Status</th>
                    <th style={{ width: '50px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--st-text-3)' }}>
                        Loading members...
                      </td>
                    </tr>
                  ) : displayedMembers.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--st-text-3)' }}>
                        No members found matching your search and filter criteria.
                      </td>
                    </tr>
                  ) : (
                    displayedMembers.map((m, index) => {
                      const rowIndex = (currentPage - 1) * pageSize + index + 1;
                      const isOfficerRole = m.role.includes('VP') || m.role === 'President' || m.role === 'Secretary' || m.role === 'Treasurer' || m.role === 'Sergeant At Arms';
                      const roleClass = m.role === 'President' 
                        ? 'members-role-president' 
                        : (isOfficerRole ? 'members-role-officer' : 'members-role-member');

                      return (
                        <tr key={m.id}>
                          {/* Row Index */}
                          <td className="members-col-index">{rowIndex}</td>

                          {/* Member Avatar + Name */}
                          <td>
                            <div className="members-user-cell">
                              {m.avatarUrl ? (
                                <img
                                  src={m.avatarUrl}
                                  alt={m.name}
                                  className="members-table-avatar"
                                  onError={(e) => {
                                    // Fallback to initial
                                    (e.currentTarget as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="members-table-avatar">
                                  {m.name.charAt(0)}
                                </div>
                              )}
                              <span className="members-name-text">{m.name}</span>
                            </div>
                          </td>

                          {/* Role Pill */}
                          <td>
                            <span className={`members-role-pill ${roleClass}`}>
                              {m.role}
                            </span>
                          </td>

                          {/* Pathway */}
                          <td className="members-pathway-text">{m.pathway}</td>

                          {/* Speeches Completed */}
                          <td style={{ textAlign: 'center', fontWeight: 600 }}>{m.speeches}</td>

                          {/* Attendance Rate */}
                          <td style={{ textAlign: 'center', fontWeight: 600 }}>{m.attendance}</td>

                          {/* Status */}
                          <td>
                            <span className="members-status-pill">
                              <span className="members-status-dot" />
                              {m.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="members-action-btn"
                              title="Member Options"
                            >
                              <MoreHorizontal size={18} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="members-pagination-bar">
              <div className="members-pagination-info">
                Showing {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, totalItems)} of {totalItems} members
              </div>

              <div className="members-pagination-nav">
                <button
                  type="button"
                  className="members-page-btn"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  title="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`members-page-btn ${currentPage === pageNum ? 'active' : ''}`}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  className="members-page-btn"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  title="Next Page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* ==================================================================
            7. ADD MEMBER MODAL
            ================================================================== */}
        {isAddModalOpen && (
          <div className="members-modal-backdrop" onClick={() => setIsAddModalOpen(false)}>
            <div className="members-modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="members-modal-header">
                <h3 className="members-modal-title">Register New Club Member</h3>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--st-text-3)', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateMember}>
                <div className="members-modal-body">
                  <div className="members-form-group">
                    <label className="members-form-label">First Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Arjun"
                      value={newFirstName}
                      onChange={(e) => setNewFirstName(e.target.value)}
                      className="members-form-input"
                    />
                  </div>

                  <div className="members-form-group">
                    <label className="members-form-label">Last Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sharma"
                      value={newLastName}
                      onChange={(e) => setNewLastName(e.target.value)}
                      className="members-form-input"
                    />
                  </div>

                  <div className="members-form-group">
                    <label className="members-form-label">Email Address</label>
                    <input
                      type="email"
                      required
                      placeholder="member@rathinam.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="members-form-input"
                    />
                  </div>

                </div>

                <div className="members-modal-footer">
                  <button
                    type="button"
                    className="members-cancel-btn"
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="members-submit-btn"
                  >
                    {creating ? 'Registering...' : 'Add Member'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
};
