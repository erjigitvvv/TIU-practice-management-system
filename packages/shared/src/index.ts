// =============================================================================
// TIU Practice Management System - Shared Enums, Types, Constants & DTOs
// =============================================================================

export enum Role {
  STUDENT = 'STUDENT',
  SUPERVISOR = 'SUPERVISOR',
  HEAD_OF_DEPARTMENT = 'HEAD_OF_DEPARTMENT',
  DEAN_OFFICE = 'DEAN_OFFICE',
  CAREER_CENTER = 'CAREER_CENTER',
  COMPANY_MENTOR = 'COMPANY_MENTOR',
  ADMIN = 'ADMIN',
}

export enum ApplicationStatus {
  DRAFT = 'DRAFT',
  PENDING_SUPERVISOR = 'PENDING_SUPERVISOR',
  PENDING_HEAD = 'PENDING_HEAD',
  PENDING_DEAN = 'PENDING_DEAN',
  PENDING_CAREER = 'PENDING_CAREER',
  PENDING_MENTOR = 'PENDING_MENTOR',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ApprovalDecision {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum Locale {
  UZ = 'uz',
  RU = 'ru',
  EN = 'en',
}

export enum PracticeType {
  EDUCATIONAL = 'EDUCATIONAL',
  INDUSTRIAL = 'INDUSTRIAL',
  PRE_GRADUATION = 'PRE_GRADUATION',
}

export enum ContractType {
  REFERRAL = 'REFERRAL',
  TRIPARTITE = 'TRIPARTITE',
  CERTIFICATE = 'CERTIFICATE',
}

export enum ContractStatus {
  DRAFT = 'DRAFT',
  GENERATED = 'GENERATED',
  SIGNED = 'SIGNED',
  REVOKED = 'REVOKED',
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  EXCUSED = 'EXCUSED',
  LATE = 'LATE',
}

export enum LogbookStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ReportStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REVISION_REQUIRED = 'REVISION_REQUIRED',
}

export enum NotificationType {
  INFO = 'INFO',
  APPROVAL = 'APPROVAL',
  ATTENDANCE = 'ATTENDANCE',
  LOGBOOK = 'LOGBOOK',
  GRADING = 'GRADING',
  CONTRACT = 'CONTRACT',
  SYSTEM = 'SYSTEM',
}

export const SUPPORTED_LOCALES: readonly Locale[] = [
  Locale.UZ,
  Locale.RU,
  Locale.EN,
] as const;

export const APPROVAL_CHAIN_ROLES: readonly Role[] = [
  Role.SUPERVISOR,
  Role.HEAD_OF_DEPARTMENT,
  Role.DEAN_OFFICE,
  Role.CAREER_CENTER,
  Role.COMPANY_MENTOR,
] as const;

export const GRADING_WEIGHTS = {
  COMPANY_MENTOR: 0.4,
  SUPERVISOR: 0.4,
  HEAD_OF_DEPARTMENT: 0.2,
} as const;

// -----------------------------------------------------------------------------
// Auth & User DTOs
// -----------------------------------------------------------------------------

export interface UserSummaryDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  phone?: string | null;
  role: Role;
  locale: Locale;
  isActive: boolean;
  telegramId?: string | null;
  telegramUsername?: string | null;
  facultyId?: string | null;
  departmentId?: string | null;
  companyId?: string | null;
  createdAt: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface TelegramAuthRequestDto {
  initData: string;
}

export interface RefreshTokenRequestDto {
  refreshToken: string;
}

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponseDto {
  user: UserSummaryDto;
  tokens: AuthTokensDto;
}

export interface CreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
  role: Role;
  locale?: Locale;
  facultyId?: string;
  departmentId?: string;
  companyId?: string;
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  locale?: Locale;
  isActive?: boolean;
  facultyId?: string | null;
  departmentId?: string | null;
  companyId?: string | null;
}

// -----------------------------------------------------------------------------
// Academic & Company DTOs
// -----------------------------------------------------------------------------

export interface FacultyDto {
  id: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  code: string;
  isActive: boolean;
}

export interface DepartmentDto {
  id: string;
  facultyId: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  code: string;
  isActive: boolean;
}

export interface PracticePeriodDto {
  id: string;
  facultyId: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  practiceType: PracticeType;
  academicYear: string;
  startDate: string;
  endDate: string;
  applicationDeadline: string;
  isActive: boolean;
}

export interface CompanyDto {
  id: string;
  name: string;
  tin?: string | null;
  industry?: string | null;
  address: string;
  city?: string | null;
  website?: string | null;
  contactName: string;
  contactPhone: string;
  contactEmail?: string | null;
  isVerified: boolean;
  isActive: boolean;
}

export interface PracticeSlotDto {
  id: string;
  companyId: string;
  practicePeriodId: string;
  departmentId?: string | null;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  description?: string | null;
  quota: number;
  filledCount: number;
  isActive: boolean;
}

// -----------------------------------------------------------------------------
// Application & Approval DTOs
// -----------------------------------------------------------------------------

export interface CreateApplicationDto {
  practicePeriodId: string;
  practiceSlotId: string;
  motivation?: string;
  submitImmediately?: boolean;
}

export interface ApprovalActionDto {
  decision: ApprovalDecision.APPROVED | ApprovalDecision.REJECTED;
  comment?: string;
  supervisorId?: string;
}

export interface ApprovalStepDto {
  id: string;
  applicationId: string;
  stepOrder: number;
  role: Role;
  approverId?: string | null;
  decision: ApprovalDecision;
  comment?: string | null;
  decidedAt?: string | null;
}

export interface ApplicationDto {
  id: string;
  studentId: string;
  practicePeriodId: string;
  practiceSlotId: string;
  companyId: string;
  supervisorId?: string | null;
  status: ApplicationStatus;
  currentStep: number;
  motivation?: string | null;
  rejectionReason?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// -----------------------------------------------------------------------------
// Logbook, Attendance, Final Report & Evaluation DTOs
// -----------------------------------------------------------------------------

export interface CreateLogbookEntryDto {
  applicationId: string;
  entryDate: string;
  tasksCompleted: string;
  skillsLearned?: string;
  hoursSpent: number;
}

export interface ReviewLogbookEntryDto {
  status: LogbookStatus.APPROVED | LogbookStatus.REJECTED;
  comment?: string;
}

export interface MarkAttendanceDto {
  applicationId: string;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
}

export interface SubmitFinalReportDto {
  applicationId: string;
  title: string;
  summary: string;
  fileUrl?: string;
}

export interface GradeEvaluationDto {
  score: number;
  comment?: string;
}

export interface EvaluationDto {
  id: string;
  applicationId: string;
  studentId: string;
  mentorScore?: number | null;
  mentorComment?: string | null;
  supervisorScore?: number | null;
  supervisorComment?: string | null;
  headScore?: number | null;
  headComment?: string | null;
  totalScore?: number | null;
  finalGrade?: string | null;
}

// -----------------------------------------------------------------------------
// Generic API Response & Pagination
// -----------------------------------------------------------------------------

export interface PaginationQueryDto {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PaginatedResponseDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiErrorResponseDto {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
}
