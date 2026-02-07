'use client'

/**
 * CareerPilot - Complete Job Discovery & Application Tracking System
 * Single-page application with Dashboard, Applications, Reports, and Settings
 */

import React, { useState, useEffect } from 'react'
import { FiBriefcase, FiTrendingUp, FiSettings, FiSearch, FiFilter, FiPlay, FiMapPin, FiDollarSign, FiCalendar, FiExternalLink, FiCopy, FiCheckCircle, FiXCircle, FiClock, FiUpload, FiDownload, FiX, FiChevronRight, FiChevronDown, FiGrid, FiList } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { Job, ApplicationTracking, UserSettings, AGENT_IDS, GapAnalysis, NetworkingTemplates, CareerStrategyResponse } from '@/lib/types'

// Parse agent response, handling markdown wrapping
function parseAgentResponse(response: string): any {
  try {
    // Strip markdown code blocks
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    return JSON.parse(cleaned)
  } catch (error) {
    console.error('JSON parse error:', error)
    return null
  }
}

// Copy to clipboard helper
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    // Fallback for iframe-blocked contexts
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const success = document.execCommand('copy')
    document.body.removeChild(textarea)
    return success
  }
}

// Default settings
const defaultSettings: UserSettings = {
  techStack: ['React', 'TypeScript', 'Node.js'],
  location: 'San Francisco, CA',
  remote: true,
  companyStages: ['Startup', 'Scaleup'],
  compensationFloor: 25,
  relocationWilling: false,
  cultureKeywords: ['innovation', 'learning'],
  notificationsEnabled: true,
  emailFrequency: 'daily',
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'applications' | 'reports' | 'settings'>('dashboard')
  const [discoveredJobs, setDiscoveredJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<ApplicationTracking[]>([])
  const [settings, setSettings] = useState<UserSettings>(defaultSettings)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Load from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('careerpilot_settings')
    const savedApplications = localStorage.getItem('careerpilot_applications')
    const savedJobs = localStorage.getItem('careerpilot_jobs')

    if (savedSettings) setSettings(JSON.parse(savedSettings))
    if (savedApplications) setApplications(JSON.parse(savedApplications))
    if (savedJobs) setDiscoveredJobs(JSON.parse(savedJobs))
  }, [])

  // Save to localStorage
  const saveSettings = () => {
    localStorage.setItem('careerpilot_settings', JSON.stringify(settings))
    setSuccess('Settings saved successfully!')
    setTimeout(() => setSuccess(null), 3000)
  }

  const saveApplications = (apps: ApplicationTracking[]) => {
    setApplications(apps)
    localStorage.setItem('careerpilot_applications', JSON.stringify(apps))
  }

  const saveJobs = (jobs: Job[]) => {
    setDiscoveredJobs(jobs)
    localStorage.setItem('careerpilot_jobs', JSON.stringify(jobs))
  }

  // Run Discovery - Call Career Strategy Manager
  const runDiscovery = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    const message = `Run complete job discovery for: ${settings.techStack.join(', ')} skills, ${settings.location}, ${settings.remote ? 'remote' : 'on-site'}, minimum $${settings.compensationFloor}/hour, prefer ${settings.companyStages.join(', ')}`

    const result = await callAIAgent(message, AGENT_IDS.CAREER_STRATEGY_MANAGER)

    if (result.success && result.response.status === 'success') {
      const data = result.response.result as CareerStrategyResponse
      saveJobs(data.discovered_jobs || [])
      setSuccess(`Discovered ${data.discovered_jobs?.length || 0} opportunities!`)
      setTimeout(() => setSuccess(null), 5000)
    } else {
      setError(result.error || 'Failed to run discovery')
    }

    setLoading(false)
  }

  // Mark as Applied
  const markApplied = (job: Job) => {
    const newApp: ApplicationTracking = {
      ...job,
      id: `app_${Date.now()}`,
      status: 'applied',
      appliedDate: new Date().toISOString(),
      lastUpdate: new Date().toISOString(),
      notes: '',
      timeline: [{
        date: new Date().toISOString(),
        status: 'applied',
        note: 'Application submitted'
      }]
    }
    saveApplications([...applications, newApp])
    setSuccess(`Marked "${job.title}" at ${job.company} as applied!`)
    setTimeout(() => setSuccess(null), 3000)
  }

  // Update application status
  const updateApplicationStatus = (id: string, status: ApplicationTracking['status'], note?: string) => {
    const updated = applications.map(app => {
      if (app.id === id) {
        return {
          ...app,
          status,
          lastUpdate: new Date().toISOString(),
          timeline: [...app.timeline, {
            date: new Date().toISOString(),
            status,
            note
          }]
        }
      }
      return app
    })
    saveApplications(updated)
  }

  // Resume upload to knowledge base
  const handleResumeUpload = async (file: File) => {
    setLoading(true)
    setError(null)

    const uploadResult = await uploadFiles(file)

    if (uploadResult.success && uploadResult.asset_ids.length > 0) {
      setSettings({
        ...settings,
        resumeFileName: file.name,
        resumeAssetId: uploadResult.asset_ids[0]
      })
      setSuccess('Resume uploaded successfully!')
      setTimeout(() => setSuccess(null), 3000)
    } else {
      setError(uploadResult.error || 'Resume upload failed')
    }

    setLoading(false)
  }

  // CSV Export
  const exportToCSV = () => {
    const headers = ['Company', 'Role', 'Status', 'Applied Date', 'Last Update', 'Platform', 'Match Score', 'Compensation']
    const rows = applications.map(app => [
      app.company,
      app.title,
      app.status,
      app.appliedDate || '',
      app.lastUpdate,
      app.source || '',
      app.gap_analysis?.match_score?.toString() || '',
      app.compensation || ''
    ])

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `careerpilot_applications_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)

    setSuccess('CSV exported successfully!')
    setTimeout(() => setSuccess(null), 3000)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-blue-600">CareerPilot</h1>
          <p className="text-sm text-gray-500 mt-1">Job Discovery & Tracking</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <FiSearch className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('applications')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'applications' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <FiBriefcase className="w-5 h-5" />
            <span className="font-medium">Applications</span>
            {applications.length > 0 && (
              <Badge className="ml-auto">{applications.length}</Badge>
            )}
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'reports' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <FiTrendingUp className="w-5 h-5" />
            <span className="font-medium">Reports</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === 'settings' ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <FiSettings className="w-5 h-5" />
            <span className="font-medium">Settings</span>
          </button>
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold">CP</span>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">CareerPilot User</p>
              <p className="text-xs text-gray-500">Tracking {applications.length} apps</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 capitalize">{activeTab}</h2>
            <p className="text-sm text-gray-500 mt-1">
              {activeTab === 'dashboard' && 'Discover and track opportunities'}
              {activeTab === 'applications' && 'Manage your application pipeline'}
              {activeTab === 'reports' && 'Analytics and export data'}
              {activeTab === 'settings' && 'Configure your preferences'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {success && (
              <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-lg">
                <FiCheckCircle />
                <span className="text-sm">{success}</span>
              </div>
            )}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-2 rounded-lg">
                <FiXCircle />
                <span className="text-sm">{error}</span>
              </div>
            )}
          </div>
        </header>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <DashboardView
            jobs={discoveredJobs}
            settings={settings}
            loading={loading}
            onRunDiscovery={runDiscovery}
            onSelectJob={setSelectedJob}
            onMarkApplied={markApplied}
          />
        )}

        {/* Applications Tab */}
        {activeTab === 'applications' && (
          <ApplicationsView
            applications={applications}
            onUpdateStatus={updateApplicationStatus}
            onSelectJob={setSelectedJob}
          />
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <ReportsView
            applications={applications}
            onExportCSV={exportToCSV}
          />
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onSettingsChange={setSettings}
            onSave={saveSettings}
            onResumeUpload={handleResumeUpload}
            loading={loading}
          />
        )}

        {/* Job Detail Modal */}
        {selectedJob && (
          <JobDetailModal
            job={selectedJob}
            onClose={() => setSelectedJob(null)}
            onMarkApplied={markApplied}
          />
        )}
      </main>
    </div>
  )
}

// Dashboard View Component
function DashboardView({
  jobs,
  settings,
  loading,
  onRunDiscovery,
  onSelectJob,
  onMarkApplied
}: {
  jobs: Job[]
  settings: UserSettings
  loading: boolean
  onRunDiscovery: () => void
  onSelectJob: (job: Job) => void
  onMarkApplied: (job: Job) => void
}) {
  const [filters, setFilters] = useState({
    techStack: [] as string[],
    location: '',
    remote: false,
    companyStages: [] as string[],
    minCompensation: 0
  })

  const filteredJobs = jobs.filter(job => {
    if (filters.techStack.length > 0) {
      const jobTech = job.tech_stack || []
      const hasMatch = filters.techStack.some(tech =>
        jobTech.some(jt => jt.toLowerCase().includes(tech.toLowerCase())) ||
        job.requirements.some(req => req.toLowerCase().includes(tech.toLowerCase()))
      )
      if (!hasMatch) return false
    }
    if (filters.remote && job.remote_status !== 'remote') return false
    return true
  })

  return (
    <div className="p-8">
      <div className="grid grid-cols-12 gap-6">
        {/* Left Sidebar - Filters */}
        <div className="col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FiFilter className="w-4 h-4" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Tech Stack</label>
                <div className="space-y-2">
                  {['React', 'TypeScript', 'Node.js', 'Python', 'Java', 'AWS'].map(tech => (
                    <label key={tech} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.techStack.includes(tech)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters({ ...filters, techStack: [...filters.techStack, tech] })
                          } else {
                            setFilters({ ...filters, techStack: filters.techStack.filter(t => t !== tech) })
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm text-gray-700">{tech}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Location</label>
                <Input
                  placeholder="San Francisco, CA"
                  value={filters.location}
                  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                />
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={filters.remote}
                    onChange={(e) => setFilters({ ...filters, remote: e.target.checked })}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm font-medium text-gray-700">Remote Only</span>
                </label>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Company Stage</label>
                <div className="space-y-2">
                  {['Startup', 'Scaleup', 'Enterprise'].map(stage => (
                    <label key={stage} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.companyStages.includes(stage)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters({ ...filters, companyStages: [...filters.companyStages, stage] })
                          } else {
                            setFilters({ ...filters, companyStages: filters.companyStages.filter(s => s !== stage) })
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <span className="text-sm text-gray-700">{stage}</span>
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Center - Opportunity Feed */}
        <div className="col-span-6 space-y-4">
          <Button
            onClick={onRunDiscovery}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <FiClock className="w-5 h-5 mr-2 animate-spin" />
                Running Discovery...
              </>
            ) : (
              <>
                <FiPlay className="w-5 h-5 mr-2" />
                Run Discovery
              </>
            )}
          </Button>

          {filteredJobs.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900">Daily Digest</h3>
              <p className="text-sm text-blue-700 mt-1">
                {filteredJobs.filter(j => j.gap_analysis && j.gap_analysis.match_score > 80).length} high matches found!
              </p>
            </div>
          )}

          <div className="space-y-4">
            {filteredJobs.map((job, idx) => (
              <OpportunityCard
                key={idx}
                job={job}
                onViewDetails={() => onSelectJob(job)}
                onMarkApplied={() => onMarkApplied(job)}
              />
            ))}

            {filteredJobs.length === 0 && !loading && (
              <div className="text-center py-12">
                <FiSearch className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No opportunities discovered yet. Click "Run Discovery" to start!</p>
              </div>
            )}
          </div>
        </div>

        {/* Right - Quick Stats */}
        <div className="col-span-3">
          <QuickStatsPanel jobs={jobs} />
        </div>
      </div>
    </div>
  )
}

// Opportunity Card Component
function OpportunityCard({
  job,
  onViewDetails,
  onMarkApplied
}: {
  job: Job
  onViewDetails: () => void
  onMarkApplied: () => void
}) {
  const matchScore = job.gap_analysis?.match_score || 0
  const matchColor = matchScore > 80 ? 'bg-green-100 text-green-800' : matchScore > 60 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded flex items-center justify-center">
                <span className="text-white font-bold text-sm">{job.company.charAt(0)}</span>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{job.title}</h3>
                <p className="text-sm text-gray-600">{job.company}</p>
              </div>
            </div>
          </div>
          {matchScore > 0 && (
            <Badge className={matchColor}>
              {matchScore}% Match
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
          <div className="flex items-center gap-1">
            <FiMapPin className="w-4 h-4" />
            {job.location}
          </div>
          {job.remote_status && (
            <Badge variant="outline">{job.remote_status}</Badge>
          )}
          {job.compensation && (
            <div className="flex items-center gap-1">
              <FiDollarSign className="w-4 h-4" />
              {job.compensation}
            </div>
          )}
        </div>

        {job.requirements && job.requirements.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {job.requirements.slice(0, 3).map((req, idx) => (
              <Badge key={idx} variant="secondary" className="text-xs">
                {req.length > 40 ? req.substring(0, 40) + '...' : req}
              </Badge>
            ))}
          </div>
        )}

        {job.gap_analysis && (
          <div className="bg-gray-50 rounded p-3 mb-4">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Gap Summary:</span>{' '}
              {job.gap_analysis.missing_skills.slice(0, 2).map(s => s.skill).join(', ')}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button onClick={onViewDetails} variant="outline" size="sm" className="flex-1">
            View Details
          </Button>
          <Button onClick={onMarkApplied} size="sm" className="flex-1">
            Mark Applied
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// Quick Stats Panel Component
function QuickStatsPanel({ jobs }: { jobs: Job[] }) {
  const thisWeek = jobs.filter(j => {
    const posted = new Date(j.posted_date)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    return posted > weekAgo
  }).length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Quick Stats</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-2xl font-bold text-blue-600">{thisWeek}</p>
          <p className="text-sm text-gray-600">Discovered This Week</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-green-600">{jobs.filter(j => j.application_status === 'applied').length}</p>
          <p className="text-sm text-gray-600">Applications Sent</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-purple-600">0</p>
          <p className="text-sm text-gray-600">Upcoming Follow-ups</p>
        </div>
      </CardContent>
    </Card>
  )
}

// Job Detail Modal Component
function JobDetailModal({
  job,
  onClose,
  onMarkApplied
}: {
  job: Job
  onClose: () => void
  onMarkApplied: (job: Job) => void
}) {
  const [activeTab, setActiveTab] = useState<'details' | 'gap' | 'networking' | 'log'>('details')
  const [copied, setCopied] = useState<string | null>(null)

  const handleCopy = async (text: string, label: string) => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(label)
      setTimeout(() => setCopied(null), 2000)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{job.title}</h2>
              <p className="text-lg text-gray-600">{job.company}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FiX className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <FiMapPin className="w-4 h-4" />
              {job.location}
            </div>
            {job.posted_date && (
              <div className="flex items-center gap-1">
                <FiCalendar className="w-4 h-4" />
                Posted: {new Date(job.posted_date).toLocaleDateString()}
              </div>
            )}
            {job.url && (
              <a
                href={job.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
              >
                <FiExternalLink className="w-4 h-4" />
                Apply Link
              </a>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 px-6">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('details')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'details' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Job Details
            </button>
            <button
              onClick={() => setActiveTab('gap')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'gap' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Gap Analysis
            </button>
            <button
              onClick={() => setActiveTab('networking')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'networking' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Networking
            </button>
            <button
              onClick={() => setActiveTab('log')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'log' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Application Log
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-700 whitespace-pre-line">{job.description}</p>
              </div>

              {job.requirements && job.requirements.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Requirements</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {job.requirements.map((req, idx) => (
                      <li key={idx} className="text-gray-700">{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              {job.benefits && job.benefits.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Benefits</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {job.benefits.map((benefit, idx) => (
                      <li key={idx} className="text-gray-700">{benefit}</li>
                    ))}
                  </ul>
                </div>
              )}

              {job.tech_stack && job.tech_stack.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Tech Stack</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.tech_stack.map((tech, idx) => (
                      <Badge key={idx}>{tech}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'gap' && job.gap_analysis && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-3xl font-bold text-blue-900">{job.gap_analysis.match_score}%</p>
                <p className="text-sm text-blue-700">Overall Match Score</p>
              </div>

              <div>
                <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                  <FiCheckCircle />
                  Matched Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {job.gap_analysis.matched_skills.map((skill, idx) => (
                    <Badge key={idx} className="bg-green-100 text-green-800">
                      {typeof skill === 'string' ? skill : skill.skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-red-800 mb-3 flex items-center gap-2">
                  <FiXCircle />
                  Missing Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {job.gap_analysis.missing_skills.map((skill, idx) => (
                    <Badge key={idx} className="bg-red-100 text-red-800" variant="outline">
                      {typeof skill === 'string' ? skill : skill.skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Talking Points</h3>
                <div className="space-y-3">
                  {job.gap_analysis.talking_points.map((point, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-4">
                      {typeof point === 'string' ? (
                        <p className="text-gray-700">{point}</p>
                      ) : (
                        <>
                          {point.topic && <p className="font-medium text-gray-900 mb-1">{point.topic}</p>}
                          <p className="text-gray-700 text-sm">{point.example || point.talking_point || point.strategy}</p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'networking' && job.networking_templates && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900">Connection Request</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const text = typeof job.networking_templates?.connection_request === 'string'
                        ? job.networking_templates.connection_request
                        : job.networking_templates?.connection_request?.message || ''
                      handleCopy(text, 'connection')
                    }}
                  >
                    <FiCopy className="w-4 h-4 mr-2" />
                    {copied === 'connection' ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-700 whitespace-pre-line">
                    {typeof job.networking_templates.connection_request === 'string'
                      ? job.networking_templates.connection_request
                      : job.networking_templates.connection_request?.message}
                  </p>
                </div>
              </div>

              {job.networking_templates.follow_up_email && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">Follow-up Email</h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const email = job.networking_templates?.follow_up_email
                        const text = typeof email === 'string'
                          ? email
                          : `Subject: ${email?.subject}\n\n${email?.body}`
                        handleCopy(text, 'followup')
                      }}
                    >
                      <FiCopy className="w-4 h-4 mr-2" />
                      {copied === 'followup' ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    {typeof job.networking_templates.follow_up_email === 'string' ? (
                      <p className="text-gray-700 whitespace-pre-line">{job.networking_templates.follow_up_email}</p>
                    ) : (
                      <>
                        <p className="font-medium text-gray-900 mb-2">
                          Subject: {job.networking_templates.follow_up_email.subject}
                        </p>
                        <p className="text-gray-700 whitespace-pre-line">{job.networking_templates.follow_up_email.body}</p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {(job.networking_templates.informational_interview || job.networking_templates.informational_interview_request) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">Informational Interview Request</h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const interview = job.networking_templates?.informational_interview || job.networking_templates?.informational_interview_request
                        const text = typeof interview === 'string'
                          ? interview
                          : `Subject: ${interview?.subject}\n\n${interview?.body}`
                        handleCopy(text, 'interview')
                      }}
                    >
                      <FiCopy className="w-4 h-4 mr-2" />
                      {copied === 'interview' ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    {(() => {
                      const interview = job.networking_templates.informational_interview || job.networking_templates.informational_interview_request
                      if (typeof interview === 'string') {
                        return <p className="text-gray-700 whitespace-pre-line">{interview}</p>
                      }
                      return (
                        <>
                          <p className="font-medium text-gray-900 mb-2">
                            Subject: {interview?.subject}
                          </p>
                          <p className="text-gray-700 whitespace-pre-line">{interview?.body}</p>
                          {interview?.suggested_questions && interview.suggested_questions.length > 0 && (
                            <div className="mt-4">
                              <p className="font-medium text-gray-900 mb-2">Suggested Questions:</p>
                              <ul className="list-disc list-inside space-y-1">
                                {interview.suggested_questions.map((q, idx) => (
                                  <li key={idx} className="text-gray-700">{q}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </>
                      )
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'log' && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2">
                  <option>Not Applied</option>
                  <option>Applied</option>
                  <option>Interviewing</option>
                  <option>Offer</option>
                  <option>Rejected</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Notes</label>
                <Textarea placeholder="Add notes about this application..." rows={4} />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Follow-up Date</label>
                <Input type="date" />
              </div>
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="border-t border-gray-200 p-6 flex items-center gap-4">
          <Button
            onClick={() => {
              onMarkApplied(job)
              onClose()
            }}
            className="flex-1"
          >
            Apply Now
          </Button>
          <Button variant="outline" onClick={onClose} className="flex-1">
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}

// Applications Tracker Component
function ApplicationsView({
  applications,
  onUpdateStatus,
  onSelectJob
}: {
  applications: ApplicationTracking[]
  onUpdateStatus: (id: string, status: ApplicationTracking['status'], note?: string) => void
  onSelectJob: (job: Job) => void
}) {
  const columns: Array<{ id: ApplicationTracking['status']; label: string; color: string }> = [
    { id: 'saved', label: 'Saved', color: 'bg-gray-100' },
    { id: 'applied', label: 'Applied', color: 'bg-blue-100' },
    { id: 'interviewing', label: 'Interviewing', color: 'bg-purple-100' },
    { id: 'offer', label: 'Offer', color: 'bg-green-100' },
    { id: 'rejected', label: 'Rejected', color: 'bg-red-100' },
  ]

  return (
    <div className="p-8">
      <div className="grid grid-cols-5 gap-4">
        {columns.map(column => (
          <div key={column.id} className="space-y-3">
            <div className={`${column.color} rounded-lg p-3`}>
              <h3 className="font-semibold text-gray-900">{column.label}</h3>
              <p className="text-sm text-gray-600">
                {applications.filter(a => a.status === column.id).length} items
              </p>
            </div>

            <div className="space-y-3">
              {applications.filter(a => a.status === column.id).map(app => (
                <Card
                  key={app.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => onSelectJob(app)}
                >
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-gray-900 mb-1">{app.title}</h4>
                    <p className="text-sm text-gray-600 mb-2">{app.company}</p>
                    {app.compensation && (
                      <p className="text-xs text-gray-500">{app.compensation}</p>
                    )}
                    {app.appliedDate && (
                      <p className="text-xs text-gray-500 mt-2">
                        Applied: {new Date(app.appliedDate).toLocaleDateString()}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      {applications.length === 0 && (
        <div className="text-center py-12">
          <FiBriefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No applications tracked yet. Mark opportunities as applied from the Dashboard!</p>
        </div>
      )}
    </div>
  )
}

// Reports View Component
function ReportsView({
  applications,
  onExportCSV
}: {
  applications: ApplicationTracking[]
  onExportCSV: () => void
}) {
  const totalApplications = applications.length
  const responseRate = applications.filter(a => a.status !== 'applied').length / (totalApplications || 1) * 100
  const interviewConversion = applications.filter(a => a.status === 'interviewing' || a.status === 'offer').length / (totalApplications || 1) * 100
  const offers = applications.filter(a => a.status === 'offer').length

  return (
    <div className="p-8 space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-3xl font-bold text-blue-600">{totalApplications}</p>
            <p className="text-sm text-gray-600 mt-1">Total Applications</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-3xl font-bold text-green-600">{responseRate.toFixed(1)}%</p>
            <p className="text-sm text-gray-600 mt-1">Response Rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-3xl font-bold text-purple-600">{interviewConversion.toFixed(1)}%</p>
            <p className="text-sm text-gray-600 mt-1">Interview Rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <p className="text-3xl font-bold text-orange-600">{offers}</p>
            <p className="text-sm text-gray-600 mt-1">Offers</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <Button onClick={onExportCSV} className="w-full">
              <FiDownload className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Application Details</CardTitle>
        </CardHeader>
        <CardContent>
          {applications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Company</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Role</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Applied Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Platform</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(app => (
                    <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">{app.company}</td>
                      <td className="py-3 px-4">{app.title}</td>
                      <td className="py-3 px-4">
                        <Badge
                          className={
                            app.status === 'applied' ? 'bg-blue-100 text-blue-800' :
                            app.status === 'interviewing' ? 'bg-purple-100 text-purple-800' :
                            app.status === 'offer' ? 'bg-green-100 text-green-800' :
                            app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }
                        >
                          {app.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        {app.appliedDate ? new Date(app.appliedDate).toLocaleDateString() : '-'}
                      </td>
                      <td className="py-3 px-4">{app.source || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No application data to display</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Settings View Component
function SettingsView({
  settings,
  onSettingsChange,
  onSave,
  onResumeUpload,
  loading
}: {
  settings: UserSettings
  onSettingsChange: (settings: UserSettings) => void
  onSave: () => void
  onResumeUpload: (file: File) => void
  loading: boolean
}) {
  const [fileInputKey, setFileInputKey] = useState(0)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onResumeUpload(file)
      setFileInputKey(prev => prev + 1) // Reset file input
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Resume Upload</CardTitle>
          <CardDescription>Upload your resume to the knowledge base for personalized analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <FiUpload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            {settings.resumeFileName ? (
              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Current: {settings.resumeFileName}</p>
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  <FiUpload className="w-4 h-4" />
                  Replace Resume
                  <input
                    key={fileInputKey}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={loading}
                  />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                <FiUpload className="w-4 h-4" />
                Upload Resume
                <input
                  key={fileInputKey}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={loading}
                />
              </label>
            )}
            <p className="text-xs text-gray-500 mt-2">Supported formats: PDF, DOC, DOCX</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tech Stack Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {['React', 'Vue', 'Angular', 'TypeScript', 'Python', 'Java', 'Node.js', 'Go'].map(tech => (
              <label key={tech} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.techStack.includes(tech)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      onSettingsChange({ ...settings, techStack: [...settings.techStack, tech] })
                    } else {
                      onSettingsChange({ ...settings, techStack: settings.techStack.filter(t => t !== tech) })
                    }
                  }}
                  className="rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">{tech}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Location Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Primary Location</label>
            <Input
              value={settings.location}
              onChange={(e) => onSettingsChange({ ...settings, location: e.target.value })}
              placeholder="San Francisco, CA"
            />
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.remote}
              onChange={(e) => onSettingsChange({ ...settings, remote: e.target.checked })}
              className="rounded border-gray-300"
            />
            <span className="text-sm font-medium text-gray-700">Open to remote positions</span>
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.relocationWilling}
              onChange={(e) => onSettingsChange({ ...settings, relocationWilling: e.target.checked })}
              className="rounded border-gray-300"
            />
            <span className="text-sm font-medium text-gray-700">Willing to relocate</span>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Company Stage</label>
            <div className="space-y-2">
              {['Startup', 'Scaleup', 'Enterprise'].map(stage => (
                <label key={stage} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.companyStages.includes(stage)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onSettingsChange({ ...settings, companyStages: [...settings.companyStages, stage] })
                      } else {
                        onSettingsChange({ ...settings, companyStages: settings.companyStages.filter(s => s !== stage) })
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">{stage}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Compensation Floor</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Minimum Hourly/Salary</label>
            <Input
              type="number"
              value={settings.compensationFloor}
              onChange={(e) => onSettingsChange({ ...settings, compensationFloor: parseInt(e.target.value) || 0 })}
              placeholder="25"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => onSettingsChange({ ...settings, notificationsEnabled: e.target.checked })}
              className="rounded border-gray-300"
            />
            <span className="text-sm font-medium text-gray-700">Enable daily digest</span>
          </label>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Email Frequency</label>
            <select
              value={settings.emailFrequency}
              onChange={(e) => onSettingsChange({ ...settings, emailFrequency: e.target.value as 'daily' | 'weekly' | 'none' })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="none">None</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Button onClick={onSave} size="lg" className="w-full" disabled={loading}>
        {loading ? 'Saving...' : 'Save Settings'}
      </Button>
    </div>
  )
}
