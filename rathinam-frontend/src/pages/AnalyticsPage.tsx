import React, { useEffect, useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { analyticsApi } from '../api/analyticsApi';
import {
  MemberAnalytics,
  MemberMonthlyPerformance,
  ClubOverviewAnalytics,
  MonthlyAnalytics,
} from '../types';
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  Award,
  Trophy,
  UserCheck,
  Crown,
  Medal,
  Activity,
} from 'lucide-react';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  const YEARS = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);

  const [loading, setLoading] = useState(true);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 1 State
  const [memberAnalytics, setMemberAnalytics] = useState<MemberAnalytics | null>(null);
  const [performanceTrend, setPerformanceTrend] = useState<MemberMonthlyPerformance[]>([]);

  // Phase 2 State
  const [clubOverview, setClubOverview] = useState<ClubOverviewAnalytics | null>(null);

  // Phase 3 State
  const [monthlyAnalytics, setMonthlyAnalytics] = useState<MonthlyAnalytics | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const promises: Promise<any>[] = [
          analyticsApi.getClubOverview().catch(() => null),
          analyticsApi.getMonthlyAnalytics(selectedYear, selectedMonth).catch(() => null),
        ];

        if (user?.memberId) {
          promises.push(analyticsApi.getMemberAnalytics(user.memberId).catch(() => null));
          promises.push(analyticsApi.getMemberPerformanceTrend(user.memberId, 6).catch(() => []));
        }

        const [overviewRes, monthlyRes, memberRes, trendRes] = await Promise.all(promises);

        setClubOverview(overviewRes);
        setMonthlyAnalytics(monthlyRes);
        if (memberRes) setMemberAnalytics(memberRes);
        if (trendRes) setPerformanceTrend(trendRes);
      } catch (err: any) {
        setError(err.message || 'Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [user]);

  // Phase 3 Month/Year Selector Change
  useEffect(() => {
    const fetchMonthlyData = async () => {
      setMonthlyLoading(true);
      try {
        const res = await analyticsApi.getMonthlyAnalytics(selectedYear, selectedMonth);
        setMonthlyAnalytics(res);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch monthly analytics');
      } finally {
        setMonthlyLoading(false);
      }
    };

    if (!loading) {
      fetchMonthlyData();
    }
  }, [selectedYear, selectedMonth]);

  if (loading) {
    return (
      <AppLayout title="Club Performance Analytics & Executive Reporting">
        <LoadingSpinner />
      </AppLayout>
    );
  }

  const selectedMonthLabel = MONTHS.find((m) => m.value === selectedMonth)?.label || '';

  return (
    <AppLayout title="Club Performance Analytics & Executive Reporting">
      {error && <ErrorMessage message={error} />}

      {/* PHASE 1: Personal Performance Analytics (For Logged-In Member) */}
      {memberAnalytics && (
        <div style={{ marginBottom: 36 }}>
          <h3 style={{ fontSize: 'var(--fs-lg)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={20} color="var(--st-ok)" />
            <span>My Performance Analytics ({memberAnalytics.displayName})</span>
          </h3>

          <div className="card-grid" style={{ marginBottom: 20 }}>
            <Card>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trophy size={18} color="var(--st-maroon)" />
                <span>Total Club Points</span>
              </div>
              <div className="card-value" style={{ color: 'var(--st-maroon)' }}>
                {memberAnalytics.totalPoints} pts
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
                Rank #{memberAnalytics.currentRank || 'N/A'}
              </div>
            </Card>

            <Card>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="var(--st-blue-hi)" />
                <span>Meetings Attended</span>
              </div>
              <div className="card-value" style={{ color: 'var(--st-blue-hi)' }}>
                {memberAnalytics.totalMeetingsAttended}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
                {Math.round(memberAnalytics.attendancePercentage || 0)}% Attendance Rate
              </div>
            </Card>

            <Card>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={18} color="var(--st-ok)" />
                <span>Meeting Roles Taken</span>
              </div>
              <div className="card-value" style={{ color: 'var(--st-ok)' }}>
                {memberAnalytics.totalRolesPerformed}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Role Assignments</div>
            </Card>

            <Card>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={18} color="var(--st-maroon-hi)" />
                <span>Achievements Unlocked</span>
              </div>
              <div className="card-value" style={{ color: 'var(--st-maroon-hi)' }}>
                {memberAnalytics.achievementsEarned}
              </div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Club Performance Milestones</div>
            </Card>
          </div>

          {/* Member 6-Month Performance Trend Table */}
          {performanceTrend.length > 0 && (
            <Card style={{ padding: 20 }}>
              <h4 style={{ fontSize: 'var(--fs-md)', color: 'var(--st-blue)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="var(--st-blue-hi)" />
                <span>Historical Monthly Performance Trend (Last 6 Months)</span>
              </h4>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Points Earned</th>
                      <th>Meetings Attended</th>
                      <th>Roles Performed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performanceTrend.map((pt, idx) => (
                      <tr key={`${pt.year}-${pt.month}-${idx}`}>
                        <td style={{ fontWeight: 700, color: 'var(--st-text)' }}>
                          {MONTHS.find((m) => m.value === pt.month)?.label} {pt.year}
                        </td>
                        <td style={{ fontWeight: 800, color: 'var(--st-ok)' }}>+{pt.points} pts</td>
                        <td>{pt.attendanceCount} meetings</td>
                        <td>{pt.rolesCount} roles</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* PHASE 2: Club Overview Analytics */}
      <div style={{ marginBottom: 36 }}>
        <h3 style={{ fontSize: 'var(--fs-lg)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={20} color="var(--st-blue-hi)" />
          <span>Club Performance Overview (Rathinam Toastmasters)</span>
        </h3>

        <div className="card-grid">
          <Card>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="var(--st-blue-hi)" />
              <span>Active Club Members</span>
            </div>
            <div className="card-value" style={{ color: 'var(--st-blue-hi)' }}>
              {clubOverview?.activeMembers || 0}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
              Total Registered: {clubOverview?.totalMembers || 0}
            </div>
          </Card>

          <Card>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={18} color="var(--st-maroon)" />
              <span>Total Meetings Hosted</span>
            </div>
            <div className="card-value" style={{ color: 'var(--st-maroon)' }}>
              {clubOverview?.totalMeetings || 0}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
              {clubOverview?.totalAttendanceRecords || 0} Total Attendance Records
            </div>
          </Card>

          <Card>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={18} color="var(--st-ok)" />
              <span>Avg Attendance / Meeting</span>
            </div>
            <div className="card-value" style={{ color: 'var(--st-ok)' }}>
              {clubOverview ? Math.round(clubOverview.averageAttendancePerMeeting * 10) / 10 : 0}
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Members Per Meeting</div>
          </Card>

          <Card>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={18} color="var(--st-maroon-hi)" />
              <span>Total Club Points Awarded</span>
            </div>
            <div className="card-value" style={{ color: 'var(--st-maroon-hi)' }}>
              {clubOverview?.totalPointsAwarded || 0} pts
            </div>
            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>
              {clubOverview?.totalAchievementsEarned || 0} Achievements Awarded
            </div>
          </Card>
        </div>

        {/* Current Monthly Champion Card */}
        {clubOverview?.currentMonthlyChampion && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(242, 223, 116, 0.15) 0%, rgba(119, 33, 111, 0.25) 100%)',
            border: '1px solid rgba(242, 223, 116, 0.4)',
            borderRadius: 16,
            padding: 20,
            marginTop: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 16
          }}>
            <Crown size={32} color="var(--st-maroon)" />
            <div>
              <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-maroon)', fontWeight: 700, textTransform: 'uppercase' }}>
                Active Monthly Champion ({clubOverview.currentMonthlyChampion.year}-{String(clubOverview.currentMonthlyChampion.month).padStart(2, '0')})
              </div>
              <div style={{ fontSize: 'var(--fs-xl)', color: 'var(--st-text)', fontWeight: 700 }}>
                {clubOverview.currentMonthlyChampion.displayName}
              </div>
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)' }}>
                Leading with <strong style={{ color: 'var(--st-ok)' }}>{clubOverview.currentMonthlyChampion.points} pts</strong> ({clubOverview.currentMonthlyChampion.email})
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PHASE 3: Monthly Executive Reporting */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 12
        }}>
          <h3 style={{ fontSize: 'var(--fs-lg)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={20} color="var(--st-maroon)" />
            <span>Monthly Executive Report</span>
          </h3>

          {/* Month / Year Selector Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)', fontWeight: 600 }}>Report Period:</label>
            <select
              className="form-select"
              style={{ width: 140, padding: '6px 12px', fontSize: 'var(--fs-sm)' }}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 100, padding: '6px 12px', fontSize: 'var(--fs-sm)' }}
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {monthlyLoading ? (
          <LoadingSpinner />
        ) : (
          <Card style={{ padding: 24 }}>
            <h4 style={{ fontSize: 'var(--fs-lg)', color: 'var(--st-maroon)', marginBottom: 18 }}>
              Executive Report Summary — {selectedMonthLabel} {selectedYear}
            </h4>

            {monthlyAnalytics ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                  <div style={{ background: 'rgba(0, 65, 101, 0.04)', padding: 16, borderRadius: 12, border: '1px solid rgba(0, 65, 101, 0.07)' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Meetings Held</div>
                    <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, color: 'var(--st-blue-hi)' }}>
                      {monthlyAnalytics.totalMeetings}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0, 65, 101, 0.04)', padding: 16, borderRadius: 12, border: '1px solid rgba(0, 65, 101, 0.07)' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Total Attendance</div>
                    <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, color: 'var(--st-ok)' }}>
                      {monthlyAnalytics.totalAttendance}
                    </div>
                    <div style={{ fontSize: 'var(--fs-2xs)', color: 'var(--st-text-3)' }}>
                      Avg {Math.round(monthlyAnalytics.averageAttendance * 10) / 10} / meeting
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0, 65, 101, 0.04)', padding: 16, borderRadius: 12, border: '1px solid rgba(0, 65, 101, 0.07)' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Points Awarded</div>
                    <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, color: 'var(--st-maroon)' }}>
                      {monthlyAnalytics.totalPointsAwarded} pts
                    </div>
                  </div>

                  <div style={{ background: 'rgba(0, 65, 101, 0.04)', padding: 16, borderRadius: 12, border: '1px solid rgba(0, 65, 101, 0.07)' }}>
                    <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-text-3)' }}>Active Participants</div>
                    <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, color: 'var(--st-maroon-hi)' }}>
                      {monthlyAnalytics.activeMembersCount}
                    </div>
                  </div>
                </div>

                {/* Monthly Champion for Selected Period */}
                {monthlyAnalytics.monthlyChampion ? (
                  <div style={{
                    background: 'rgba(242, 223, 116, 0.08)',
                    border: '1px solid rgba(242, 223, 116, 0.3)',
                    padding: 18,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14
                  }}>
                    <Crown size={28} color="var(--st-maroon)" />
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--st-maroon)', fontWeight: 700 }}>
                        Monthly Champion ({selectedMonthLabel} {selectedYear})
                      </div>
                      <div style={{ fontSize: 'var(--fs-lg)', color: 'var(--st-text)', fontWeight: 700 }}>
                        {monthlyAnalytics.monthlyChampion.displayName}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--st-text-3)' }}>
                        Points: <strong style={{ color: 'var(--st-ok)' }}>{monthlyAnalytics.monthlyChampion.points} pts</strong> ({monthlyAnalytics.monthlyChampion.email})
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--st-text-3)', fontSize: 'var(--fs-sm)', fontStyle: 'italic' }}>
                    No Monthly Champion declared for {selectedMonthLabel} {selectedYear}.
                  </div>
                )}

                {/* Top Performers Table */}
                {(monthlyAnalytics.topPerformers || []).length > 0 && (
                  <div>
                    <h5 style={{ fontSize: 'var(--fs-md)', color: 'var(--st-blue)', marginBottom: 12 }}>
                      Top Performers Leaderboard — {selectedMonthLabel} {selectedYear}
                    </h5>
                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Rank</th>
                            <th>Member Name</th>
                            <th>Email</th>
                            <th>Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          {monthlyAnalytics.topPerformers?.map((tp, idx) => (
                            <tr key={tp.memberId}>
                              <td style={{ fontWeight: 800 }}>
                                {idx === 0 && <Crown size={16} color="var(--st-maroon)" style={{ marginRight: 4 }} />}
                                {idx === 1 && <Medal size={16} color="var(--st-gray)" style={{ marginRight: 4 }} />}
                                #{tp.rank || idx + 1}
                              </td>
                              <td style={{ fontWeight: 600, color: 'var(--st-maroon)' }}>{tp.displayName}</td>
                              <td style={{ color: 'var(--st-blue-hi)', fontSize: 'var(--fs-sm)' }}>{tp.email || '-'}</td>
                              <td style={{ fontWeight: 800, color: 'var(--st-ok)' }}>{tp.points} pts</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: 'var(--st-text-3)', textAlign: 'center', padding: 28 }}>
                No analytics recorded for {selectedMonthLabel} {selectedYear} yet.
              </div>
            )}
          </Card>
        )}
      </div>
    </AppLayout>
  );
};
