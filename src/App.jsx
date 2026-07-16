import { useState, useRef } from 'react'
import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY })

const levelStyles = {
  Beginner: 'text-emerald-600 border-emerald-600 bg-emerald-600/10',
  Intermediate: 'text-amber-600 border-amber-600 bg-amber-600/10',
  Advanced: 'text-rose-600 border-rose-600 bg-rose-600/10'
}

const MILESTONE_META = {
  1: { title: 'Core Concepts', text: 'text-indigo-600', border: 'border-indigo-600', bar: 'bg-indigo-600', wash: 'bg-indigo-100/50 border-indigo-200' },
  2: { title: 'Build & Practice', text: 'text-emerald-600', border: 'border-emerald-600', bar: 'bg-emerald-600', wash: 'bg-emerald-100/50 border-emerald-200' },
  3: { title: 'Mock Interviews', text: 'text-amber-600', border: 'border-amber-600', bar: 'bg-amber-600', wash: 'bg-amber-100/50 border-amber-200' },
  4: { title: 'Apply & Track', text: 'text-rose-600', border: 'border-rose-600', bar: 'bg-rose-600', wash: 'bg-rose-100/50 border-rose-200' }
}

const ROLE_POOL = [
  'Data Analyst', 'Software Engineer', 'Backend Developer', 'Frontend Developer',
  'Full Stack Developer', 'DevOps Engineer', 'Business Analyst', 'Data Scientist',
  'QA Engineer', 'Cloud Engineer', 'ML Engineer', 'Product Analyst'
]

const PREP_PLATFORMS = [
  { name: 'PrepInsta', bestFor: 'Aptitude & Reasoning', study: 'Quant, verbal, logical reasoning, and company-wise placement papers.', url: 'https://prepinsta.com' },
  { name: 'GeeksforGeeks', bestFor: 'DSA & CS Fundamentals', study: 'Data structures, algorithms, DBMS, OS, computer networks, and interview experiences.', url: 'https://geeksforgeeks.org' },
  { name: 'LeetCode', bestFor: 'Coding Practice', study: 'Timed problem-solving across difficulty levels, with company-tagged question sets.', url: 'https://leetcode.com' },
  { name: 'HackerRank', bestFor: 'SQL & Certifications', study: 'SQL practice, coding assessments, and certificates many recruiters recognize.', url: 'https://hackerrank.com' },
  { name: 'Telusko (YouTube)', bestFor: 'Core Programming', study: 'Video-based learning for Java, Python, backend fundamentals, and OOP.', url: 'https://www.youtube.com/@Telusko' },
  { name: 'NPTEL', bestFor: 'Certification Courses', study: 'University-grade courses in DBMS and CS core subjects — solid resume additions.', url: 'https://nptel.ac.in' },
  { name: 'Internshala', bestFor: 'Internship Applications', study: 'The largest internship listing site in India — filter by role, stipend, and location, plus free skill certification courses.', url: 'https://internshala.com' },
  { name: 'Siksha.ai', bestFor: 'Communication Skills', study: 'Spoken English and interview communication practice. Verify link before publishing.', url: 'https://siksha.ai' }
]

const PROJECT_EMOJIS = ['🚀', '🛠️', '📊', '💡', '🔧', '⚙️']
const INTERNSHIP_EMOJIS = ['🏢', '📩', '🤝', '🌐', '💼', '📈']

const NAV_ITEMS = [
  { key: 'daily', label: 'Daily Challenge', emoji: '🔥' },
  { key: 'roadmap', label: 'Roadmap', emoji: '🗺️' },
  { key: 'skills', label: 'Skill Progress', emoji: '📊' },
  { key: 'certifications', label: 'Certifications', emoji: '🎓' },
  { key: 'projects', label: 'Projects', emoji: '🚀' },
  { key: 'internships', label: 'Internships', emoji: '🏢' },
  { key: 'platforms', label: 'Prep Platforms', emoji: '📚' },
  { key: 'quiz', label: 'Quiz', emoji: '🧠' }
]

function getRandomRoles(count = 5) {
  return [...ROLE_POOL].sort(() => Math.random() - 0.5).slice(0, count)
}

function App() {
  const [userName, setUserName] = useState(() => localStorage.getItem('smartjob_name') || '')
  const [nameInput, setNameInput] = useState('')

  const [role, setRole] = useState('')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [openSections, setOpenSections] = useState({})
  const [completedTasks, setCompletedTasks] = useState({})
  const [certStatus, setCertStatus] = useState({})
  const [dailyStatus, setDailyStatus] = useState({ dsaDone: false, aptitudeAnswer: null, commDone: false })
  const [suggestedRoles] = useState(() => getRandomRoles())
  const sectionRefs = useRef({})

  const handleStart = () => {
    if (!nameInput.trim()) return
    localStorage.setItem('smartjob_name', nameInput.trim())
    setUserName(nameInput.trim())
  }

  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  const toggleTask = (key) => setCompletedTasks((prev) => ({ ...prev, [key]: !prev[key] }))

  const goToSection = (key) => {
    if (['projects', 'internships', 'hr', 'quiz'].includes(key)) {
      setOpenSections((prev) => ({ ...prev, [key]: true }))
    }
    setTimeout(() => sectionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
  }

  const toggleCert = (name) => {
    setCertStatus((prev) => {
      const next = { ...prev, [name]: !prev[name] }
      if (report?._certCacheKey) localStorage.setItem(report._certCacheKey, JSON.stringify(next))
      return next
    })
  }

  const toggleDaily = (field, value) => {
    setDailyStatus((prev) => {
      const next = { ...prev, [field]: value }
      if (report?._statusCacheKey) localStorage.setItem(report._statusCacheKey, JSON.stringify(next))
      return next
    })
  }

  const runGenerate = async (targetRole) => {
    if (!targetRole.trim()) return
    setLoading(true)
    setError(null)
    setReport(null)

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: `Create a detailed placement/interview prep plan for the role: "${targetRole}" for an Indian engineering student preparing for campus placements.

        For the roadmap: break it into 4-6 phases spanning roughly 8-12 weeks total. Each phase needs: a week range (e.g. "Week 1-2"), one focused skill/topic, a difficulty level (Beginner, Intermediate, or Advanced), a milestone number 1-4 (1 = Core Concepts, 2 = Build & Practice, 3 = Mock Interviews, 4 = Apply & Track), and exactly 4 concrete, practical tasks.

        For certifications: list 3-4 relevant certifications a student should complete for this role, each with a name and the platform/provider that offers it (e.g. SQL certification on HackerRank, a relevant Coursera or Google certificate, a Python certification).

        For dailyChallenge: create one short DSA/coding practice question relevant to this role with a one-line hint, one multiple-choice aptitude/reasoning question with exactly 4 options and the correct answer index, and one communication/HR-style practice question with a short tip on how to answer it well.

        For marketInsights: give an approximate current demand level in India (e.g. "High", "Growing", "Steady"), an approximate fresher salary range in LPA, an approximate experienced (3-5 yr) salary range in LPA, and 5-6 real companies that commonly hire for this role in India. Make clear these are approximate/illustrative figures.

        For the quiz: create exactly 10 multiple-choice questions covering core knowledge areas for this role, each with exactly 4 options and the correct answer index.

        Keep all other list items short and practical.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'object',
            properties: {
              marketInsights: {
                type: 'object',
                properties: {
                  demand: { type: 'string' },
                  salaryFresher: { type: 'string' },
                  salaryExperienced: { type: 'string' },
                  topCompanies: { type: 'array', items: { type: 'string' } }
                },
                required: ['demand', 'salaryFresher', 'salaryExperienced', 'topCompanies']
              },
              certifications: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { name: { type: 'string' }, provider: { type: 'string' } },
                  required: ['name', 'provider']
                }
              },
              dailyChallenge: {
                type: 'object',
                properties: {
                  dsa: {
                    type: 'object',
                    properties: { question: { type: 'string' }, hint: { type: 'string' } },
                    required: ['question', 'hint']
                  },
                  aptitude: {
                    type: 'object',
                    properties: {
                      question: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      correctIndex: { type: 'integer' }
                    },
                    required: ['question', 'options', 'correctIndex']
                  },
                  communication: {
                    type: 'object',
                    properties: { question: { type: 'string' }, tip: { type: 'string' } },
                    required: ['question', 'tip']
                  }
                },
                required: ['dsa', 'aptitude', 'communication']
              },
              roadmap: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    phase: { type: 'string' },
                    skill: { type: 'string' },
                    level: { type: 'string' },
                    milestone: { type: 'integer' },
                    tasks: { type: 'array', items: { type: 'string' } }
                  },
                  required: ['phase', 'skill', 'level', 'milestone', 'tasks']
                }
              },
              projects: { type: 'array', items: { type: 'string' } },
              internships: { type: 'array', items: { type: 'string' } },
              hrQuestions: { type: 'array', items: { type: 'string' } },
              quiz: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' }
                  },
                  required: ['question', 'options', 'correctIndex']
                }
              }
            },
            required: ['marketInsights', 'certifications', 'dailyChallenge', 'roadmap', 'projects', 'internships', 'hrQuestions', 'quiz']
          }
        }
      })

      const data = JSON.parse(response.text)

      const todayKey = new Date().toISOString().slice(0, 10)
      const dailyCacheKey = `smartjob_daily_${targetRole}_${todayKey}`
      const statusCacheKey = `${dailyCacheKey}_status`
      const certCacheKey = `smartjob_certs_${targetRole}`

      let daily = data.dailyChallenge
      const cachedDaily = localStorage.getItem(dailyCacheKey)
      if (cachedDaily) {
        daily = JSON.parse(cachedDaily)
      } else {
        localStorage.setItem(dailyCacheKey, JSON.stringify(daily))
      }

      const cachedStatus = localStorage.getItem(statusCacheKey)
      setDailyStatus(cachedStatus ? JSON.parse(cachedStatus) : { dsaDone: false, aptitudeAnswer: null, commDone: false })

      const cachedCerts = localStorage.getItem(certCacheKey)
      setCertStatus(cachedCerts ? JSON.parse(cachedCerts) : {})

      setReport({
        role: targetRole,
        ...data,
        dailyChallenge: daily,
        _dailyCacheKey: dailyCacheKey,
        _statusCacheKey: statusCacheKey,
        _certCacheKey: certCacheKey
      })
      setAnswers({})
      setSubmitted(false)
      setOpenSections({})
      setCompletedTasks({})
    } catch (err) {
      console.error(err)
      setError('Something went wrong generating your plan. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = () => runGenerate(role)
  const handleSuggestedClick = (r) => { setRole(r); runGenerate(r) }
  const handleReset = () => { setReport(null); setRole(''); setError(null) }
  const handleSelectAnswer = (qIndex, optionIndex) => { if (!submitted) setAnswers((p) => ({ ...p, [qIndex]: optionIndex })) }
  const handleRetakeQuiz = () => { setAnswers({}); setSubmitted(false) }
  const calculateScore = () => report ? report.quiz.reduce((s, q, i) => (answers[i] === q.correctIndex ? s + 1 : s), 0) : 0

  const listSections = report
    ? [
        {
          key: 'projects',
          label: 'Suggested Projects',
          color: 'text-violet-600',
          border: 'border-violet-600',
          wash: 'bg-violet-100/40 border-violet-200',
          count: report.projects.length,
          render: () => (
            <ul className="space-y-2.5 px-6 pb-6">
              {report.projects.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-ink-600 leading-relaxed animate-fade-up hover:translate-x-1 transition-transform" style={{ animationDelay: `${i * 70}ms` }}>
                  <span className="text-lg">{PROJECT_EMOJIS[i % PROJECT_EMOJIS.length]}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )
        },
        {
          key: 'internships',
          label: 'Internship Targets',
          color: 'text-emerald-600',
          border: 'border-emerald-600',
          wash: 'bg-emerald-100/40 border-emerald-200',
          count: report.internships.length,
          render: () => (
            <ul className="space-y-2.5 px-6 pb-6">
              {report.internships.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-ink-600 leading-relaxed animate-fade-up hover:translate-x-1 transition-transform" style={{ animationDelay: `${i * 70}ms` }}>
                  <span className="text-lg">{INTERNSHIP_EMOJIS[i % INTERNSHIP_EMOJIS.length]}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )
        },
        {
          key: 'hr',
          label: 'HR Questions to Prepare',
          color: 'text-amber-600',
          border: 'border-amber-600',
          wash: 'bg-amber-100/40 border-amber-200',
          count: report.hrQuestions.length,
          render: () => (
            <ul className="space-y-2.5 px-6 pb-6">
              {report.hrQuestions.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-ink-600 leading-relaxed">
                  <span className="text-lg">💬</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )
        }
      ]
    : []

  const milestoneGroups = report
    ? [1, 2, 3, 4]
        .map((m) => ({
          milestone: m,
          phases: report.roadmap.map((phase, i) => ({ ...phase, _idx: i })).filter((phase) => phase.milestone === m)
        }))
        .filter((group) => group.phases.length > 0)
    : []

  const totalTasks = report ? report.roadmap.reduce((s, p) => s + p.tasks.length, 0) : 0
  const doneTasksCount = report ? report.roadmap.reduce((s, p, i) => s + p.tasks.filter((_, ti) => completedTasks[`${i}-${ti}`]).length, 0) : 0
  const taskPct = totalTasks ? (doneTasksCount / totalTasks) * 100 : 0
  const certTotal = report ? report.certifications.length : 0
  const certDoneCount = report ? report.certifications.filter((c) => certStatus[c.name]).length : 0
  const certPct = certTotal ? (certDoneCount / certTotal) * 100 : 0
  const quizPct = report && submitted ? (calculateScore() / report.quiz.length) * 100 : 0
  const readinessScore = submitted ? Math.round(quizPct * 0.4 + taskPct * 0.4 + certPct * 0.2) : 0
  const readinessLevel =
    readinessScore >= 85 ? 'Highly Job-Ready 🏆' :
    readinessScore >= 65 ? 'Job Ready ✅' :
    readinessScore >= 40 ? 'Developing 📈' : 'Getting Started 🌱'

  // Welcome / name-entry gate
  if (!userName) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center px-6 relative overflow-hidden">
        <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-[-10%] left-[-8%] w-[28rem] h-[28rem] bg-indigo-200/40 rounded-full blur-3xl animate-drift"></div>
          <div className="absolute bottom-[-10%] right-[-8%] w-[28rem] h-[28rem] bg-emerald-200/40 rounded-full blur-3xl animate-drift" style={{ animationDelay: '4s' }}></div>
          <div className="absolute top-[30%] right-[10%] w-72 h-72 bg-rose-200/30 rounded-full blur-3xl animate-drift" style={{ animationDelay: '2s' }}></div>
        </div>

        <div className="max-w-md w-full text-center animate-scale-in">
          <div className="relative w-36 h-36 mx-auto mb-8">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500 via-violet-500 to-rose-500 opacity-30 blur-2xl animate-glow-pulse"></div>
            <div className="absolute inset-3 rounded-full border-2 border-dashed border-indigo-300 animate-orbit"></div>
            <div className="absolute inset-6 rounded-full bg-surface shadow-lg flex items-center justify-center">
              <span className="text-5xl animate-float-slow">🎯</span>
            </div>
          </div>

          <p className="font-mono text-xs tracking-[0.3em] text-indigo-600 uppercase mb-3">SmartJob</p>
          <h1 className="font-display text-3xl font-bold text-ink-900 mb-3">
            Welcome to your{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              career command center
            </span>
          </h1>
          <p className="text-sm text-ink-600 mb-8 max-w-sm mx-auto">
            AI-generated roadmaps, daily challenges, and readiness scoring — built for campus placements.
          </p>

          <div className="flex justify-center gap-3 mb-8 flex-wrap">
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700">📈 Market Insights</span>
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700">🗺️ AI Roadmap</span>
            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-rose-100 border border-rose-200 text-rose-700">🧠 Mock Quiz</span>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
              placeholder="Enter your name"
              className="w-full px-4 py-3 rounded-xl bg-surface-alt border border-border text-ink-900 placeholder-muted font-mono text-sm mb-4 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
            />
            <button
              onClick={handleStart}
              className="w-full px-6 py-3 rounded-xl font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition active:scale-95"
            >
              Get Started →
            </button>
            <p className="text-xs text-muted font-mono mt-3">No signup required — just your name.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-paper text-ink-900 selection:bg-indigo-600/20 relative overflow-x-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-5%] w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl animate-drift"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-96 h-96 bg-emerald-200/30 rounded-full blur-3xl animate-drift" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="max-w-3xl mx-auto px-6 pt-6 flex justify-end">
        <button
          onClick={() => { localStorage.removeItem('smartjob_name'); setUserName('') }}
          className="text-xs font-mono text-muted hover:text-rose-600 transition"
        >
          👤 {userName} · switch user
        </button>
      </div>

      {/* Hero */}
      <div className="max-w-3xl mx-auto px-6 pt-6 pb-10 text-center">
        <p className="font-mono text-xs tracking-[0.3em] text-emerald-600 uppercase mb-4">
          SmartJob · Career Prep Engine
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-600 bg-clip-text text-transparent">
          Plot your route to placement
        </h1>
        <p className="text-ink-600 max-w-lg mx-auto">
          Enter a target role. Get market insights, a milestone roadmap, daily challenges,
          certifications, project ideas, internship targets, interview prep, and a checkpoint quiz.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <input
            type="text"
            className="flex-1 px-4 py-3 rounded-xl bg-surface border border-border text-ink-900 placeholder-muted font-mono text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition"
            placeholder="e.g. Data Analyst, Backend Developer"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
          />
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="px-6 py-3 rounded-xl font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-surface-alt disabled:text-muted transition active:scale-95"
          >
            {loading ? (
              <span className="flex items-center gap-1">
                Plotting
                <span className="animate-pulse">.</span>
                <span className="animate-pulse" style={{ animationDelay: '150ms' }}>.</span>
                <span className="animate-pulse" style={{ animationDelay: '300ms' }}>.</span>
              </span>
            ) : (
              'Generate Plan'
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="text-xs font-mono text-muted self-center mr-1">Try:</span>
          {suggestedRoles.map((r) => (
            <button
              key={r}
              onClick={() => handleSuggestedClick(r)}
              disabled={loading}
              className="text-xs font-mono px-3 py-1.5 rounded-full border border-border bg-surface text-ink-600 hover:text-indigo-600 hover:border-indigo-600 transition disabled:opacity-40"
            >
              {r}
            </button>
          ))}
        </div>

        {error && <p className="text-rose-600 mt-4 text-sm">{error}</p>}
      </div>

      {/* Report */}
      {report && (
        <div className="max-w-3xl mx-auto px-6 pb-24">
          <div className="flex items-center justify-between mb-4 animate-fade-up">
            <h2 className="font-display text-2xl font-bold">
              Route to <span className="text-indigo-600">{report.role}</span>
            </h2>
            <button onClick={handleReset} className="text-sm text-ink-600 hover:text-emerald-600 font-mono transition">
              ← new role
            </button>
          </div>

          {/* Section nav */}
          <div className="flex flex-wrap gap-2 mb-8 sticky top-2 z-10 bg-paper/90 backdrop-blur-sm py-2 -mx-2 px-2 rounded-xl animate-fade-up">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => goToSection(item.key)}
                className="text-xs font-mono px-3 py-1.5 rounded-full border border-border bg-surface text-ink-600 hover:text-indigo-600 hover:border-indigo-600 transition flex items-center gap-1"
              >
                <span>{item.emoji}</span>{item.label}
              </button>
            ))}
          </div>

          {/* Market insights */}
          <div className="bg-surface border border-border rounded-2xl p-6 mb-2 animate-fade-up card-hover">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-5">
              <div>
                <p className="font-mono text-[10px] text-muted uppercase tracking-wide mb-1">Market Demand</p>
                <p className="font-display text-lg font-semibold text-emerald-600">{report.marketInsights.demand}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] text-muted uppercase tracking-wide mb-1">Fresher Salary</p>
                <p className="font-display text-lg font-semibold text-indigo-600">{report.marketInsights.salaryFresher}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] text-muted uppercase tracking-wide mb-1">Experienced Salary</p>
                <p className="font-display text-lg font-semibold text-indigo-600">{report.marketInsights.salaryExperienced}</p>
              </div>
            </div>
            <p className="font-mono text-[10px] text-muted uppercase tracking-wide mb-3">Top Hiring Companies</p>
            <div className="flex flex-wrap gap-2.5">
              {report.marketInsights.topCompanies.map((c, i) => (
                <span
                  key={i}
                  className="text-sm font-semibold font-display px-4 py-2 rounded-xl bg-surface-alt border border-border-strong text-ink-900 hover:border-indigo-600 hover:text-indigo-600 transition"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted font-mono mb-10">*Estimates for guidance only — verify with current listings.</p>

          {/* Daily Challenge */}
          <div ref={(el) => (sectionRefs.current.daily = el)} className="bg-rose-100/40 border border-rose-200 rounded-2xl p-6 mb-10 animate-fade-up card-hover">
            <h3 className="font-display font-semibold text-rose-600 mb-1 flex items-center gap-2">🔥 Today's Daily Challenge</h3>
            <p className="text-xs font-mono text-muted mb-5">One DSA, one Aptitude, one Communication question — same set all day.</p>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-surface border border-border rounded-xl p-4 flex flex-col">
                <span className="text-2xl mb-2">💻</span>
                <p className="text-xs font-mono text-muted uppercase mb-1">DSA</p>
                <p className="text-sm text-ink-900 font-medium mb-3 flex-1">{report.dailyChallenge.dsa.question}</p>
                {dailyStatus.dsaDone ? (
                  <p className="text-xs text-rose-700 bg-rose-100 rounded-lg p-2">💡 {report.dailyChallenge.dsa.hint}</p>
                ) : (
                  <button onClick={() => toggleDaily('dsaDone', true)} className="text-xs font-semibold text-rose-600 hover:text-rose-700 self-start">
                    Reveal hint & mark done →
                  </button>
                )}
              </div>

              <div className="bg-surface border border-border rounded-xl p-4 flex flex-col">
                <span className="text-2xl mb-2">🧮</span>
                <p className="text-xs font-mono text-muted uppercase mb-1">Aptitude</p>
                <p className="text-sm text-ink-900 font-medium mb-3">{report.dailyChallenge.aptitude.question}</p>
                <div className="space-y-1.5">
                  {report.dailyChallenge.aptitude.options.map((opt, oi) => {
                    const picked = dailyStatus.aptitudeAnswer === oi
                    const correct = oi === report.dailyChallenge.aptitude.correctIndex
                    let style = 'bg-surface-alt border-border'
                    if (dailyStatus.aptitudeAnswer !== null) {
                      if (correct) style = 'bg-emerald-100 border-emerald-600'
                      else if (picked) style = 'bg-rose-100 border-rose-600'
                    }
                    return (
                      <button
                        key={oi}
                        disabled={dailyStatus.aptitudeAnswer !== null}
                        onClick={() => toggleDaily('aptitudeAnswer', oi)}
                        className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg border transition ${style}`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="bg-surface border border-border rounded-xl p-4 flex flex-col">
                <span className="text-2xl mb-2">🗣️</span>
                <p className="text-xs font-mono text-muted uppercase mb-1">Communication</p>
                <p className="text-sm text-ink-900 font-medium mb-3 flex-1">{report.dailyChallenge.communication.question}</p>
                {dailyStatus.commDone ? (
                  <p className="text-xs text-rose-700 bg-rose-100 rounded-lg p-2">💡 {report.dailyChallenge.communication.tip}</p>
                ) : (
                  <button onClick={() => toggleDaily('commDone', true)} className="text-xs font-semibold text-rose-600 hover:text-rose-700 self-start">
                    Reveal tip & mark done →
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Milestone roadmap */}
          <div ref={(el) => (sectionRefs.current.roadmap = el)} className="relative border-l-2 border-border ml-4 pl-10 space-y-8 mb-4">
            {milestoneGroups.map((group, gi) => {
              const total = group.phases.reduce((sum, p) => sum + p.tasks.length, 0)
              const completed = group.phases.reduce((sum, p) => sum + p.tasks.filter((_, ti) => completedTasks[`${p._idx}-${ti}`]).length, 0)
              const pct = total ? Math.round((completed / total) * 100) : 0
              const meta = MILESTONE_META[group.milestone] || MILESTONE_META[1]

              return (
                <div key={group.milestone} className="relative animate-fade-up" style={{ animationDelay: `${gi * 100}ms` }}>
                  <span className={`absolute -left-[49px] top-0 w-8 h-8 rounded-full bg-surface border-2 ${meta.border} flex items-center justify-center text-[10px] font-mono ${meta.text}`}>
                    {gi + 1}
                  </span>
                  <div className={`${meta.wash} border rounded-2xl p-6 card-hover`}>
                    <div className="flex items-center justify-between mb-2 gap-3 flex-wrap">
                      <h3 className={`font-display font-bold text-lg ${meta.text}`}>Milestone {gi + 1}: {meta.title}</h3>
                      <span className="text-xs font-mono text-muted whitespace-nowrap">{completed}/{total} tasks · {pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-alt overflow-hidden mb-6">
                      <div className={`h-full rounded-full progress-bar-fill ${meta.bar}`} style={{ width: `${pct}%` }}></div>
                    </div>

                    <div className="space-y-5">
                      {group.phases.map((phase) => (
                        <div key={phase._idx} className="bg-surface border border-border rounded-xl p-4">
                          <div className="flex flex-wrap items-center gap-3 mb-3">
                            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-surface-alt border border-border text-ink-600">{phase.phase}</span>
                            <h4 className="font-display font-semibold text-ink-900">{phase.skill}</h4>
                            <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${levelStyles[phase.level] || levelStyles.Beginner}`}>{phase.level}</span>
                          </div>
                          <ul className="space-y-2">
                            {phase.tasks.map((t, ti) => {
                              const key = `${phase._idx}-${ti}`
                              const done = !!completedTasks[key]
                              return (
                                <li key={ti}>
                                  <button onClick={() => toggleTask(key)} className="flex items-start gap-2.5 text-sm text-left w-full group">
                                    <span className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition ${done ? `${meta.bar} ${meta.border}` : 'border-border-strong group-hover:border-border-strong'}`}>
                                      {done && <span className="text-white text-[10px] leading-none">✓</span>}
                                    </span>
                                    <span className={done ? 'text-muted line-through' : 'text-ink-600'}>{t}</span>
                                  </button>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Skill Progress Dashboard */}
          <div ref={(el) => (sectionRefs.current.skills = el)} className="bg-indigo-100/50 border border-indigo-200 rounded-2xl p-6 mb-4 animate-fade-up card-hover">
            <h3 className="font-display font-semibold text-indigo-600 mb-4 flex items-center gap-2">📊 Skill Progress Dashboard</h3>
            <div className="space-y-4">
              {report.roadmap.map((phase, i) => {
                const done = phase.tasks.filter((_, ti) => completedTasks[`${i}-${ti}`]).length
                const pct = Math.round((done / phase.tasks.length) * 100)
                return (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-ink-900">{phase.skill}</span>
                      <span className="font-mono text-xs text-muted">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface overflow-hidden">
                      <div className="h-full rounded-full progress-bar-fill bg-indigo-600" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Certifications */}
          <div ref={(el) => (sectionRefs.current.certifications = el)} className="bg-amber-100/50 border border-amber-200 rounded-2xl p-6 mb-4 animate-fade-up card-hover">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-amber-600 flex items-center gap-2">🎓 Certifications to Complete</h3>
              <span className="text-xs font-mono text-muted">{certDoneCount}/{certTotal} done</span>
            </div>
            <div className="h-2 rounded-full bg-surface overflow-hidden mb-5">
              <div className="h-full rounded-full progress-bar-fill bg-amber-600" style={{ width: `${certPct}%` }}></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {report.certifications.map((c, i) => {
                const done = !!certStatus[c.name]
                return (
                  <button
                    key={i}
                    onClick={() => toggleCert(c.name)}
                    className={`flex items-start gap-3 text-left p-3 rounded-xl border transition ${done ? 'bg-amber-100 border-amber-600' : 'bg-surface border-border hover:border-amber-600'}`}
                  >
                    <span className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${done ? 'bg-amber-600 border-amber-600' : 'border-border-strong'}`}>
                      {done && <span className="text-white text-[10px] leading-none">✓</span>}
                    </span>
                    <span>
                      <span className={`block text-sm font-semibold ${done ? 'text-amber-800 line-through' : 'text-ink-900'}`}>{c.name}</span>
                      <span className="block text-xs text-muted">{c.provider}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Collapsible sections */}
          <div className="space-y-3">
            {listSections.map((section) => {
              const isOpen = !!openSections[section.key]
              return (
                <div key={section.key} ref={(el) => (sectionRefs.current[section.key] = el)} className={`${section.wash} border rounded-2xl overflow-hidden card-hover`}>
                  <button onClick={() => toggleSection(section.key)} className="w-full flex items-center justify-between px-6 py-4 text-left">
                    <span className={`font-display font-semibold ${section.color}`}>
                      {section.label}
                      <span className="ml-2 text-xs font-mono text-muted">({section.count})</span>
                    </span>
                    <span className={`font-mono text-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                  <div className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">{section.render()}</div>
                  </div>
                </div>
              )
            })}

            {/* Quiz */}
            <div ref={(el) => (sectionRefs.current.quiz = el)} className="bg-rose-100/40 border border-rose-200 rounded-2xl overflow-hidden card-hover">
              <button onClick={() => toggleSection('quiz')} className="w-full flex items-center justify-between px-6 py-4 text-left">
                <span className="font-display font-semibold text-rose-600">
                  Checkpoint Quiz
                  <span className="ml-2 text-xs font-mono text-muted">({report.quiz.length})</span>
                </span>
                <span className={`font-mono text-muted transition-transform duration-300 ${openSections.quiz ? 'rotate-180' : ''}`}>▾</span>
              </button>
              <div className={`grid transition-all duration-300 ease-out ${openSections.quiz ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <div className="px-6 pb-6">
                    {submitted && (
                      <div className="flex justify-end mb-3">
                        <button onClick={handleRetakeQuiz} className="text-xs font-mono text-muted hover:text-rose-600 transition">retake ↻</button>
                      </div>
                    )}
                    {report.quiz.map((q, qIndex) => (
                      <div key={qIndex} className="mb-6 last:mb-0">
                        <p className="mb-3 font-medium text-ink-900">
                          <span className="font-mono text-muted mr-2">{qIndex + 1}.</span>
                          {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((option, oIndex) => {
                            const isSelected = answers[qIndex] === oIndex
                            const isCorrect = oIndex === q.correctIndex
                            let style = 'bg-surface border-border hover:border-border-strong hover:scale-[1.01]'
                            if (submitted) {
                              if (isCorrect) style = 'bg-emerald-100 border-emerald-600 text-emerald-800'
                              else if (isSelected) style = 'bg-rose-100 border-rose-600 text-rose-700'
                            } else if (isSelected) {
                              style = 'bg-indigo-100 border-indigo-600'
                            }
                            return (
                              <button
                                key={oIndex}
                                onClick={() => handleSelectAnswer(qIndex, oIndex)}
                                className={`w-full text-left px-4 py-2.5 rounded-lg border font-mono text-sm transition ${style}`}
                              >
                                {option}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ))}

                    {!submitted ? (
                      <button
                        onClick={() => setSubmitted(true)}
                        className="mt-2 px-5 py-2.5 rounded-lg font-semibold bg-rose-600 text-white hover:opacity-90 transition active:scale-95"
                      >
                        Submit Quiz
                      </button>
                    ) : (
                      <div className="animate-scale-in mt-4 border border-border rounded-2xl p-5 bg-surface">
                        <div className="flex items-baseline gap-2 mb-4">
                          <span className="font-display text-3xl font-bold text-emerald-600">{calculateScore()}</span>
                          <span className="text-muted">/ {report.quiz.length} correct</span>
                        </div>
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-20 h-20 rounded-full border-4 border-indigo-600 flex items-center justify-center flex-shrink-0">
                            <span className="font-display text-xl font-bold text-indigo-600">{readinessScore}%</span>
                          </div>
                          <div>
                            <p className="text-xs font-mono text-muted uppercase mb-1">Placement Readiness</p>
                            <p className="font-display font-bold text-lg text-ink-900">{readinessLevel}</p>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-mono text-muted"><span>Quiz</span><span>{Math.round(quizPct)}%</span></div>
                          <div className="h-1.5 rounded-full bg-surface-alt overflow-hidden"><div className="h-full bg-rose-600 progress-bar-fill" style={{ width: `${quizPct}%` }}></div></div>
                          <div className="flex justify-between text-xs font-mono text-muted"><span>Tasks Completed</span><span>{Math.round(taskPct)}%</span></div>
                          <div className="h-1.5 rounded-full bg-surface-alt overflow-hidden"><div className="h-full bg-emerald-600 progress-bar-fill" style={{ width: `${taskPct}%` }}></div></div>
                          <div className="flex justify-between text-xs font-mono text-muted"><span>Certifications</span><span>{Math.round(certPct)}%</span></div>
                          <div className="h-1.5 rounded-full bg-surface-alt overflow-hidden"><div className="h-full bg-amber-600 progress-bar-fill" style={{ width: `${certPct}%` }}></div></div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prep Platforms */}
          <div ref={(el) => (sectionRefs.current.platforms = el)} className="mt-10 animate-fade-up">
            <h3 className="font-display text-xl font-bold text-ink-900 mb-4">Recommended Prep Platforms</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {PREP_PLATFORMS.map((p) => (
                <div key={p.name} className="bg-surface border border-border rounded-2xl p-5 card-hover flex flex-col">
                  <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                    <h4 className="font-display font-semibold text-ink-900">{p.name}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-alt border border-border text-indigo-600 whitespace-nowrap">{p.bestFor}</span>
                  </div>
                  <p className="text-sm text-ink-600 leading-relaxed mb-4 flex-1">{p.study}</p>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="self-start text-sm font-semibold text-indigo-600 hover:text-rose-600 transition">
                    Visit platform →
                  </a>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-xs font-mono text-muted mt-16">
            Powered by market-skill insights from the Tech Job Market Analytics Dashboard
          </p>
        </div>
      )}
    </div>
  )
}

export default App