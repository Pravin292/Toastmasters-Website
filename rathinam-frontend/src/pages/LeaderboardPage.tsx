import React, { useEffect, useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/common/Badge';
import { PageHeader } from '../components/common/PageHeader';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { rankingApi } from '../api/rankingApi';
import { MonthlyRanking } from '../types';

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

export const LeaderboardPage: React.FC = () => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;

  const YEARS = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [monthlyData, setMonthlyData] = useState<MonthlyRanking | null>(null);

  useEffect(() => {
    const fetchLeaderboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        const isCurrentPeriod = selectedYear === currentYear && selectedMonth === currentMonth;

        const res = isCurrentPeriod
          ? await rankingApi.getCurrentMonthlyChampionship().catch(async () => {
              return await rankingApi.getMonthlyRankings(selectedYear, selectedMonth);
            })
          : await rankingApi.getMonthlyRankings(selectedYear, selectedMonth);

        setMonthlyData(res);
      } catch (err: any) {
        setError(err.message || 'Failed to load leaderboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboardData();
  }, [selectedYear, selectedMonth]);

  const { isOfficer } = useAuth();
  const rankingList = monthlyData?.leaderboard?.content || [];
  const selectedMonthLabel = MONTHS.find((m) => m.value === selectedMonth)?.label || '';

  // Competition ranking: members on equal points share a place, and a shared place is written "T-1".
  const placed = rankingList.map((e) => {
    const place = 1 + rankingList.filter((o) => o.points > e.points).length;
    const tied = rankingList.filter((o) => o.points === e.points).length > 1;
    return { ...e, place, tied };
  });
  const leaders = placed.filter((e) => e.place === 1);
  // The top three entries stand 2nd, 1st, 3rd left to right; a shared place shows as T-n.
  const top = placed.slice(0, 3);
  const podium = [1, 0, 2].filter((i) => top[i]).map((i) => ({ step: i + 1, entry: top[i] }));

  return (
    <AppLayout title="Leaderboard">
      <PageHeader title="Leaderboard" description="Points earned at meetings, month by month. Members on equal points share a place." />
      {error && <ErrorMessage message={error} />}

      <div className="period-bar">
        <label htmlFor="lb-month" className="label">Period</label>
        <select id="lb-month" className="form-select" value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
        <label htmlFor="lb-year" className="sr-only">Year</label>
        <select id="lb-year" className="form-select" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
          {YEARS.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {(selectedYear !== currentYear || selectedMonth !== currentMonth) && (
          <button type="button" className="btn btn-secondary" onClick={() => { setSelectedYear(currentYear); setSelectedMonth(currentMonth); }}>
            This month
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : placed.length === 0 ? (
        <EmptyState title={`No points recorded for ${selectedMonthLabel} ${selectedYear}`}>
          Standings fill in as members attend meetings and take roles.
        </EmptyState>
      ) : (
        <>
          <section className="podium" aria-label={`Top of the table, ${selectedMonthLabel} ${selectedYear}`}>
            <div className="podium-lead">
              <span className="label">{leaders.length > 1 ? 'Tied for first' : 'Leading'} · {selectedMonthLabel} {selectedYear}</span>
              <h2>{leaders.map((l) => l.displayName).join(', ')}</h2>
              <p>{leaders[0].points} points{leaders.length > 1 ? ' each' : ''}.</p>
            </div>
            <ol className="podium-steps">
              {podium.map(({ step, entry }) => (
                <li key={entry.memberId} className={`podium-step place-${step}`}>
                  <span className="podium-place">{entry.tied ? `T-${entry.place}` : entry.place}</span>
                  <span className="podium-name">{entry.displayName}</span>
                  <span className="podium-points">{entry.points} pts</span>
                </li>
              ))}
            </ol>
          </section>

          <div className="table-container">
            <table>
              <caption className="sr-only">Points for {selectedMonthLabel} {selectedYear}</caption>
              <thead>
                <tr>
                  <th scope="col">Place</th>
                  <th scope="col">Member</th>
                  {isOfficer && <th scope="col">Email</th>}
                  <th scope="col">Points</th>
                  <th scope="col"><span className="sr-only">Status</span></th>
                </tr>
              </thead>
              <tbody>
                {placed.map((r) => (
                  <tr key={r.memberId}>
                    <td className="st-num">{r.tied ? `T-${r.place}` : r.place}</td>
                    <td>{r.displayName}</td>
                    {isOfficer && <td>{r.email || '—'}</td>}
                    <td className="st-num">{r.points}</td>
                    <td>
                      {r.place === 1 && <Badge variant="in_progress">{r.tied ? 'Tied for first' : 'Leading'}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {monthlyData?.totalMembers !== undefined && <p className="table-note">{monthlyData.totalMembers} members scored this month.</p>}
        </>
      )}
    </AppLayout>
  );
};
