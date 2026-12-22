import React, { useEffect, useState } from 'react';
import { AccountsPanel } from '../components/admin/AccountsPanel';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { memberApi } from '../api/memberApi';
import { roleApi } from '../api/roleApi';
import { pointApi } from '../api/pointApi';
import { achievementApi } from '../api/achievementApi';
import { RoleDefinition, PointRule, Member } from '../types';
import { Plus, UserPlus, Award, FileCheck, Eye, Edit } from 'lucide-react';
import { Avatar } from '../components/common/Avatar';
import '../styles/AdminPage.css';

export const AdminPage: React.FC = () => {
  const { isOfficer, hasRole } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [roleDefs, setRoleDefs] = useState<RoleDefinition[]>([]);
  const [pointRules, setPointRules] = useState<PointRule[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberQuery, setMemberQuery] = useState('');

  // Modals
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isPointModalOpen, setIsPointModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  // View & Edit Member State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    displayName: '',
    email: '',
    phoneNumber: '',
    joinDate: '',
    status: 'ACTIVE',
    bio: '',
  });

  const handleOpenViewModal = (member: Member) => {
    setSelectedMember(member);
    setIsViewModalOpen(true);
  };

  const handleOpenEditModal = (member: Member) => {
    setSelectedMember(member);
    setEditForm({
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      displayName: member.displayName || `${member.firstName} ${member.lastName}`,
      email: member.email || '',
      phoneNumber: member.phoneNumber || '',
      joinDate: member.joinDate || getTodayDate(),
      status: member.status || 'ACTIVE',
      bio: member.bio || '',
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    setError(null);
    try {
      await memberApi.updateMember(selectedMember.id, {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        displayName: editForm.displayName,
        email: editForm.email,
        phoneNumber: editForm.phoneNumber || undefined,
        joinDate: editForm.joinDate,
        status: editForm.status,
        bio: editForm.bio || undefined,
      });
      setSuccessMsg('Member profile updated successfully!');
      setIsEditModalOpen(false);
      setSelectedMember(null);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to update member');
    }
  };

  // Forms
  const [newMember, setNewMember] = useState({ firstName: '', lastName: '', email: '', joinDate: getTodayDate() });
  const [newRole, setNewRole] = useState({ name: '', description: '' });
  const [newRule, setNewRule] = useState({ code: '', name: '', points: 10 });
  const [newCert, setNewCert] = useState({ memberId: '', title: '', certificateType: 'ACHIEVEMENT' });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [defsRes, rulesRes, membersRes] = await Promise.all([
        roleApi.getRoleDefinitions().catch(() => []),
        pointApi.getPointRules().catch(() => []),
        memberApi.getMembers().catch(() => []),
      ]);
      setRoleDefs(defsRes);
      setPointRules(rulesRes);
      setMembers(membersRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await memberApi.createMember(newMember);
      setSuccessMsg('Member profile created successfully!');
      setIsMemberModalOpen(false);
      setNewMember({ firstName: '', lastName: '', email: '', joinDate: getTodayDate() });
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to create member');
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await roleApi.createRoleDefinition(newRole);
      setSuccessMsg('Role definition created successfully!');
      setIsRoleModalOpen(false);
      setNewRole({ name: '', description: '' });
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to create role');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await pointApi.createPointRule(newRule);
      setSuccessMsg('Point rule created successfully!');
      setIsPointModalOpen(false);
      setNewRule({ code: '', name: '', points: 10 });
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to create point rule');
    }
  };

  const handleIssueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await achievementApi.issueCertificate({
        memberId: newCert.memberId,
        title: newCert.title,
        certificateType: newCert.certificateType,
        description: newCert.title
      });
      setSuccessMsg('Certificate issued successfully!');
      setIsCertModalOpen(false);
      setNewCert({ memberId: '', title: '', certificateType: 'ACHIEVEMENT' });
    } catch (err: any) {
      setError(err.message || 'Failed to issue certificate');
    }
  };

  const q = memberQuery.trim().toLowerCase();
  const visibleMembers = q
    ? members.filter((m) => `${m.displayName ?? ''} ${m.firstName} ${m.lastName} ${m.email}`.toLowerCase().includes(q))
    : members;

  if (!isOfficer) {
    return (
      <AppLayout title="ExCom Administration">
        <ErrorMessage message="Access Restricted. Only Toastmasters Officers and Admins can access this area." />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Officer Portal">
      {error && <ErrorMessage message={error} />}
      {successMsg && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', color: 'var(--st-ok)', padding: '12px 16px', borderRadius: 8, marginBottom: 20 }}>
          {successMsg}
        </div>
      )}

      <div className="admin-page">
        <header className="admin-head">
          <div>
            <span className="excom-kicker">Officer portal</span>
            <h1>Run the club</h1>
            <p>Add members, set up roles and point rules, and issue certificates.</p>
          </div>
        </header>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            <div className="admin-tiles">
              <div className="admin-tile tone-blue"><span>Members</span><strong>{members.length}</strong></div>
              <div className="admin-tile tone-sky"><span>Active members</span><strong>{members.filter((m) => m.status === 'ACTIVE').length}</strong></div>
              <div className="admin-tile tone-maroon"><span>Meeting roles</span><strong>{roleDefs.filter((r) => r.active).length}</strong></div>
              <div className="admin-tile tone-yellow"><span>Point rules</span><strong>{pointRules.length}</strong></div>
            </div>

            <ul className="admin-actions" aria-label="Quick actions">
              <li>
                <button type="button" className="admin-action" onClick={() => setIsMemberModalOpen(true)}>
                  <span className="admin-action-icon tone-yellow"><UserPlus size={22} /></span>
                  <span><strong>Add a member</strong><small>Create a profile for someone joining</small></span>
                </button>
              </li>
              <li>
                <button type="button" className="admin-action" onClick={() => setIsRoleModalOpen(true)}>
                  <span className="admin-action-icon tone-blue"><Plus size={22} /></span>
                  <span><strong>Create a role</strong><small>A new meeting role members can take</small></span>
                </button>
              </li>
              <li>
                <button type="button" className="admin-action" onClick={() => setIsPointModalOpen(true)}>
                  <span className="admin-action-icon tone-maroon"><Award size={22} /></span>
                  <span><strong>Create a point rule</strong><small>Decide what earns points</small></span>
                </button>
              </li>
              <li>
                <button type="button" className="admin-action" onClick={() => setIsCertModalOpen(true)}>
                  <span className="admin-action-icon tone-sky"><FileCheck size={22} /></span>
                  <span><strong>Issue a certificate</strong><small>Recognise a member</small></span>
                </button>
              </li>
            </ul>

            <section className="admin-card" aria-labelledby="admin-members">
              <div className="admin-card-head">
                <h2 id="admin-members">Members <small>{members.length}</small></h2>
                <label className="admin-search">
                  <span className="sr-only">Search members</span>
                  <input value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} placeholder="Search by name or email" />
                </label>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Member</th>
                      <th scope="col">Joined</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="admin-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMembers.map((m) => {
                      const name = m.displayName || `${m.firstName} ${m.lastName}`;
                      return (
                        <tr key={m.id}>
                          <td>
                            <div className="admin-person">
                              <span className="admin-avatar"><Avatar name={name} url={m.profilePictureUrl} /></span>
                              <span className="admin-person-text">
                                <strong>{name}</strong>
                                <small>{m.email}</small>
                              </span>
                            </div>
                          </td>
                          <td>{m.joinDate ? new Date(m.joinDate + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</td>
                          <td>
                            <Badge variant={m.status === 'ACTIVE' ? 'completed' : m.status === 'INACTIVE' || m.status === 'SUSPENDED' ? 'cancelled' : 'scheduled'}>
                              {m.status}
                            </Badge>
                          </td>
                          <td className="admin-right">
                            <div className="admin-row-actions">
                              <Button variant="secondary" onClick={() => handleOpenViewModal(m)}>
                                <Eye size={15} /> View
                              </Button>
                              <Button variant="primary" onClick={() => handleOpenEditModal(m)}>
                                <Edit size={15} /> Edit
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {visibleMembers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="admin-empty">
                          {members.length === 0 ? 'No members yet. Use "Add a member" above.' : 'No member matches that search.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="admin-two">
              <section className="admin-card" aria-labelledby="admin-roles">
                <div className="admin-card-head"><h2 id="admin-roles">Meeting roles <small>{roleDefs.length}</small></h2></div>
                <ul className="admin-list">
                  {roleDefs.map((rd) => (
                    <li key={rd.id}>
                      <strong>{rd.name}</strong>
                      <Badge variant={rd.active ? 'completed' : 'cancelled'}>{rd.active ? 'ACTIVE' : 'INACTIVE'}</Badge>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="admin-card" aria-labelledby="admin-rules">
                <div className="admin-card-head"><h2 id="admin-rules">Point rules <small>{pointRules.length}</small></h2></div>
                <ul className="admin-list">
                  {pointRules.map((pr) => (
                    <li key={pr.id}>
                      <span className="admin-rule-text">
                        <strong>{pr.name}</strong>
                        <small>{pr.code}</small>
                      </span>
                      <span className="admin-points">{pr.points >= 0 ? '+' : ''}{pr.points} pts</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}
      </div>

      {/* Create Member Modal */}
      <Modal isOpen={isMemberModalOpen} onClose={() => setIsMemberModalOpen(false)} title="Create New Member Profile">
        <form onSubmit={handleCreateMember}>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f1">First Name</label>
            <input id="adminpage-f1"
              type="text"
              required
              className="form-input"
              value={newMember.firstName}
              onChange={(e) => setNewMember({ ...newMember, firstName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f2">Last Name</label>
            <input id="adminpage-f2"
              type="text"
              required
              className="form-input"
              value={newMember.lastName}
              onChange={(e) => setNewMember({ ...newMember, lastName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f3">Email Address</label>
            <input id="adminpage-f3"
              type="email"
              required
              className="form-input"
              value={newMember.email}
              onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f4">Join Date</label>
            <input id="adminpage-f4"
              type="date"
              required
              className="form-input"
              value={newMember.joinDate}
              onChange={(e) => setNewMember({ ...newMember, joinDate: e.target.value })}
            />
          </div>
          <Button type="submit" variant="gold" style={{ width: '100%', marginTop: 10 }}>
            Create Member
          </Button>
        </form>
      </Modal>

      {/* Create Role Modal */}
      <Modal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} title="Create Custom Role Definition">
        <form onSubmit={handleCreateRole}>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f5">Role Name</label>
            <input id="adminpage-f5"
              type="text"
              required
              className="form-input"
              placeholder="e.g. Humorous Speaker"
              value={newRole.name}
              onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f6">Description</label>
            <input id="adminpage-f6"
              type="text"
              className="form-input"
              value={newRole.description}
              onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
            />
          </div>
          <Button type="submit" variant="primary" style={{ width: '100%', marginTop: 10 }}>
            Save Role Definition
          </Button>
        </form>
      </Modal>

      {/* Create Point Rule Modal */}
      <Modal isOpen={isPointModalOpen} onClose={() => setIsPointModalOpen(false)} title="Create Point Rule">
        <form onSubmit={handleCreateRule}>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f7">Rule Code</label>
            <input id="adminpage-f7"
              type="text"
              required
              className="form-input"
              placeholder="e.g. ROLE_TABLE_TOPICS"
              value={newRule.code}
              onChange={(e) => setNewRule({ ...newRule, code: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f8">Rule Name</label>
            <input id="adminpage-f8"
              type="text"
              required
              className="form-input"
              placeholder="e.g. Table Topics Speaker"
              value={newRule.name}
              onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f9">Points Awarded</label>
            <input id="adminpage-f9"
              type="number"
              required
              className="form-input"
              value={newRule.points}
              onChange={(e) => setNewRule({ ...newRule, points: parseInt(e.target.value) })}
            />
          </div>
          <Button type="submit" variant="gold" style={{ width: '100%', marginTop: 10 }}>
            Create Point Rule
          </Button>
        </form>
      </Modal>

      {/* Issue Certificate Modal */}
      <Modal isOpen={isCertModalOpen} onClose={() => setIsCertModalOpen(false)} title="Issue Official Certificate">
        <form onSubmit={handleIssueCert}>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f10">Member UUID</label>
            <input id="adminpage-f10"
              type="text"
              required
              className="form-input"
              placeholder="Member UUID"
              value={newCert.memberId}
              onChange={(e) => setNewCert({ ...newCert, memberId: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f11">Certificate Title</label>
            <input id="adminpage-f11"
              type="text"
              required
              className="form-input"
              placeholder="e.g. Best Speaker Award"
              value={newCert.title}
              onChange={(e) => setNewCert({ ...newCert, title: e.target.value })}
            />
          </div>
          <Button type="submit" variant="gold" style={{ width: '100%', marginTop: 10 }}>
            Issue Certificate
          </Button>
        </form>
      </Modal>

      {/* View Member Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="Member Profile Details">
        {selectedMember && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>First Name</span>
                <strong style={{ fontSize: 'var(--fs-md)' }}>{selectedMember.firstName}</strong>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Last Name</span>
                <strong style={{ fontSize: 'var(--fs-md)' }}>{selectedMember.lastName}</strong>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Display Name</span>
                <strong style={{ fontSize: 'var(--fs-md)', color: 'var(--st-maroon)' }}>{selectedMember.displayName || `${selectedMember.firstName} ${selectedMember.lastName}`}</strong>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Status</span>
                <Badge variant={
                  selectedMember.status === 'ACTIVE' ? 'completed' :
                  selectedMember.status === 'INACTIVE' ? 'cancelled' :
                  selectedMember.status === 'SUSPENDED' ? 'cancelled' : 'scheduled'
                }>
                  {selectedMember.status}
                </Badge>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Email Address</span>
                <span style={{ color: 'var(--st-blue-hi)' }}>{selectedMember.email}</span>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Phone Number</span>
                <span>{selectedMember.phoneNumber || 'Not provided'}</span>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Join Date</span>
                <span>{selectedMember.joinDate}</span>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Account ID</span>
                <span style={{ fontFamily: 'monospace', fontSize: 'var(--fs-sm)' }}>{selectedMember.accountId || 'N/A (No User Account Linked)'}</span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(0, 65, 101, 0.12)', paddingTop: 10 }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Member UUID</span>
              <span style={{ fontFamily: 'monospace', fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)' }}>{selectedMember.id}</span>
            </div>

            {selectedMember.bio && (
              <div>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)', display: 'block' }}>Bio</span>
                <p style={{ fontSize: 'var(--fs-sm)', color: '#D1D5DB', marginTop: 4 }}>{selectedMember.bio}</p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderTop: '1px solid rgba(0, 65, 101, 0.12)', paddingTop: 10 }}>
              <div>
                <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--st-text-3)', display: 'block' }}>Created Date</span>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>{selectedMember.createdAt ? new Date(selectedMember.createdAt).toLocaleString() : 'N/A'}</span>
              </div>
              <div>
                <span style={{ fontSize: 'var(--fs-2xs)', color: 'var(--st-text-3)', display: 'block' }}>Last Updated</span>
                <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>{selectedMember.updatedAt ? new Date(selectedMember.updatedAt).toLocaleString() : 'N/A'}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <Button variant="primary" style={{ flex: 1 }} onClick={() => { setIsViewModalOpen(false); handleOpenEditModal(selectedMember); }}>
                <Edit size={14} /> Edit Member
              </Button>
              <Button variant="secondary" onClick={() => setIsViewModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Member Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Member Profile & Status">
        <form onSubmit={handleUpdateMember}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f12">First Name</label>
              <input id="adminpage-f12"
                type="text"
                required
                className="form-input"
                value={editForm.firstName}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f13">Last Name</label>
              <input id="adminpage-f13"
                type="text"
                required
                className="form-input"
                value={editForm.lastName}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f14">Display Name</label>
            <input id="adminpage-f14"
              type="text"
              className="form-input"
              value={editForm.displayName}
              onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f15">Email Address</label>
              <input id="adminpage-f15"
                type="email"
                required
                className="form-input"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f16">Phone Number</label>
              <input id="adminpage-f16"
                type="text"
                className="form-input"
                placeholder="e.g. +1 555-0192"
                value={editForm.phoneNumber}
                onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f17">Join Date</label>
              <input id="adminpage-f17"
                type="date"
                required
                className="form-input"
                value={editForm.joinDate}
                onChange={(e) => setEditForm({ ...editForm, joinDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="adminpage-f18">Member Status</label>
              <select id="adminpage-f18"
                className="form-input"
                style={{ background: '#ffffff', color: 'var(--st-text)' }}
                value={editForm.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="ALUMNI">ALUMNI</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adminpage-f19">Bio / Profile Description</label>
            <textarea id="adminpage-f19"
              className="form-input"
              rows={3}
              style={{ resize: 'vertical' }}
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <Button type="submit" variant="gold" style={{ flex: 1 }}>
              Save Changes
            </Button>
            <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    {hasRole(['ADMIN']) && <AccountsPanel />}
    </AppLayout>
  );
};
