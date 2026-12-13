import { MANAGER_ENGAGEMENT_SAMPLE_ATTENDANCE as FIXTURE_SOURCE } from '@/app/frontend_manager/manager_attendance/attendance_daily/mocks/manager_attendance_daily_fixtures/ManagerAttendanceDailySampleFixtures';

export const MANAGER_ENGAGEMENT_SAMPLE_ATTENDANCE = FIXTURE_SOURCE.map((record) => ({ ...record }));
