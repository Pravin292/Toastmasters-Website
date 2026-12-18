import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, MapPin, UserCheck } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { meetingApi } from '../api/meetingApi';
import { roleApi } from '../api/roleApi';
import { Meeting, RoleAssignment, RoleDefinition } from '../types';
import '../styles/RolesSignupsPage.css';

interface Upcoming {
  meeting: Meeting;
  assignments: RoleAssignment[];
}

/** Every upcoming meeting and its roles: take an open one, or give yours back. */
export const RolesSignupsPage: React.FC = () => {
  const { user, isOfficer } = useAuth();
  const navigate = useNavigate();
  const memberId = user?.memberId;

  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [defs, page] = await Promise.all([roleApi.getRoleDefinitions(), meetingApi.getMeetings(0, 50)]);
      const open = (page.content ?? [])
        .filter((m) => m.status === 'SCHEDULED')
        .sort((a, b) => new Date(a.meetingStart).getTime() - new Date(b.meetingStart).getTime());
      const withRoles = await Promise.all(
        open.map(async (meeting) => ({ meeting, assignments: await roleApi.getMeetingRoleAssignments(meeting.id).catch(() => []) })),
      );
      setRoles(defs.filter((d) => d.active));
      setUpcoming(withRoles);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the meetings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That could not be saved.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <AppLayout title="Roles & Signups">
      <div className="signups-page">
        <header className="signups-head">
          <span className="excom-kicker">Roles & Signups</span>
          <h1>Take a role</h1>
          <p>Pick an open role for an upcoming meeting. You can hold one role per meeting, and you can give it back until the meeting starts.</p>
        </header>

        {error && <ErrorMessage message={error} />}
        {notice && (
          <div role="status" className="signups-notice">
            {notice}
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : upcoming.length === 0 ? (
          <Card>
            <p>There are no upcoming meetings yet. When an officer schedules one, its roles will appear here.</p>
          </Card>
        ) : (
          upcoming.map(({ meeting, assignments }) => {
            const myRole = assignments.find((a) => a.memberId === memberId);
            return (
              <Card key={meeting.id} className="signup-meeting">
                <div className="signup-meeting-head">
                  <div>
                    <h2>
                      Meeting #{meeting.meetingNumber}
                      {meeting.theme ? `: ${meeting.theme}` : ''}
                    </h2>
                    <p className="signup-meeting-meta">
                      <span>
                        <CalendarDays size={15} aria-hidden="true" /> {new Date(meeting.meetingStart).toLocaleString()}
                      </span>
                      {meeting.location && (
                        <span>
                          <MapPin size={15} aria-hidden="true" /> {meeting.location}
                        </span>
                      )}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => navigate(`/meetings/${meeting.id}`)}>
                    Open meeting
                  </Button>
                </div>

                <ul className="signup-slots">
                  {roles.map((role) => {
                    const holder = assignments.find((a) => a.roleDefinitionId === role.id);
                    const mine = !!holder && holder.memberId === memberId;
                    const key = `${meeting.id}:${role.id}`;
                    return (
                      <li key={role.id} className={`signup-slot ${holder ? 'is-taken' : 'is-open'} ${mine ? 'is-mine' : ''}`}>
                        <span className="signup-slot-role">{role.name}</span>
                        {holder ? (
                          <span className="signup-slot-who">
                            <UserCheck size={15} aria-hidden="true" /> {mine ? 'You' : holder.memberDisplayName}
                          </span>
                        ) : (
                          <span className="signup-slot-who signup-slot-open">Open</span>
                        )}
                        {!holder && memberId && (
                          <Button
                            variant="gold"
                            disabled={!!myRole || busyKey === key}
                            title={myRole ? 'You already have a role in this meeting' : undefined}
                            aria-label={`Sign up as ${role.name} for meeting ${meeting.meetingNumber}`}
                            onClick={() => act(key, () => roleApi.signUp(meeting.id, role.id), `You are the ${role.name} for Meeting #${meeting.meetingNumber}.`)}
                          >
                            Sign up
                          </Button>
                        )}
                        {holder && (mine || isOfficer) && (
                          <Button
                            variant="secondary"
                            disabled={busyKey === key}
                            aria-label={`${mine ? 'Give up' : 'Release'} the ${role.name} role for meeting ${meeting.meetingNumber}`}
                            onClick={() => act(key, () => roleApi.withdraw(holder.id), `${role.name} is open again.`)}
                          >
                            {mine ? 'Give up' : 'Release'}
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })
        )}
      </div>
    </AppLayout>
  );
};
