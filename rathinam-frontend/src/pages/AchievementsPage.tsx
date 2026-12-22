import React, { useEffect, useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Badge as UIBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { achievementApi } from '../api/achievementApi';
import { memberApi } from '../api/memberApi';
import { Achievement, Badge as BadgeType, Certificate, Member, IssueCertificateRequest } from '../types';
import { Award, FileCheck, RefreshCw, Plus, Eye, CheckCircle, ShieldCheck, X } from 'lucide-react';
import { AchievementIcon } from '../components/common/AchievementIcon';
import '../styles/AchievementsPage.css';

export const AchievementsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [badges, setBadges] = useState<BadgeType[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);

  // Certificate Viewer Modal State
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);

  // Officer Issue Certificate Modal State
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [issuing, setIssuing] = useState(false);

  const [issueForm, setIssueForm] = useState<IssueCertificateRequest>({
    memberId: '',
    certificateType: 'SPECIAL_RECOGNITION',
    title: '',
    description: '',
  });

  const isOfficer = ['ADMIN', 'PRESIDENT', 'OFFICER'].includes(user?.role || '');

  const loadData = async () => {
    if (!user?.memberId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [achRes, badgeRes, certRes] = await Promise.all([
        achievementApi.getMemberAchievements(user.memberId).catch(() => []),
        achievementApi.getMemberBadges(user.memberId).catch(() => []),
        achievementApi.getMemberCertificates(user.memberId).catch(() => []),
      ]);
      setAchievements(achRes);
      setBadges(badgeRes);
      setCertificates(certRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load achievements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleEvaluate = async () => {
    if (!user?.memberId) return;
    setEvaluating(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await achievementApi.evaluateMemberAchievements(user.memberId);
      setSuccessMessage('Achievement evaluation completed! Any newly unlocked recognitions have been awarded.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to evaluate achievements');
    } finally {
      setEvaluating(false);
    }
  };

  const handleOpenIssueModal = async () => {
    setShowIssueModal(true);
    if (members.length === 0) {
      try {
        const memberList = await memberApi.getMembers();
        setMembers(memberList.filter((m) => m.status === 'ACTIVE' || !m.status));
        if (memberList.length > 0) {
          setIssueForm((prev) => ({ ...prev, memberId: memberList[0].id }));
        }
      } catch (err: any) {
        setError('Failed to fetch members for certificate issuance');
      }
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.memberId || !issueForm.title || !issueForm.description) {
      setError('Please fill in all required certificate fields');
      return;
    }
    setIssuing(true);
    setError(null);
    try {
      await achievementApi.issueCertificate(issueForm);
      setSuccessMessage(`Certificate "${issueForm.title}" issued successfully!`);
      setShowIssueModal(false);
      setIssueForm({
        memberId: members[0]?.id || '',
        certificateType: 'SPECIAL_RECOGNITION',
        title: '',
        description: '',
      });
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to issue certificate');
    } finally {
      setIssuing(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Achievements, Badges & Certificates">
        <LoadingSpinner />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Achievements">
      {error && <ErrorMessage message={error} />}

      {successMessage && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          color: 'var(--st-ok)',
          padding: '12px 18px',
          borderRadius: 12,
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 'var(--fs-sm)'
        }}>
          <CheckCircle size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="ach-page">
      <header className="ach-head">
        <div>
          <span className="excom-kicker">Recognition</span>
          <h1>Achievements & Badges</h1>
          <p>Badges and certificates you earn through meeting attendance, the roles you take, and your points.</p>
        </div>
        <div className="ach-actions">
          <button type="button" className="btn btn-secondary" onClick={handleEvaluate} disabled={evaluating}>
            <RefreshCw size={16} className={evaluating ? 'spin' : ''} />
            <span>{evaluating ? 'Checking…' : 'Check for new badges'}</span>
          </button>
          {isOfficer && (
            <button type="button" className="btn btn-primary" onClick={handleOpenIssueModal}>
              <Plus size={16} />
              <span>Issue certificate</span>
            </button>
          )}
        </div>
      </header>

      <section aria-labelledby="ach-badges">
        <h2 id="ach-badges" className="ach-section-title">
          <ShieldCheck size={22} color="var(--st-maroon)" aria-hidden="true" />
          <span>Badges</span>
          <small>{badges.length}</small>
        </h2>
        <div className="badge-grid">
          {badges.map((b, idx) => (
            <Card key={b.achievementId || idx} className="badge-card">
              <AchievementIcon name={b.icon} category={b.category} size="lg" />
              <h3>{b.badgeName}</h3>
              <p>{b.description}</p>
              <div className="badge-card-foot">
                <UIBadge variant="completed">{(b.category || 'CLUB PERFORMANCE').replace(/_/g, ' ')}</UIBadge>
                {b.earnedAt && <small>Unlocked {new Date(b.earnedAt).toLocaleDateString()}</small>}
              </div>
            </Card>
          ))}
          {badges.length === 0 && (
            <Card flat className="badge-empty">
              <p>No badges unlocked yet. Attend meetings and take roles to earn them.</p>
            </Card>
          )}
        </div>
      </section>

      <section aria-labelledby="ach-list">
        <h2 id="ach-list" className="ach-section-title">
          <Award size={22} color="var(--st-ok)" aria-hidden="true" />
          <span>Unlocked achievements</span>
          <small>{achievements.length}</small>
        </h2>
        <div className="ach-table-wrap">
          <table className="ach-table">
            <thead>
              <tr>
                <th scope="col" />
                <th scope="col">Achievement</th>
                <th scope="col">Category</th>
                <th scope="col">Why you earned it</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {achievements.map((ach) => (
                <tr key={ach.id}>
                  <td className="ach-cell-icon"><AchievementIcon name={ach.icon} category={ach.category} size="sm" /></td>
                  <td className="ach-name">{ach.achievementName || ach.name || 'Club achievement'}</td>
                  <td><UIBadge variant="in_progress">{(ach.category || 'CLUB').replace(/_/g, ' ')}</UIBadge></td>
                  <td className="ach-muted">{ach.reason || ach.description || 'Recognised for active participation'}</td>
                  <td className="ach-muted">{ach.earnedAt ? new Date(ach.earnedAt).toLocaleDateString() : '-'}</td>
                </tr>
              ))}
              {achievements.length === 0 && (
                <tr>
                  <td colSpan={5} className="ach-table-empty">Nothing unlocked yet. Use "Check for new badges" to scan for milestones you have already reached.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="ach-certs">
        <h2 id="ach-certs" className="ach-section-title">
          <FileCheck size={22} color="var(--st-blue-hi)" aria-hidden="true" />
          <span>Certificates</span>
          <small>{certificates.length}</small>
        </h2>
        <div className="ach-table-wrap">
          <table className="ach-table">
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Issued</th>
                <th scope="col" className="ach-action"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {certificates.map((cert) => (
                <tr key={cert.id}>
                  <td className="ach-num">{cert.certificateNumber}</td>
                  <td><strong>{cert.title}</strong><div className="ach-muted">{cert.description || 'Awarded for club milestone performance'}</div></td>
                  <td><UIBadge variant="scheduled">{cert.certificateType.replace(/_/g, ' ')}</UIBadge></td>
                  <td className="ach-muted">{cert.issuedDate ? new Date(cert.issuedDate).toLocaleDateString() : '-'}</td>
                  <td className="ach-action">
                    <button className="btn btn-secondary" onClick={() => setSelectedCertificate(cert)}>
                      <Eye size={15} aria-hidden="true" /> View
                    </button>
                  </td>
                </tr>
              ))}
              {certificates.length === 0 && (
                <tr>
                  <td colSpan={5} className="ach-table-empty">No certificates have been issued to you yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      </div>

      {/* CERTIFICATE VIEWER MODAL */}
      {selectedCertificate && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div style={{
            background: '#ffffff',
            border: '2px solid var(--st-maroon)',
            borderRadius: 16,
            maxWidth: 650,
            width: '100%',
            padding: 32,
            position: 'relative',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)'
          }}>
            <button
              onClick={() => setSelectedCertificate(null)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'var(--st-text-3)', cursor: 'pointer' }}
            >
              <X size={24} />
            </button>

            {/* Certificate Presentation Document */}
            <div style={{
              border: '2px dashed rgba(242, 223, 116, 0.5)',
              padding: 28,
              borderRadius: 12,
              textAlign: 'center',
              background: 'linear-gradient(135deg, rgba(242, 223, 116, 0.05) 0%, rgba(119, 33, 111, 0.1) 100%)'
            }}>
              <div style={{ fontSize: 'var(--fs-xs)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--st-maroon)', fontWeight: 700, marginBottom: 8 }}>
                Rathinam Toastmasters Club Recognition
              </div>
              <h2 style={{ fontSize: 'var(--fs-2xl)', color: 'var(--st-blue)', fontFamily: 'serif', marginBottom: 12 }}>
                {selectedCertificate.title}
              </h2>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)', marginBottom: 16 }}>
                This Club Performance Certificate is proudly presented to
              </div>
              <h3 style={{ fontSize: 'var(--fs-xl)', color: 'var(--st-maroon)', marginBottom: 16 }}>
                {selectedCertificate.memberDisplayName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Club Member')}
              </h3>
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-line-2)', lineHeight: 1.5, marginBottom: 24 }}>
                {selectedCertificate.description || 'In recognition of outstanding performance, participation, and contribution to Rathinam Toastmasters.'}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 24, paddingTop: 16, borderTop: '1px solid rgba(0, 65, 101, 0.12)', fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
                <div>
                  <div>Certificate #: <strong style={{ color: 'var(--st-blue-hi)', fontFamily: 'monospace' }}>{selectedCertificate.certificateNumber}</strong></div>
                  <div>Issued Date: {new Date(selectedCertificate.issuedDate).toLocaleDateString()}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ borderBottom: '1px solid var(--st-text-3)', paddingBottom: 4, marginBottom: 4, fontWeight: 700, color: 'var(--st-text)' }}>
                    Rathinam Toastmasters Executive
                  </div>
                  <div>Club Performance Award</div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 20, textAlign: 'right' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedCertificate(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFICER ISSUE CERTIFICATE MODAL */}
      {showIssueModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid var(--bg-card-border)',
            borderRadius: 16,
            maxWidth: 500,
            width: '100%',
            padding: 24,
            position: 'relative'
          }}>
            <button
              onClick={() => setShowIssueModal(false)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'var(--st-text-3)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: 'var(--fs-lg)', color: 'var(--st-blue)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileCheck size={20} color="var(--st-maroon)" />
              <span>Issue Club Performance Certificate</span>
            </h3>

            <form onSubmit={handleIssueCertificate}>
              <div className="form-group">
                <label className="form-label" htmlFor="achievementspage-f1">Recipient Member</label>
                <select id="achievementspage-f1"
                  className="form-select"
                  value={issueForm.memberId}
                  onChange={(e) => setIssueForm({ ...issueForm, memberId: e.target.value })}
                  required
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName || `${m.firstName} ${m.lastName}`} ({m.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="achievementspage-f2">Certificate Type</label>
                <select id="achievementspage-f2"
                  className="form-select"
                  value={issueForm.certificateType}
                  onChange={(e) => setIssueForm({ ...issueForm, certificateType: e.target.value })}
                  required
                >
                  <option value="MONTHLY_CHAMPION">Monthly Champion</option>
                  <option value="MILESTONE_ATTENDANCE">Milestone Attendance</option>
                  <option value="MILESTONE_ROLE">Milestone Role Participation</option>
                  <option value="MILESTONE_POINTS">Milestone Total Points</option>
                  <option value="SPECIAL_RECOGNITION">Special Recognition</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="achievementspage-f3">Certificate Title</label>
                <input id="achievementspage-f3"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Certificate of Outstanding Participation"
                  value={issueForm.title}
                  onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="achievementspage-f4">Description / Citation</label>
                <textarea id="achievementspage-f4"
                  className="form-control"
                  rows={3}
                  placeholder="e.g. Awarded for completing 10 meeting roles with exemplary dedication."
                  value={issueForm.description}
                  onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowIssueModal(false)}
                  disabled={issuing}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={issuing}
                >
                  {issuing ? 'Issuing...' : 'Issue Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
