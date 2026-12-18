export type AccountRole = 'ADMIN' | 'PRESIDENT' | 'OFFICER' | 'MEMBER';

export interface AuthResponse {
  token: string;
  email: string;
  role: AccountRole;
  memberId?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  avatarUrl?: string | null;
}

export interface Member {
  accountRole?: AccountRole | null;
  id: string;
  accountId?: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  email: string;
  phoneNumber?: string;
  profilePictureUrl?: string;
  joinDate: string;
  status: string;
  bio?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type MeetingStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type MeetingType = 'REGULAR' | 'SPECIAL' | 'CONTEST';

export interface Meeting {
  id: string;
  meetingNumber: number;
  meetingStart: string;
  meetingEnd?: string;
  theme?: string;
  meetingType: MeetingType;
  status: MeetingStatus;
  location?: string;
  meetingUrl?: string;
  description?: string;
  createdAt?: string;
}

export interface MeetingWorkflow {
  meetingId: string;
  meetingNumber: number;
  meetingStart: string;
  theme?: string;
  meetingType: MeetingType;
  status: MeetingStatus;
  canStart: boolean;
  canComplete: boolean;
  attendanceSummary: {
    totalRecords: number;
    presentCount: number;
    absentCount: number;
    excusedCount: number;
    attendancePercentage: number;
  };
  roleSummary: {
    rolesAssigned: number;
    rolesFilled: number;
    rolesRemaining: number;
  };
  pointsSummary: {
    totalPointsAwarded: number;
  };
  workflowWarnings: string[];
  isAiSummaryAvailable: boolean;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'EXCUSED';

export interface Attendance {
  id: string;
  meetingId: string;
  memberId: string;
  memberName?: string;
  memberDisplayName?: string;
  memberEmail?: string;
  status: AttendanceStatus;
  checkInTime?: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface RoleAssignment {
  id: string;
  meetingId: string;
  roleDefinitionId: string;
  roleName: string;
  memberId: string;
  memberDisplayName: string;
}

export interface PointRule {
  id: string;
  code: string;
  name: string;
  description?: string;
  points: number;
  active?: boolean;
  isActive?: boolean;
  category?: string;
}

export interface PointEvent {
  id: string;
  memberId: string;
  memberDisplayName?: string;
  memberEmail?: string;
  meetingId?: string;
  meetingNumber?: number;
  pointRuleId?: string;
  pointRuleCode?: string;
  pointRuleName?: string;
  points: number;
  reason?: string;
  sourceType?: string;
  createdAt: string;
}

export interface MemberPointsSummary {
  memberId: string;
  memberDisplayName?: string;
  memberEmail?: string;
  totalPoints: number;
  events?: {
    content: PointEvent[];
    totalElements?: number;
    totalPages?: number;
  };
}

export interface RankingEntry {
  rank?: number;
  memberId: string;
  displayName: string;
  email?: string;
  points: number;
}

export interface MonthlyChampion {
  year: number;
  month: number;
  memberId: string;
  displayName: string;
  email?: string;
  points: number;
}

export interface MonthlyRanking {
  year: number;
  month: number;
  totalMembers?: number;
  leaderboard?: {
    content: RankingEntry[];
    totalElements?: number;
    totalPages?: number;
  };
  champion?: MonthlyChampion | null;
}

export interface MemberRanking {
  memberId: string;
  displayName: string;
  totalPoints: number;
  rank?: number;
  year?: number;
  month?: number;
}

export interface Achievement {
  id: string;
  memberId?: string;
  memberDisplayName?: string;
  achievementDefinitionId?: string;
  achievementCode?: string;
  achievementName?: string;
  name?: string;
  description?: string;
  icon?: string;
  category?: string;
  earnedAt?: string;
  meetingId?: string;
  reason?: string;
}

export interface Badge {
  achievementId: string;
  memberId: string;
  badgeName: string;
  description: string;
  icon: string;
  category: string;
  earnedAt: string;
}

export interface Certificate {
  id: string;
  certificateNumber: string;
  memberId: string;
  memberDisplayName?: string;
  certificateType: string;
  title: string;
  description?: string;
  issuedDate: string;
  achievementId?: string;
  status?: string;
}

export interface IssueCertificateRequest {
  memberId: string;
  certificateType: string;
  title: string;
  description: string;
  achievementId?: string;
  customCertificateNumber?: string;
}

export interface MemberAnalytics {
  memberId: string;
  displayName: string;
  email: string;
  totalMeetingsAttended: number;
  attendancePercentage: number;
  totalRolesPerformed: number;
  totalPoints: number;
  currentRank?: number;
  achievementsEarned: number;
}

export interface MemberMonthlyPerformance {
  year: number;
  month: number;
  points: number;
  attendanceCount: number;
  rolesCount: number;
}

export interface ClubOverviewAnalytics {
  totalMembers: number;
  activeMembers: number;
  totalMeetings: number;
  totalAttendanceRecords: number;
  averageAttendancePerMeeting: number;
  totalPointsAwarded: number;
  totalAchievementsEarned: number;
  currentMonthlyChampion?: MonthlyChampion | null;
}

export interface MonthlyAnalytics {
  year: number;
  month: number;
  totalMeetings: number;
  totalAttendance: number;
  averageAttendance: number;
  totalPointsAwarded: number;
  activeMembersCount: number;
  topPerformers?: RankingEntry[];
  monthlyChampion?: MonthlyChampion | null;
  achievementsEarned: number;
}

export interface AiSummary {
  summary: string;
  attendanceInsights: string;
  roleInsights: string;
  performanceInsights: string;
  modelName: string;
  generatedAt: string;
}

export interface Notification {
  id: string;
  memberId: string;
  type: string;
  title: string;
  message: string;
  meetingId?: string;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp?: string;
}

export interface AccountSummary {
  id: string;
  email: string;
  role: AccountRole;
  enabled: boolean;
  memberId: string | null;
  displayName: string | null;
  createdAt: string | null;
}

export interface MemberStats {
  memberId: string;
  meetingsAttended: number;
  meetingsRecorded: number;
  attendanceRate: number | null;
  speechesGiven: number;
}

export interface PathwayInfo {
  code: string;
  name: string;
  summary: string;
}

export interface PathwayCatalog {
  pathways: PathwayInfo[];
  levels: string[];
}

export interface PathwayEnrollment {
  memberId: string;
  pathwayCode: string;
  pathwayName: string;
  currentLevel: number;
  levelName: string;
  completed: boolean;
  startedAt: string;
}

export interface GalleryImage {
  id: string;
  meetingId: string | null;
  meetingTitle: string | null;
  eventName: string | null;
  caption: string | null;
  description: string | null;
  takenOn: string;
  url: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ImagePage {
  items: GalleryImage[];
  page: number;
  size: number;
  total: number;
  last: boolean;
}

export interface ArchiveMeeting {
  id: string;
  title: string;
  meetingDate: string;
  meetingNumber: number | null;
  theme: string | null;
  description: string | null;
  coverUrl: string | null;
  photoCount: number;
}

export interface ArchiveMeetingPage {
  items: ArchiveMeeting[];
  page: number;
  size: number;
  total: number;
  last: boolean;
}

export interface ArchiveMeetingDetail {
  meeting: ArchiveMeeting;
  images: GalleryImage[];
}

export interface GalleryFilters {
  events: string[];
  meetings: ArchiveMeeting[];
}

export type LevelState = 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' | 'NOT_VERIFIED' | 'NEEDS_REVIEW';

export interface LevelView {
  level: number;
  state: LevelState;
  completedOn: string | null;
  source: string | null;
  sourceRef: string | null;
  verifiedAt: string | null;
  recordId: string | null;
}

export interface MemberProgress {
  memberId: string;
  memberName: string;
  pathwayCode: string | null;
  pathwayName: string | null;
  levels: LevelView[];
  completedLevels: number;
  highestCompletedLevel: number;
  pathwayComplete: boolean;
  status: string;
  lastVerified: string | null;
}

export interface ProgressSummary {
  membersTracked: number;
  membersWithPathway: number;
  totalCompletedLevels: number;
  membersWithCompletedPathway: number;
  possibleLevels: number;
  clubProgressPercent: number;
  pendingReview: number;
}

export interface ProgressDashboard {
  summary: ProgressSummary;
  members: MemberProgress[];
}

export interface ReviewItem {
  recordId: string;
  memberId: string;
  memberName: string;
  pathwayName: string;
  level: number;
  completedOn: string | null;
  source: string;
  sourceRef: string | null;
  note: string | null;
  status: string;
}

export interface ImportResult {
  batchId: string;
  rowsRead: number;
  created: number;
  unchanged: number;
  forReview: number;
  unmatched: { line: number; name: string; email: string; reason: string }[];
}

export interface ImportBatch {
  id: string;
  sourceName: string;
  fileName: string | null;
  rowsRead: number;
  created: number;
  unchanged: number;
  forReview: number;
  unmatched: number;
  importedBy: string | null;
  at: string;
}
