import React, { useEffect, useState } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { PageHeader } from '../components/common/PageHeader';
import { SegmentedControl } from '../components/common/SegmentedControl';
import { EmptyState } from '../components/common/EmptyState';
import { humanize, formatDateTime } from '../utils/format';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { meetingApi } from '../api/meetingApi';
import { Meeting, MeetingStatus, MeetingType } from '../types';
import { Calendar, Plus, MapPin, Link as LinkIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const MeetingsPage: React.FC = () => {
  const { isOfficer } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [meetingNumber, setMeetingNumber] = useState<number>(101);
  const [meetingStart, setMeetingStart] = useState<string>('');
  const [theme, setTheme] = useState<string>('');
  const [meetingType, setMeetingType] = useState<MeetingType>('REGULAR');
  const [location, setLocation] = useState<string>('Rathinam College Campus');
  const [meetingUrl, setMeetingUrl] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [creating, setCreating] = useState(false);

  const fetchMeetings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await meetingApi.getMeetings(0, 50);
      setMeetings(res.content);
      // Auto increment next meeting number suggestion
      if (res.content.length > 0) {
        const maxNum = Math.max(...res.content.map((m) => m.meetingNumber));
        setMeetingNumber(maxNum + 1);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch meetings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const formattedStart = new Date(meetingStart).toISOString();
      await meetingApi.createMeeting({
        meetingNumber,
        meetingStart: formattedStart,
        theme,
        meetingType,
        location,
        meetingUrl: meetingUrl || undefined,
        description: description || undefined,
      });
      setIsModalOpen(false);
      fetchMeetings();
    } catch (err: any) {
      setError(err.message || 'Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const filteredMeetings = filterStatus === 'ALL'
    ? meetings
    : meetings.filter((m) => m.status === filterStatus);

  return (
    <AppLayout title="Meetings">
      <PageHeader
        title="Meetings"
        description="Every club meeting, with its theme, time and place. Open one to see its agenda and role sign-ups."
        actions={
          isOfficer && (
            <Button variant="gold" onClick={() => setIsModalOpen(true)}>
              <Plus size={18} aria-hidden="true" /> Schedule meeting
            </Button>
          )
        }
      />

      <div style={{ marginBottom: 20 }}>
        <SegmentedControl
          label="Filter meetings by status"
          value={filterStatus}
          onChange={setFilterStatus}
          options={['ALL', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((v) => ({ value: v, label: v === 'ALL' ? 'All' : humanize(v) }))}
        />
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {filteredMeetings.map((m) => (
            <Card key={m.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div className="meeting-card-top">
                  <span className="meeting-card-number">Meeting #{m.meetingNumber}</span>
                  <Badge variant={m.status.toLowerCase() as any}>{humanize(m.status)}</Badge>
                </div>

                <h3 className="meeting-card-theme">{m.theme || 'Regular meeting'}</h3>

                <div className="meta-list">
                  <div>
                    <Calendar size={15} aria-hidden="true" />
                    <span>{formatDateTime(m.meetingStart)}</span>
                  </div>
                  {m.location && (
                    <div>
                      <MapPin size={15} aria-hidden="true" />
                      <span>{m.location}</span>
                    </div>
                  )}
                  {m.meetingUrl && /^https?:\/\//i.test(m.meetingUrl) && (
                    <div>
                      <LinkIcon size={15} aria-hidden="true" />
                      <a href={m.meetingUrl} target="_blank" rel="noopener noreferrer">
                        Join online<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="meeting-card-foot">
                <span className="badge badge-default">{humanize(m.meetingType)}</span>
                <Button variant="primary" onClick={() => navigate(`/meetings/${m.id}`)}>
                  Open meeting
                </Button>
              </div>
            </Card>
          ))}

          {filteredMeetings.length === 0 && (
            <div style={{ gridColumn: '1 / -1' }}>
              <EmptyState
                title={filterStatus === 'ALL' ? 'No meetings yet' : `No ${humanize(filterStatus).toLowerCase()} meetings`}
                action={filterStatus !== 'ALL' ? <Button variant="secondary" onClick={() => setFilterStatus('ALL')}>Show all meetings</Button> : undefined}
              >
                {filterStatus === 'ALL' ? (isOfficer ? 'Schedule the first meeting to open role sign-ups.' : 'Meetings appear here once an officer schedules them.') : 'Try another status.'}
              </EmptyState>
            </div>
          )}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Schedule New Meeting">
        <form onSubmit={handleCreateMeeting}>
          <div className="form-group">
            <label className="form-label" htmlFor="meetingspage-f1">Meeting Number</label>
            <input id="meetingspage-f1"
              type="number"
              required
              className="form-input"
              value={meetingNumber}
              onChange={(e) => setMeetingNumber(parseInt(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="meetingspage-f2">Meeting Start Date & Time</label>
            <input id="meetingspage-f2"
              type="datetime-local"
              required
              className="form-input"
              value={meetingStart}
              onChange={(e) => setMeetingStart(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="meetingspage-f3">Theme</label>
            <input id="meetingspage-f3"
              type="text"
              placeholder="e.g. Navigating the Future"
              className="form-input"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="meetingspage-f4">Meeting Type</label>
            <select id="meetingspage-f4"
              className="form-select"
              value={meetingType}
              onChange={(e) => setMeetingType(e.target.value as MeetingType)}
            >
              <option value="REGULAR">Regular</option>
              <option value="SPECIAL">Special</option>
              <option value="CONTEST">Contest</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="meetingspage-f5">Location</label>
            <input id="meetingspage-f5"
              type="text"
              className="form-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <Button type="submit" variant="gold" style={{ width: '100%', marginTop: 10 }} disabled={creating}>
            {creating ? 'Scheduling…' : 'Schedule meeting'}
          </Button>
        </form>
      </Modal>
    </AppLayout>
  );
};
