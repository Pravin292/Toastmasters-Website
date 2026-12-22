# API reference

Generated from the controllers by reading their `@PreAuthorize` rules. Base URL `/api/v1`. Every response uses the envelope `{ success, data, message, timestamp }`.

Status codes: `400` invalid input, `401` missing or expired token or bad credentials, `403` signed in but not allowed, `404` not found, `409` conflict (duplicate or a rule broken), `429` rate-limited or account temporarily locked.

| Module | Method | Path | Who can call it |
|---|---|---|---|
| health | GET | `/api/v1/health` | Public |
| actuator | GET | `/actuator/health` | Public |
| actuator | GET | `/actuator/**` | ADMIN |
| account | GET | `/api/v1/accounts` | ADMIN |
| account | PATCH | `/api/v1/accounts/{id}/role` | ADMIN |
| account | PATCH | `/api/v1/accounts/{id}/enabled` | ADMIN |
| account | POST | `/api/v1/accounts/{id}/reset-password` | ADMIN |
| achievement | POST | `/api/v1/achievements` | Officers (ADMIN, PRESIDENT, OFFICER) |
| achievement | GET | `/api/v1/achievements` | Any signed-in user |
| achievement | GET | `/api/v1/achievements/{id}` | Any signed-in user |
| achievement | PATCH | `/api/v1/achievements/{id}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| achievement | GET | `/api/v1/members/{memberId}/achievements` | Any signed-in user |
| achievement | GET | `/api/v1/members/{memberId}/badges` | Any signed-in user |
| achievement | POST | `/api/v1/members/{memberId}/achievements/evaluate` | Officers, or the member themself |
| ai | POST | `/api/v1/ai/meetings/{meetingId}/summary` | Officers (ADMIN, PRESIDENT, OFFICER) |
| analytics | GET | `/api/v1/analytics/members/{memberId}` | Officers, or the member themself |
| analytics | GET | `/api/v1/analytics/meetings/{meetingId}` | Any signed-in user |
| analytics | GET | `/api/v1/analytics/overview` | Any signed-in user |
| analytics | GET | `/api/v1/analytics/monthly/{year}/{month}` | Any signed-in user |
| analytics | GET | `/api/v1/analytics/members/{memberId}/performance` | Officers, or the member themself |
| analytics | GET | `/api/v1/analytics/reports/monthly/{year}/{month}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| attendance | POST | `/api/v1/meetings/{meetingId}/attendance` | Officers (ADMIN, PRESIDENT, OFFICER) |
| attendance | GET | `/api/v1/meetings/{meetingId}/attendance` | Any signed-in user |
| attendance | GET | `/api/v1/attendance/{attendanceId}` | Any signed-in user |
| attendance | PATCH | `/api/v1/attendance/{attendanceId}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| auth | POST | `/api/v1/auth/login` | Public |
| auth | POST | `/api/v1/auth/register` | Public |
| auth | GET | `/api/v1/auth/me` | Any signed-in user |
| auth | POST | `/api/v1/auth/change-password` | Any signed-in user |
| certificate | POST | `/api/v1/certificates` | Officers (ADMIN, PRESIDENT, OFFICER) |
| certificate | GET | `/api/v1/certificates/{id}` | Any signed-in user |
| certificate | GET | `/api/v1/members/{memberId}/certificates` | Officers, or the member themself |
| meeting | POST | `/api/v1/meetings` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meeting | GET | `/api/v1/meetings/{id}` | Any signed-in user |
| meeting | GET | `/api/v1/meetings` | Any signed-in user |
| meeting | PATCH | `/api/v1/meetings/{id}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meeting | POST | `/api/v1/meetings/{id}/start` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meeting | POST | `/api/v1/meetings/{id}/complete` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meeting | GET | `/api/v1/meetings/{id}/workflow` | Any signed-in user |
| meetingrole | POST | `/api/v1/meetings/{meetingId}/roles` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meetingrole | GET | `/api/v1/meetings/{meetingId}/roles` | Any signed-in user |
| meetingrole | GET | `/api/v1/meeting-roles/{assignmentId}` | Any signed-in user |
| meetingrole | PATCH | `/api/v1/meeting-roles/{assignmentId}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meetingrole | POST | `/api/v1/roles` | Officers (ADMIN, PRESIDENT, OFFICER) |
| meetingrole | GET | `/api/v1/roles` | Any signed-in user |
| meetingrole | GET | `/api/v1/roles/{id}` | Any signed-in user |
| meetingrole | PATCH | `/api/v1/roles/{id}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| member | GET | `/api/v1/members` | Any signed-in user |
| member | POST | `/api/v1/members` | Officers (ADMIN, PRESIDENT, OFFICER) |
| member | GET | `/api/v1/members/{id}` | Any signed-in user |
| member | PATCH | `/api/v1/members/{id}` | Any signed-in user |
| member | GET | `/api/v1/members/stats` | Any signed-in user |
| notification | GET | `/api/v1/notifications` | Any signed-in user |
| notification | GET | `/api/v1/notifications/unread` | Any signed-in user |
| notification | GET | `/api/v1/notifications/unread/count` | Any signed-in user |
| notification | PATCH | `/api/v1/notifications/{id}/read` | Any signed-in user |
| notification | PATCH | `/api/v1/notifications/read-all` | Any signed-in user |
| points | POST | `/api/v1/points/manual` | Officers (ADMIN, PRESIDENT, OFFICER) |
| points | GET | `/api/v1/points/{eventId}` | Any signed-in user |
| points | GET | `/api/v1/members/{memberId}/points` | Any signed-in user |
| points | GET | `/api/v1/meetings/{meetingId}/points` | Any signed-in user |
| points | GET | `/api/v1/points/leaderboard` | Any signed-in user |
| points | POST | `/api/v1/point-rules` | Officers (ADMIN, PRESIDENT, OFFICER) |
| points | GET | `/api/v1/point-rules` | Any signed-in user |
| points | GET | `/api/v1/point-rules/{id}` | Any signed-in user |
| points | PATCH | `/api/v1/point-rules/{id}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| ranking | GET | `/api/v1/championships/monthly/{year}/{month}` | Any signed-in user |
| ranking | GET | `/api/v1/championships/monthly/current` | Any signed-in user |
| ranking | GET | `/api/v1/rankings/leaderboard` | Any signed-in user |
| ranking | GET | `/api/v1/rankings/monthly/{year}/{month}` | Any signed-in user |
| ranking | GET | `/api/v1/rankings/member/{memberId}` | Any signed-in user |
| ranking | GET | `/api/v1/rankings/meetings/{meetingId}` | Any signed-in user |
| ranking | GET | `/api/v1/rankings/member/{memberId}/trends` | Any signed-in user |
| site (public) | GET | `/api/v1/public/settings` | Public (verified values only) |
| site (public) | GET | `/api/v1/public/stats` | Public (only when switched on) |
| site (public) | GET | `/api/v1/public/meetings` (`filter=all\|upcoming\|past\|special`, `q`, `page`, `size`) | Public (published meetings only) |
| site (public) | GET | `/api/v1/public/meetings/next` | Public |
| site (public) | GET | `/api/v1/public/meetings/{slug}` | Public |
| site (public) | GET | `/api/v1/public/albums`, `/api/v1/public/albums/{slug}`, `/api/v1/public/photos/latest` | Public (published albums only) |
| site (public) | GET | `/api/v1/public/council`, `/api/v1/public/council/past`, `/api/v1/public/council/members/{id}/photo` | Public (published profiles only) |
| site (public) | POST | `/api/v1/public/guest-registrations` | Public (validated, 5 a minute per connection, saved, then emailed to the club) |
| site (public) | POST | `/api/v1/public/contact-enquiries` | Public (validated, 5 a minute per connection, saved, then emailed to the club) |
| site (admin) | GET, PUT | `/api/v1/site/admin/overview`, `/settings`, `/settings/{key}` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | GET, POST, PUT, DELETE | `/api/v1/site/admin/terms/**`, `/council/members/**` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | GET, PUT | `/api/v1/site/admin/meetings/**`, `/albums/**` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | GET, PATCH | `/api/v1/site/admin/guest-registrations`, `/{id}`, `/export` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | POST | `/api/v1/site/admin/guest-registrations/{id}/resend-email` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | GET, PATCH | `/api/v1/site/admin/contact-enquiries`, `/{id}`, `/export` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | POST | `/api/v1/site/admin/contact-enquiries/{id}/resend-email` | Officers (ADMIN, PRESIDENT, OFFICER) |
| site (admin) | GET | `/api/v1/site/admin/email-settings` (whether email is on, and the recipient; never a credential) | Officers (ADMIN, PRESIDENT, OFFICER) |
