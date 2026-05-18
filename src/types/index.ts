export type UserRole = 'admin' | 'student'

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  created_at: string
}

export interface FeedbackForm {
  id: string
  title: string
  description: string | null
  created_by: string
  created_at: string
  is_active: boolean
  response_count?: number
  creator?: Profile
}

export type QuestionType = 'rating' | 'multiple_choice' | 'text' | 'yes_no'

export interface FeedbackQuestion {
  id: string
  form_id: string
  question_text: string
  question_type: QuestionType
  options: string[] | null
  required: boolean
  order_index: number
}

export interface FeedbackResponse {
  id: string
  form_id: string
  submitted_by: string | null
  submitted_at: string
  is_anonymous: boolean
  form?: FeedbackForm
  submitter?: Profile
  answers?: ResponseAnswer[]
}

export interface ResponseAnswer {
  id: string
  response_id: string
  question_id: string
  answer_text: string | null
  rating_value: number | null
  question?: FeedbackQuestion
}

export interface DashboardStats {
  totalSubmissions: number
  activeForms: number
  totalUsers: number
  totalForms: number
  submissionsThisWeek: number
  avgRating: number
}

export interface TrendDataPoint {
  date: string
  count: number
}

export interface FormAnalytics {
  formId: string
  formTitle: string
  responseCount: number
  avgRating: number | null
  questions: QuestionAnalytics[]
}

export interface QuestionAnalytics {
  questionId: string
  questionText: string
  questionType: QuestionType
  ratingDistribution?: Record<string, number>
  optionDistribution?: Record<string, number>
  textAnswers?: string[]
  avgRating?: number
}
