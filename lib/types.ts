/**
 * TypeScript interfaces built from actual test response data
 * Source: response_schemas/test_results/*.json
 */

// Agent IDs
export const AGENT_IDS = {
  CAREER_STRATEGY_MANAGER: '6986f1d995535c45359140b1',
  LINKEDIN_DISCOVERY: '6986f10d66daebcd26150e04',
  INDEED_DISCOVERY: '6986f12814a9517b94c5d2bc',
  TECH_PORTAL_DISCOVERY: '6986f143ac656e12d31c5201',
  GAP_ANALYSIS: '6986f16966daebcd26150e13',
  NETWORKING_CONTENT: '6986f1a4e31e7bbb7ef45a51',
  KNOWLEDGE_BASE_ID: '6986f0fbde7de278e55d2c77',
} as const

// Job Opportunity (unified across platforms)
export interface Job {
  job_id?: string
  title: string
  company: string
  company_url?: string
  location: string
  remote_status: 'remote' | 'hybrid' | 'onsite'
  url: string
  source?: string
  score?: number
  compensation?: string
  posted_date: string
  description: string
  requirements: string[]
  preferred_qualifications?: string[]

  // LinkedIn-specific
  company_size?: string
  industry?: string
  application_deadline?: string | null

  // Indeed-specific
  easy_apply?: boolean
  company_rating?: number
  review_count?: number
  salary_min?: number
  salary_max?: number
  benefits?: string[]
  application_method?: string
  company_profile_url?: string

  // Tech Portal-specific
  tech_stack?: string[]
  equity_offered?: boolean
  equity_details?: string | null
  team_size?: string
  company_mission?: string
  funding_info?: string
  application_process?: string
  source_platform?: string
  company_stage?: string

  // Embedded analysis
  gap_analysis?: GapAnalysis
  networking_templates?: NetworkingTemplates
  application_status?: 'shortlisted' | 'saved' | 'applied' | 'interviewing' | 'offer' | 'rejected'
}

// Gap Analysis (from Gap Analysis Agent)
export interface GapAnalysis {
  match_score: number
  matched_skills: Array<{
    skill: string
    confidence?: string
    evidence?: string
    proficiency?: string
  }>
  missing_skills: Array<{
    skill: string
    priority?: string
    category?: string
    importance?: string
    learning_path?: string
  }>
  talking_points: Array<{
    topic?: string
    strategy?: string
    example?: string
    gap?: string
    talking_point?: string
  }>
  transferable_skills?: Array<{
    resume_skill: string
    maps_to: string
    rationale: string
  }>
  cover_letter_angles?: string[]
  interview_prep?: {
    expected_questions: string[]
    preparation_tips: string[]
  }
  recommendations?: {
    immediate_actions: string[]
    learning_priorities: string[]
  }
}

// Networking Templates (from Networking Content Agent)
export interface NetworkingTemplates {
  connection_request?: {
    message: string
    personalization_notes?: string
  } | string
  follow_up_email?: {
    subject: string
    body: string
    best_time_to_send?: string
  } | string
  informational_interview?: {
    subject: string
    body: string
    suggested_questions?: string[]
    timing_notes?: string
  } | string
  informational_interview_request?: {
    subject: string
    body: string
    suggested_questions?: string[]
    timing_notes?: string
  }
  thank_you_template?: {
    subject: string
    body: string
  }
  application_follow_up?: {
    subject: string
    body: string
    timing: string
  }
  recruiter_outreach?: {
    subject: string
    body: string
    tips: string[]
  }
  networking_strategy?: {
    primary_contacts: string[]
    approach_order: string[]
    key_talking_points: string[]
  }
}

// Career Strategy Manager Response
export interface CareerStrategyResponse {
  discovered_jobs: Job[]
  summary: {
    total_discovered: number
    total_shortlisted: number
    avg_match_score: number
    top_companies: string[]
    common_skill_gaps: string[]
    recommended_actions: string[]
  }
  tracking_status: {
    last_search: string
    next_scheduled_search: string
    total_applications: number
  }
}

// User Settings (localStorage)
export interface UserSettings {
  techStack: string[]
  location: string
  remote: boolean
  companyStages: string[]
  compensationFloor: number
  relocationWilling: boolean
  cultureKeywords: string[]
  notificationsEnabled: boolean
  emailFrequency: 'daily' | 'weekly' | 'none'
  resumeFileName?: string
  resumeAssetId?: string
}

// Application Tracking
export interface ApplicationTracking extends Job {
  id: string
  status: 'saved' | 'applied' | 'interviewing' | 'offer' | 'rejected'
  appliedDate?: string
  lastUpdate: string
  notes: string
  followUpDate?: string
  timeline: Array<{
    date: string
    status: string
    note?: string
  }>
}

// Export Metrics
export interface ExportMetrics {
  totalApplications: number
  responseRate: number
  avgTimeToResponse: number
  interviewConversion: number
  offers: number
}
