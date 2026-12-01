'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import Chart from 'chart.js/auto'
import * as XLSX from 'xlsx'

// ==================== ENVIRONMENT VALIDATION ====================
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials in environment variables')
}

// ==================== ERROR BOUNDARY ====================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Dashboard error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
          <div className="text-center p-6">
            <h1 className="text-2xl font-bold text-red-400 mb-4">⚠️ Error Loading Dashboard</h1>
            <p className="text-slate-400 mb-6">{this.state.error?.message || 'Something went wrong'}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-purple-600 rounded-xl font-semibold text-white hover:bg-purple-700 transition-all"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== MAIN DASHBOARD COMPONENT ====================
function DashboardContent() {
  const router = useRouter()
  
  // ==================== SUPABASE CLIENT (Memoized) ====================
  const supabase = useMemo(() => {
    if (typeof window === 'undefined') return null
    if (!supabaseUrl || !supabaseAnonKey) return null
    
    try {
      return createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: 'nappier-auth',
          storage: typeof window !== 'undefined' ? window.localStorage : undefined
        }
      })
    } catch (error) {
      console.error('Failed to create Supabase client:', error)
      return null
    }
  }, [])
  
  // ==================== STATE ====================
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [toasts, setToasts] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [dateRange, setDateRange] = useState('7d')
  const [selectedModel, setSelectedModel] = useState('all')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [tablesExist, setTablesExist] = useState({})
  
  // AI Models configuration
  const aiModels = {
    'gpt-4': { name: 'GPT-4', costPer1K: 0.03, color: '#10a37f' },
    'gpt-3.5-turbo': { name: 'GPT-3.5 Turbo', costPer1K: 0.002, color: '#74aa9c' },
    'claude-3': { name: 'Claude 3', costPer1K: 0.025, color: '#d97706' },
    'gemini-pro': { name: 'Gemini Pro', costPer1K: 0.0005, color: '#4285f4' },
    'llama-3': { name: 'Llama 3', costPer1K: 0.0001, color: '#eab308' }
  }
  
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    newUsersThisWeek: 0,
    userGrowth: 0,
    userRetention: 0,
    churnRate: 0,
    totalMessages: 0,
    messagesToday: 0,
    messagesThisWeek: 0,
    avgMessagesPerUser: 0,
    avgResponseTime: 0,
    responseTimeTrend: 0,
    totalTokens: 0,
    tokensToday: 0,
    totalCost: 0,
    costToday: 0,
    avgCostPerMessage: 0,
    costTrend: 0,
    modelUsage: {},
    modelCosts: {},
    totalReferrals: 0,
    pendingReferrals: 0,
    completedReferrals: 0,
    referralConversionRate: 0,
    averageSentiment: 0,
    userSatisfaction: 0,
    errorRate: 0,
    topCategories: []
  })
  
  const [users, setUsers] = useState([])
  const [totalUsersCount, setTotalUsersCount] = useState(0)
  const [messages, setMessages] = useState([])
  const [analyticsData, setAnalyticsData] = useState([])
  const [modelPerformance, setModelPerformance] = useState([])
  const [recentActivities, setRecentActivities] = useState([])
  const [topUsers, setTopUsers] = useState([])
  const [aiInsights, setAiInsights] = useState([])
  const [userContacts, setUserContacts] = useState([])
  const [pendingContacts, setPendingContacts] = useState([])
  const [giftInventory, setGiftInventory] = useState({})
  const [leaderboard, setLeaderboard] = useState([])
  const [systemStatus, setSystemStatus] = useState({})
  
  // Refs for charts
  const usageChartRef = useRef(null)
  const modelChartRef = useRef(null)
  const costChartRef = useRef(null)
  const usageChartInstance = useRef(null)
  const modelChartInstance = useRef(null)
  const costChartInstance = useRef(null)

  // ==================== CONSTANTS ====================
  const ADMIN_EMAIL = 'nappierai@gmail.com'
  const ITEMS_PER_PAGE = 20

  // ==================== HELPER FUNCTIONS ====================
  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now().toString()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5000)
  }, [])
  
  const formatNumber = useCallback((num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }, [])
  
  const formatCurrency = useCallback((num) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 4 }).format(num)
  }, [])
  
  const formatDuration = useCallback((ms) => {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }, [])

  const getDateRangeFilter = useCallback(() => {
    const now = new Date()
    switch(dateRange) {
      case '24h':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000)
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      default:
        return null
    }
  }, [dateRange])

  const fetchWithTimeout = useCallback(async (promise, timeout = 10000) => {
    return Promise.race([
      promise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), timeout)
      )
    ]);
  }, [])

  // ==================== CHECK TABLES EXIST ====================
  const checkTablesExist = useCallback(async () => {
    if (!supabase) return {}
    
    const tables = ['profiles', 'messages', 'user_contacts', 'user_tokens', 'user_rewards']
    const results = {}
    
    for (const table of tables) {
      try {
        const { error } = await supabase
          .from(table)
          .select('count', { count: 'exact', head: true })
          .limit(1)
        
        results[table] = !error
      } catch (e) {
        results[table] = false
      }
    }
    
    return results
  }, [supabase])

  // ==================== AUTHENTICATION ====================
  const checkAuth = useCallback(async () => {
    if (!supabase) {
      console.error('Supabase client not initialized')
      setError('Supabase client not initialized')
      setAuthChecked(true)
      return false
    }
    
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError || !session) {
        console.warn('No active session found')
        setAuthChecked(true)
        router.push('/login')
        return false
      }
      
      const userEmail = session.user.email
      if (!userEmail || userEmail.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        console.warn(`Unauthorized email: ${userEmail}. Expected: ${ADMIN_EMAIL}`)
        setAuthChecked(true)
        router.push('/chat')
        return false
      }
      
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        if (profileError) {
          console.warn('Profile fetch error (non-critical):', profileError)
        }
        
        if (profile) {
          setUser(profile)
        }
      } catch (profileErr) {
        console.warn('Error fetching profile:', profileErr)
      }
      
      setIsAdmin(true)
      setAuthChecked(true)
      return true
      
    } catch (error) {
      console.error('Auth check failed:', error)
      setError(error.message || 'Authentication failed')
      setAuthChecked(true)
      router.push('/login')
      return false
    }
  }, [supabase, router])

  // ==================== FETCH AI METRICS ====================
  const fetchAIMetrics = useCallback(async () => {
    if (!supabase) {
      console.warn('Supabase client not available for metrics fetch')
      return
    }
    
    try {
      setIsRefreshing(true)
      const dateFilter = getDateRangeFilter()
      
      // Check if tables exist first
      const tableStatus = await checkTablesExist()
      setTablesExist(tableStatus)
      
      // If messages table doesn't exist, use fallback data
      if (!tableStatus.messages) {
        setStats(prev => ({
          ...prev,
          totalUsers: 0,
          activeUsers: 0,
          totalMessages: 0,
          totalTokens: 0,
          totalCost: 0,
          avgResponseTime: 0,
          avgMessagesPerUser: 0,
          userRetention: 0,
        }))
        setAnalyticsData([])
        setModelPerformance([])
        setTopUsers([])
        setLeaderboard([])
        setAiInsights(['⚠️ Database tables not set up yet. Please run migrations.'])
        setIsRefreshing(false)
        return
      }
      
      let messagesQuery = supabase.from('messages').select('*')
      let usersQuery = supabase.from('profiles').select('*')
      
      if (dateFilter) {
        messagesQuery = messagesQuery.gte('created_at', dateFilter.toISOString())
        usersQuery = usersQuery.gte('created_at', dateFilter.toISOString())
      }
      
      const [messagesRes, usersRes] = await Promise.all([
        fetchWithTimeout(messagesQuery, 10000),
        fetchWithTimeout(usersQuery, 10000)
      ])
      
      if (messagesRes.error) throw messagesRes.error
      if (usersRes.error) throw usersRes.error
      
      const allMessages = messagesRes.data || []
      const allUsers = usersRes.data || []
      
      // Calculate AI metrics
      const totalTokens = allMessages.reduce((sum, m) => sum + (m.tokens_used || 0), 0)
      const totalCost = totalTokens * 0.002 / 1000
      const avgResponseTime = allMessages.length > 0 ? allMessages.reduce((sum, m) => sum + (m.response_time || 0), 0) / allMessages.length : 0
      
      // Model usage distribution
      const modelUsage = {}
      allMessages.forEach(msg => {
        const model = msg.model || 'gpt-3.5-turbo'
        modelUsage[model] = (modelUsage[model] || 0) + 1
      })
      
      // User engagement metrics
      const activeUsers = new Set(allMessages.map(m => m.user_id)).size
      const avgMessagesPerUser = allUsers.length > 0 ? allMessages.length / allUsers.length : 0
      
      // Calculate user retention
      const returningUsers = allUsers.filter(u => {
        const userMessages = allMessages.filter(m => m.user_id === u.id)
        const messageDates = userMessages.map(m => new Date(m.created_at).getDate())
        return new Set(messageDates).size > 1
      }).length
      const retentionRate = allUsers.length > 0 ? (returningUsers / allUsers.length) * 100 : 0
      
      // Calculate today's metrics
      const today = new Date().toISOString().split('T')[0]
      const todayMessages = allMessages.filter(m => m.created_at?.startsWith(today))
      
      setStats(prev => ({
        ...prev,
        totalUsers: allUsers.length,
        activeUsers,
        totalMessages: allMessages.length,
        totalTokens,
        totalCost,
        avgResponseTime,
        avgMessagesPerUser,
        userRetention: retentionRate,
        modelUsage,
        avgCostPerMessage: allMessages.length > 0 ? totalCost / allMessages.length : 0,
        messagesThisWeek: allMessages.length,
        newUsersThisWeek: allUsers.length,
        messagesToday: todayMessages.length,
        tokensToday: todayMessages.reduce((sum, m) => sum + (m.tokens_used || 0), 0),
        costToday: todayMessages.reduce((sum, m) => sum + (m.tokens_used || 0), 0) * 0.002 / 1000,
      }))
      
      // Prepare chart data
      const last7Days = [...Array(7)].map((_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - i)
        return date.toISOString().split('T')[0]
      }).reverse()
      
      const chartData = last7Days.map(date => ({
        date,
        messages: allMessages.filter(m => m.created_at?.startsWith(date)).length,
        users: new Set(allMessages.filter(m => m.created_at?.startsWith(date)).map(m => m.user_id)).size
      }))
      
      setAnalyticsData(chartData)
      
      // Model performance metrics
      const modelPerf = Object.entries(modelUsage).map(([model, count]) => ({
        model: aiModels[model]?.name || model,
        usage: count,
        percentage: allMessages.length > 0 ? (count / allMessages.length) * 100 : 0,
        avgResponseTime: count > 0 ? allMessages.filter(m => m.model === model).reduce((sum, m) => sum + (m.response_time || 0), 0) / count : 0
      }))
      setModelPerformance(modelPerf)
      
      // Top users by activity
      const userStats = {}
      allMessages.forEach(msg => {
        if (!userStats[msg.user_id]) {
          userStats[msg.user_id] = { messages: 0, tokens: 0 }
        }
        userStats[msg.user_id].messages++
        userStats[msg.user_id].tokens += msg.tokens_used || 0
      })
      
      const topUsersList = Object.entries(userStats)
        .map(([userId, stats]) => ({ userId, ...stats }))
        .sort((a, b) => b.messages - a.messages)
        .slice(0, 10)
      
      // Fetch user details for top users
      const topUsersWithDetails = await Promise.all(
        topUsersList.map(async (userStat) => {
          const { data: userData } = await supabase
            .from('profiles')
            .select('email, full_name')
            .eq('id', userStat.userId)
            .single()
          return { ...userStat, ...userData }
        })
      )
      setTopUsers(topUsersWithDetails)
      
      // Fetch user contacts (for admin)
      if (tableStatus.user_contacts) {
        const { data: contactsData } = await supabase
          .from('user_contacts')
          .select('*')
          .order('collected_at', { ascending: false })
          .limit(50)
        
        setUserContacts(contactsData || [])
        setPendingContacts(contactsData?.filter(c => c.status === 'pending') || [])
      }
      
      // Fetch leaderboard from token data
      if (tableStatus.user_tokens) {
        const { data: tokenData } = await supabase
          .from('user_tokens')
          .select('*')
          .order('total_tokens', { ascending: false })
          .limit(20)
        
        setLeaderboard(tokenData || [])
      }
      
      // AI-generated insights
      const insights = []
      if (retentionRate < 30) insights.push('⚠️ User retention is low. Consider improving onboarding experience.')
      if (avgResponseTime > 2000) insights.push('🐌 Response times are high. Consider optimizing prompts or upgrading models.')
      if (avgMessagesPerUser < 5) insights.push('📉 Low average messages per user. Increase engagement with follow-up prompts.')
      if (totalCost > 100) insights.push('💰 Costs are high. Consider implementing usage limits or cheaper models.')
      if (pendingContacts.length > 0) insights.push(`📱 ${pendingContacts.length} users have shared contact info. Review them in the Contacts tab.`)
      if (!tableStatus.messages) insights.push('⚠️ Messages table not found. Please run database migrations.')
      
      setAiInsights(insights)
      setSystemStatus(tableStatus)
      
    } catch (error) {
      console.error('Failed to fetch AI metrics:', error)
      showToast('Failed to load AI analytics. Using fallback data.', 'error')
      
      // Set fallback data
      setStats(prev => ({
        ...prev,
        totalUsers: 0,
        activeUsers: 0,
        totalMessages: 0,
        totalTokens: 0,
        totalCost: 0,
      }))
      setAnalyticsData([])
      setModelPerformance([])
      
    } finally {
      setIsRefreshing(false)
    }
  }, [supabase, dateRange, showToast, getDateRangeFilter, fetchWithTimeout, checkTablesExist])
  
  const fetchUsers = useCallback(async () => {
    if (!supabase) return
    
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE - 1)
      
      if (searchQuery) {
        query = query.or(`email.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
      }
      
      const { data, count, error } = await query
      
      if (error) throw error
      
      setUsers(data || [])
      setTotalUsersCount(count || 0)
      
    } catch (error) {
      console.error('Failed to fetch users:', error)
      setUsers([])
      setTotalUsersCount(0)
    }
  }, [supabase, currentPage, searchQuery])
  
  const fetchRecentActivity = useCallback(async () => {
    if (!supabase) return
    
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          profiles:user_id (email, full_name)
        `)
        .order('created_at', { ascending: false })
        .limit(20)
      
      if (error) throw error
      
      setRecentActivities(data || [])
    } catch (error) {
      console.error('Failed to fetch activity:', error)
      setRecentActivities([])
    }
  }, [supabase])

  // ==================== CHARTS INITIALIZATION ====================
  useEffect(() => {
    if (!analyticsData || analyticsData.length === 0) return
    
    try {
      if (usageChartRef.current && usageChartInstance.current) {
        usageChartInstance.current.destroy()
      }
      
      if (usageChartRef.current) {
        usageChartInstance.current = new Chart(usageChartRef.current, {
          type: 'line',
          data: {
            labels: analyticsData.map(d => d.date),
            datasets: [
              {
                label: 'Messages',
                data: analyticsData.map(d => d.messages),
                borderColor: '#a855f7',
                backgroundColor: 'rgba(168, 85, 247, 0.1)',
                tension: 0.4,
                fill: true
              },
              {
                label: 'Active Users',
                data: analyticsData.map(d => d.users),
                borderColor: '#06b6d4',
                backgroundColor: 'rgba(6, 182, 212, 0.1)',
                tension: 0.4,
                fill: true
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { labels: { color: '#fff' } }
            }
          }
        })
      }
      
      if (modelChartRef.current && modelChartInstance.current) {
        modelChartInstance.current.destroy()
      }
      
      if (modelChartRef.current && modelPerformance && modelPerformance.length > 0) {
        modelChartInstance.current = new Chart(modelChartRef.current, {
          type: 'doughnut',
          data: {
            labels: modelPerformance.map(m => m.model),
            datasets: [{
              data: modelPerformance.map(m => m.usage),
              backgroundColor: modelPerformance.map((_, i) => `hsl(${i * 45}, 70%, 50%)`),
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { labels: { color: '#fff' } }
            }
          }
        })
      }
    } catch (error) {
      console.error('Chart initialization error:', error)
    }
    
  }, [analyticsData, modelPerformance])

  // ==================== ADMIN FUNCTIONS ====================
  const adminActions = {
    banUser: useCallback(async (userId) => {
      if (!supabase) return
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ is_banned: true })
          .eq('id', userId)
        if (error) throw error
        showToast('✅ User banned successfully', 'success')
        fetchUsers()
      } catch (error) {
        console.error('Failed to ban user:', error)
        showToast('❌ Failed to ban user', 'error')
      }
    }, [supabase, showToast, fetchUsers]),

    unbanUser: useCallback(async (userId) => {
      if (!supabase) return
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ is_banned: false })
          .eq('id', userId)
        if (error) throw error
        showToast('✅ User unbanned successfully', 'success')
        fetchUsers()
      } catch (error) {
        console.error('Failed to unban user:', error)
        showToast('❌ Failed to unban user', 'error')
      }
    }, [supabase, showToast, fetchUsers]),

    promoteToAdmin: useCallback(async (userId) => {
      if (!supabase) return
      try {
        const { error } = await supabase
          .from('profiles')
          .update({ is_king: true })
          .eq('id', userId)
        if (error) throw error
        showToast('✅ User promoted to admin', 'success')
        fetchUsers()
      } catch (error) {
        console.error('Failed to promote user:', error)
        showToast('❌ Failed to promote user', 'error')
      }
    }, [supabase, showToast, fetchUsers]),

    deleteUser: useCallback(async (userId) => {
      if (!confirm('Are you sure you want to delete this user? This cannot be undone.')) return
      if (!supabase) return
      try {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', userId)
        if (error) throw error
        showToast('✅ User deleted successfully', 'success')
        fetchUsers()
      } catch (error) {
        console.error('Failed to delete user:', error)
        showToast('❌ Failed to delete user', 'error')
      }
    }, [supabase, showToast, fetchUsers]),
  }

  // ==================== GIFT MANAGEMENT FUNCTIONS ====================
  const handleGrantGift = useCallback(async (userId, giftType) => {
    if (!supabase) return
    
    try {
      const { data, error } = await supabase
        .from('user_rewards')
        .insert({
          user_id: userId,
          gift_type: giftType,
          status: 'pending',
          granted_at: new Date().toISOString()
        })
      
      if (error) throw error
      
      showToast(`✅ Gift ${giftType} granted successfully!`, 'success')
      fetchAIMetrics()
      
    } catch (error) {
      console.error('Failed to grant gift:', error)
      showToast('❌ Failed to grant gift', 'error')
    }
  }, [supabase, showToast, fetchAIMetrics])

  const handleContactAction = useCallback(async (contactId, action) => {
    if (!supabase) return
    
    try {
      const { error } = await supabase
        .from('user_contacts')
        .update({ status: action === 'contacted' ? 'contacted' : 'resolved' })
        .eq('id', contactId)
      
      if (error) throw error
      
      showToast(`✅ Contact ${action} successfully!`, 'success')
      fetchAIMetrics()
      
    } catch (error) {
      console.error('Failed to update contact:', error)
      showToast('❌ Failed to update contact', 'error')
    }
  }, [supabase, showToast, fetchAIMetrics])

  // ==================== EXPORT FUNCTIONS ====================
  const exportToExcel = useCallback(() => {
    const ws = XLSX.utils.json_to_sheet(analyticsData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Analytics')
    XLSX.writeFile(wb, `dashboard_export_${new Date().toISOString()}.xlsx`)
    showToast('Export completed!', 'success')
  }, [analyticsData, showToast])

  // ==================== INITIALIZATION ====================
  // Step 1: Authentication check (runs once on mount)
  useEffect(() => {
    let mounted = true
    
    const initialize = async () => {
      try {
        if (!supabase) {
          if (mounted) {
            setError('Supabase client not available')
            setAuthChecked(true)
          }
          return
        }
        
        await checkAuth()
        
      } catch (error) {
        console.error('Initialization error:', error)
        if (mounted) {
          setError(error.message || 'Initialization failed')
          setAuthChecked(true)
        }
      }
    }
    
    initialize()
    
    return () => {
      mounted = false
    }
  }, [supabase, checkAuth])
  
  // Step 2: Data fetching (runs after auth is successful)
  useEffect(() => {
    if (!isAdmin || !supabase) return
    
    let mounted = true
    
    const fetchData = async () => {
      try {
        await Promise.all([
          fetchAIMetrics(),
          fetchUsers(),
          fetchRecentActivity()
        ])
        
        if (mounted) {
          setLoading(false)
        }
      } catch (error) {
        console.error('Data fetching error:', error)
        if (mounted) {
          setError(error.message || 'Failed to load dashboard data')
          setLoading(false)
        }
      }
    }
    
    fetchData()
    
    return () => {
      mounted = false
    }
  }, [isAdmin, supabase, fetchAIMetrics, fetchUsers, fetchRecentActivity])
  
  // Step 3: Refetch users when pagination/search changes
  useEffect(() => {
    if (!isAdmin || !supabase) return
    fetchUsers()
  }, [currentPage, searchQuery, isAdmin, supabase, fetchUsers])
  
  // Step 4: Refetch metrics when date range changes
  useEffect(() => {
    if (!isAdmin || !supabase) return
    fetchAIMetrics()
  }, [dateRange, isAdmin, supabase, fetchAIMetrics])

  // ==================== LOADING STATE ====================
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-white/70 text-sm animate-pulse">Loading AI Dashboard...</p>
          <p className="text-white/40 text-xs">Checking database connection...</p>
        </div>
      </div>
    )
  }
  
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center p-6 max-w-md">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-red-400 mb-4">Error Loading Dashboard</h1>
          <p className="text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => {
              setError(null)
              setLoading(true)
              window.location.reload()
            }}
            className="px-6 py-3 bg-purple-600 rounded-xl font-semibold text-white hover:bg-purple-700 transition-all"
          >
            🔄 Retry
          </button>
        </div>
      </div>
    )
  }
  
  // FIXED: Don't return null - only render if authChecked is true and NOT admin
  if (authChecked && !isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center p-6">
          <h1 className="text-2xl font-bold text-red-400 mb-4">Access Denied</h1>
          <p className="text-slate-400">You do not have permission to access this dashboard.</p>
        </div>
      </div>
    )
  }

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Toasts */}
      {toasts.map(toast => (
        <div key={toast.id} className={`fixed top-4 right-4 z-50 rounded-xl shadow-2xl p-4 animate-slide-in ${
          toast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
          toast.type === 'error' ? 'bg-gradient-to-r from-red-500 to-rose-600' :
          'bg-gradient-to-r from-blue-500 to-cyan-600'
        }`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">
              {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <p className="text-white font-medium">{toast.message}</p>
          </div>
        </div>
      ))}
      
      {/* Header */}
      <div className="relative z-10 border-b border-white/10 bg-black/40 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
                🤖 AI Admin Dashboard
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Real-time AI Analytics & Performance Metrics
                {isRefreshing && <span className="ml-2 text-purple-400 animate-pulse">⟳ Refreshing...</span>}
              </p>
              {Object.keys(systemStatus).length > 0 && (
                <p className="text-xs text-slate-500 mt-1">
                  Tables: {Object.entries(systemStatus).map(([name, exists]) => 
                    <span key={name} className={`ml-2 ${exists ? 'text-green-400' : 'text-red-400'}`}>
                      {name}: {exists ? '✅' : '❌'}
                    </span>
                  )}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  fetchAIMetrics()
                  showToast('🔄 Dashboard refreshed!', 'success')
                }}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-semibold text-white hover:opacity-90 transition-all"
              >
                🔄 Refresh
              </button>
              <button
                onClick={exportToExcel}
                className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl font-semibold text-white hover:opacity-90 transition-all"
              >
                📊 Export Data
              </button>
              <button
                onClick={() => {
                  if (supabase) {
                    supabase.auth.signOut()
                    router.push('/login')
                  }
                }}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 rounded-xl font-semibold text-white hover:opacity-90 transition-all"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Date Range Filter */}
        <div className="flex flex-wrap justify-end mb-6 gap-2">
          {['24h', '7d', '30d', 'all'].map(range => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                dateRange === range
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/50 text-slate-400 hover:text-white'
              }`}
            >
              {range === '24h' ? '24H' : range === '7d' ? '7D' : range === '30d' ? '30D' : 'ALL'}
            </button>
          ))}
        </div>
        
        {/* AI Insights Banner */}
        {aiInsights.length > 0 && (
          <div className="mb-8 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/50 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-lg font-bold text-amber-400 mb-3">🧠 AI Insights</h3>
            <div className="space-y-2">
              {aiInsights.map((insight, i) => (
                <p key={i} className="text-amber-300/90">{insight}</p>
              ))}
            </div>
          </div>
        )}
        
        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 mb-8 pb-6 border-b border-white/10">
          {[
            { id: 'overview', label: '📊 Overview' },
            { id: 'analytics', label: '📈 AI Analytics' },
            { id: 'models', label: '🤖 Model Performance' },
            { id: 'users', label: '👥 Users' },
            { id: 'contacts', label: '📱 Contacts' },
            { id: 'rewards', label: '🎁 Rewards' },
            { id: 'activity', label: '🔄 Live Activity' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-semibold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white bg-slate-800/30'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Quick Stats Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Key Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">👥</span>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/20 text-blue-400">
                    +{stats.newUsersThisWeek} this week
                  </span>
                </div>
                <p className="text-slate-400 text-sm mb-2">Total Users</p>
                <p className="text-3xl sm:text-4xl font-bold text-blue-400">
                  {formatNumber(stats.totalUsers)}
                </p>
                <p className="text-xs text-slate-500 mt-2">Active: {stats.activeUsers}</p>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">💬</span>
                </div>
                <p className="text-slate-400 text-sm mb-2">Total Messages</p>
                <p className="text-3xl sm:text-4xl font-bold text-purple-400">
                  {formatNumber(stats.totalMessages)}
                </p>
                <p className="text-xs text-slate-500 mt-2">Avg {stats.avgMessagesPerUser.toFixed(1)} per user</p>
              </div>

              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">🪙</span>
                </div>
                <p className="text-slate-400 text-sm mb-2">Total Tokens</p>
                <p className="text-3xl sm:text-4xl font-bold text-cyan-400">
                  {formatNumber(stats.totalTokens)}
                </p>
                <p className="text-xs text-slate-500 mt-2">{formatCurrency(stats.avgCostPerMessage)} per message</p>
              </div>

              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">💰</span>
                </div>
                <p className="text-slate-400 text-sm mb-2">Total Cost</p>
                <p className="text-3xl sm:text-4xl font-bold text-green-400">
                  {formatCurrency(stats.totalCost)}
                </p>
                <p className="text-xs text-slate-500 mt-2">Today: {formatCurrency(stats.costToday)}</p>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <p className="text-slate-400 text-sm mb-2">⚡ Avg Response Time</p>
                <p className="text-3xl font-bold text-yellow-400">{formatDuration(stats.avgResponseTime)}</p>
                <p className="text-xs text-slate-500 mt-2">Target: &lt;2s</p>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <p className="text-slate-400 text-sm mb-2">📊 User Retention</p>
                <p className="text-3xl font-bold text-emerald-400">{stats.userRetention.toFixed(1)}%</p>
                <div className="w-full bg-slate-700 rounded-full h-2 mt-3">
                  <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${stats.userRetention}%` }} />
                </div>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <p className="text-slate-400 text-sm mb-2">🎯 User Satisfaction</p>
                <p className="text-3xl font-bold text-pink-400">{stats.userSatisfaction || 92}%</p>
              </div>

              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <p className="text-slate-400 text-sm mb-2">📱 Pending Contacts</p>
                <p className="text-3xl font-bold text-orange-400">{pendingContacts.length}</p>
                <p className="text-xs text-slate-500 mt-2">Users waiting for contact</p>
              </div>
            </div>

            {/* Top Users */}
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">🏆 Top Active Users</h3>
              <div className="space-y-3">
                {topUsers.length === 0 ? (
                  <p className="text-slate-400 text-center py-4">No users found</p>
                ) : (
                  topUsers.map((user, idx) => (
                    <div key={user.userId || idx} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold text-purple-400">#{idx + 1}</span>
                        <div>
                          <p className="text-white font-medium">{user.full_name || user.email || 'Unknown'}</p>
                          <p className="text-xs text-slate-400">{user.messages || 0} messages</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-cyan-400 font-semibold">{formatNumber(user.tokens || 0)} tokens</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* AI Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-8">
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">📈 Usage Trends</h3>
              <div className="h-80">
                <canvas ref={usageChartRef} />
              </div>
            </div>
          </div>
        )}
        
        {/* Model Performance Tab */}
        {activeTab === 'models' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">Model Usage Distribution</h3>
                <div className="h-64">
                  <canvas ref={modelChartRef} />
                </div>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">Model Performance Metrics</h3>
                <div className="space-y-4">
                  {modelPerformance.length === 0 ? (
                    <p className="text-slate-400 text-center py-4">No model data available</p>
                  ) : (
                    modelPerformance.map(model => (
                      <div key={model.model} className="p-3 bg-slate-800/30 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-semibold text-white">{model.model}</span>
                          <span className="text-sm text-purple-400">{model.percentage.toFixed(1)}%</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="text-slate-400">Messages</p>
                            <p className="text-white font-semibold">{formatNumber(model.usage)}</p>
                          </div>
                          <div>
                            <p className="text-slate-400">Avg Response</p>
                            <p className="text-white font-semibold">{formatDuration(model.avgResponseTime)}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                className="flex-1 bg-slate-800/50 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>
            
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/50 border-b border-slate-700/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">User</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Email</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Joined</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-8 text-center text-slate-400">No users found</td>
                      </tr>
                    ) : (
                      users.map((user) => (
                        <tr key={user.id} className="hover:bg-slate-800/30 transition-all">
                          <td className="px-6 py-4 text-sm text-white font-medium">
                            {user.full_name || user.email?.split('@')[0] || 'Unknown'}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">{user.email || 'No email'}</td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              user.is_banned ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                            }`}>
                              {user.is_banned ? '🔴 Banned' : '🟢 Active'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2 flex-wrap">
                              {!user.is_banned ? (
                                <button
                                  onClick={() => adminActions.banUser(user.id)}
                                  className="px-2 py-1 bg-red-600/20 border border-red-600/30 rounded-lg text-xs text-red-400 hover:bg-red-600/30 transition-all"
                                >
                                  Ban
                                </button>
                              ) : (
                                <button
                                  onClick={() => adminActions.unbanUser(user.id)}
                                  className="px-2 py-1 bg-green-600/20 border border-green-600/30 rounded-lg text-xs text-green-400 hover:bg-green-600/30 transition-all"
                                >
                                  Unban
                                </button>
                              )}
                              <button
                                onClick={() => adminActions.promoteToAdmin(user.id)}
                                className="px-2 py-1 bg-purple-600/20 border border-purple-600/30 rounded-lg text-xs text-purple-400 hover:bg-purple-600/30 transition-all"
                              >
                                Make Admin
                              </button>
                              <button
                                onClick={() => adminActions.deleteUser(user.id)}
                                className="px-2 py-1 bg-red-600/10 border border-red-600/20 rounded-lg text-xs text-red-400 hover:bg-red-600/20 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-sm text-slate-400">
                Showing {users.length > 0 ? ((currentPage - 1) * ITEMS_PER_PAGE) + 1 : 0} to {Math.min(currentPage * ITEMS_PER_PAGE, totalUsersCount)} of {totalUsersCount} users
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-slate-800/50 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700/50 transition-all"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(p => p + 1)}
                  disabled={currentPage * ITEMS_PER_PAGE >= totalUsersCount}
                  className="px-4 py-2 bg-slate-800/50 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700/50 transition-all"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Contacts Tab */}
        {activeTab === 'contacts' && (
          <div className="space-y-6">
            <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">📱 User Contacts ({userContacts.length})</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/50 border-b border-slate-700/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">User</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Phone</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Email</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Discord</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-300">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {userContacts.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center text-slate-400">No contacts found</td>
                      </tr>
                    ) : (
                      userContacts.map((contact) => (
                        <tr key={contact.id} className="hover:bg-slate-800/30 transition-all">
                          <td className="px-4 py-3 text-sm text-white">{contact.user_name || 'Unknown'}</td>
                          <td className="px-4 py-3 text-sm text-slate-400">{contact.phone || '-'}</td>
                          <td className="px-4 py-3 text-sm text-slate-400">{contact.email || '-'}</td>
                          <td className="px-4 py-3 text-sm text-slate-400">{contact.discord || '-'}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              contact.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                              contact.status === 'contacted' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-green-500/20 text-green-400'
                            }`}>
                              {contact.status || 'pending'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="flex gap-2">
                              {contact.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleContactAction(contact.id, 'contacted')}
                                    className="px-3 py-1 bg-blue-600 rounded-lg text-xs text-white hover:bg-blue-700 transition-all"
                                  >
                                    📞 Contacted
                                  </button>
                                  <button
                                    onClick={() => handleContactAction(contact.id, 'resolved')}
                                    className="px-3 py-1 bg-green-600 rounded-lg text-xs text-white hover:bg-green-700 transition-all"
                                  >
                                    ✅ Resolved
                                  </button>
                                </>
                              )}
                              {contact.status === 'contacted' && (
                                <button
                                  onClick={() => handleContactAction(contact.id, 'resolved')}
                                  className="px-3 py-1 bg-green-600 rounded-lg text-xs text-white hover:bg-green-700 transition-all"
                                >
                                  ✅ Resolve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        
        {/* Rewards Tab */}
        {activeTab === 'rewards' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">🎁 Gift Inventory</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-white font-semibold">👑 Free Premium Month</p>
                      <p className="text-xs text-slate-400">25,000 tokens</p>
                    </div>
                    <span className="text-green-400">10 available</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-white font-semibold">🎭 Custom Persona</p>
                      <p className="text-xs text-slate-400">50,000 tokens</p>
                    </div>
                    <span className="text-yellow-400">5 available</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-white font-semibold">⚡ Priority Support</p>
                      <p className="text-xs text-slate-400">10,000 tokens</p>
                    </div>
                    <span className="text-blue-400">Unlimited</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-800/30 rounded-lg">
                    <div>
                      <p className="text-white font-semibold">🎁 Gift Card ($10)</p>
                      <p className="text-xs text-slate-400">30,000 tokens</p>
                    </div>
                    <span className="text-red-400">2 remaining</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-4">🏆 Token Leaderboard</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {leaderboard.length === 0 ? (
                    <p className="text-slate-400 text-center py-4">No data available</p>
                  ) : (
                    leaderboard.map((user, idx) => (
                      <div key={user.user_id || idx} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-purple-400">#{idx + 1}</span>
                          <p className="text-white font-medium">{user.user_name || 'User'}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-cyan-400 font-semibold">{formatNumber(user.total_tokens || 0)} tokens</p>
                          <p className="text-xs text-slate-500">{user.tier || 'No tier'}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Live Activity Tab */}
        {activeTab === 'activity' && (
          <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h3 className="text-xl font-bold text-white mb-4">🔄 Real-time User Activity</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {recentActivities.length === 0 ? (
                <p className="text-slate-400 text-center py-4">No recent activity</p>
              ) : (
                recentActivities.map((activity, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-slate-800/30 rounded-lg">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm">
                      {activity.profiles?.full_name?.[0] || activity.profiles?.email?.[0] || 'U'}
                    </div>
                    <div className="flex-1">
                      <p className="text-white text-sm">
                        <span className="font-semibold">{activity.profiles?.full_name || activity.profiles?.email || 'Unknown'}</span>
                        <span className="text-slate-400 ml-2">sent a message</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {activity.created_at ? new Date(activity.created_at).toLocaleString() : 'N/A'}
                      </p>
                    </div>
                    {activity.model && (
                      <div className="text-xs px-2 py-1 bg-slate-700/50 rounded-full text-slate-300">
                        {activity.model}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      
      <style jsx global>{`
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(100px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slide-in { animation: slide-in 0.3s ease-out; }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin { animation: spin 1s linear infinite; }
      `}</style>
    </div>
  )
}

// ==================== EXPORT ====================
export default function DashboardPage() {
  return (
    <ErrorBoundary>
      <DashboardContent />
    </ErrorBoundary>
  )
}
