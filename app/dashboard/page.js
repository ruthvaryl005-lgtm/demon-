  const fetchAIMetrics = useCallback(async () => {
    setIsRefreshing(true)
    try {
    const { data: usersData, error: usersError } = await supabase
      .from('profiles')
      .select('*', { count: 'exact' })

    const { data: messagesData, error: messagesError } = await supabase
      .from('messages')
      .select('*')

    const totalUsers = usersData?.length || 0
    const totalMessages = messagesData?.length || 0

    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const newUsersToday = usersData?.filter(u => new Date(u.created_at) >= oneDayAgo).length || 0
    const newUsersThisWeek = usersData?.filter(u => new Date(u.created_at) >= oneWeekAgo).length || 0
    const messagesToday = messagesData?.filter(m => new Date(m.created_at) >= oneDayAgo).length || 0
    const messagesThisWeek = messagesData?.filter(m => new Date(m.created_at) >= oneWeekAgo).length || 0

    setStats(prev => ({
      ...prev,
      totalUsers,
      activeUsers: Math.floor(totalUsers * 0.7),
      newUsersToday,
      newUsersThisWeek,
      totalMessages,
      messagesToday,
      messagesThisWeek,
      avgMessagesPerUser: totalUsers ? (totalMessages / totalUsers).toFixed(1) : 0,
      avgResponseTime: 450,
      totalTokens: totalMessages * 350,
      tokensToday: messagesToday * 350,
      totalCost: (totalMessages * 350 * 0.002) / 1000,
      costToday: (messagesToday * 350 * 0.002) / 1000
    }))

    setUsers(usersData || [])
    setTotalUsersCount(totalUsers)
    setMessages(messagesData || [])

  } catch (error) {
    console.error('Failed to fetch AI metrics:', error)
    showToast('Failed to load dashboard metrics', 'error')
  } finally {
    setIsRefreshing(false)
  }
}, [supabase, getDateRangeFilter, checkTablesExist, showToast]))

  // ==================== INITIALIZATION EFFECT ====================
  useEffect(() => {
    let isMounted = true

    const init = async () => {
      const authorized = await checkAuth()
      if (authorized && isMounted) {
        await fetchAIMetrics()
      }
    }

    init()

    return () => {
      isMounted = false
    }
  }, [checkAuth, fetchAIMetrics])

  // ==================== CHARTS EFFECT ====================
  useEffect(() => {
    if (!authChecked || !isAdmin) return

    // Initialize Usage Chart
    if (usageChartRef.current) {
      if (usageChartInstance.current) {
        usageChartInstance.current.destroy()
      }
      const ctx = usageChartRef.current.getContext('2d')
      usageChartInstance.current = new Chart(ctx, {
        type: 'line',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          datasets: [{
            label: 'Messages',
            data: [120, 250, 430, 310, 580, 690, 840],
            borderColor: '#ff2e63',
            backgroundColor: 'rgba(255, 46, 99, 0.1)',
            fill: true,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888' } },
            y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888' } }
          }
        }
      })
    }

    return () => {
      if (usageChartInstance.current) usageChartInstance.current.destroy()
      if (modelChartInstance.current) modelChartInstance.current.destroy()
      if (costChartInstance.current) costChartInstance.current.destroy()
    }
  }, [authChecked, isAdmin])

  // ==================== EXPORT DATA ====================
  const exportToExcel = () => {
    try {
      const ws = XLSX.utils.json_to_sheet(users)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Users')
      XLSX.writeFile(wb, 'nappier_users_export.xlsx')
      showToast('Users exported successfully!', 'success')
    } catch (err) {
      console.error('Export failed:', err)
      showToast('Failed to export data', 'error')
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#070707] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#ff2e63]"></div>
      </div>
    )
  }

  if (!isAdmin) return null

  return (
    <div className="min-h-screen bg-[#070707] text-[#e0e0e0] flex font-sans">
      {/* Toast Notifications */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`px-4 py-3 rounded-xl shadow-lg border text-sm flex items-center gap-3 ${
            t.type === 'error' ? 'bg-red-950/80 border-red-500/50 text-red-200' :
            t.type === 'success' ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200' :
            'bg-slate-900/90 border-slate-700 text-slate-200'
          }`}>
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#0f0f11] border-r border-white/10 flex flex-col">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-xl font-bold tracking-wider text-white flex items-center gap-2">
            <span>DEMON</span> <span className="text-[#ff2e63]">AI</span>
          </h1>
          <p className="text-xs text-slate-50oped mt-1">Admin Control Panel</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'users', label: 'User Management', icon: '👥' },
            { id: 'analytics', label: 'AI Analytics', icon: '📈' },
            { id: 'settings', label: 'System Settings', icon: '⚙️' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-[#ff2e63]/15 text-[#ff2e63] border border-[#ff2e63]/30 shadow-[0_0_15px_rgba(255,46,99,0.15)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-slate-500">
          <p>Developed by Nappier Girl</p>
          <p className="text-[#ff2e63] mt-0.5">v3.5.0 Production</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header Bar */}
        <header className="h-16 bg-[#0f0f11] border-b border-white/10 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-white capitalize">{activeTab}</h2>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={fetchAIMetrics}
              disabled={isRefreshing}
              className={`px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-medium hover:bg-white/10 transition-all flex items-center gap-2 ${
                isRefreshing ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <span className={isRefreshing ? 'animate-spin' : ''}>🔄</span>
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh Data'}</span>
            </button>
            <button
              onClick={exportToExcel}
              className="px-4 py-2 rounded-xl bg-[#ff2e63] text-xs font-semibold text-white hover:bg-[#ff2e63]/80 transition-all shadow-[0_0_15px_rgba(255,46,99,0.3)]"
            >
              Export Users (.xlsx)
            </button>
          </div>
        </header>

        {/* Dynamic Tab Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Metric Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Total Users', value: stats.totalUsers, change: `+${stats.newUsersToday} today`, icon: '👤' },
                  { label: 'Total Messages', value: stats.totalMessages, change: `+${stats.messagesToday} today`, icon: '💬' },
                  { label: 'Token Consumption', value: formatNumber(stats.totalTokens), change: 'Active Pool', icon: '⚡' },
                  { label: 'Estimated API Cost', value: formatCurrency(stats.totalCost), change: formatCurrency(stats.costToday) + ' today', icon: '💰' }
                ].map((stat, idx) => (
                  <div key={idx} className="bg-[#0f0f11] border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-2xl">{stat.icon}</span>
                      <span className="text-xs text-[#ff2e63] bg-[#ff2e63]/10 px-2 py-1 rounded-lg">{stat.change}</span>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
                    <p className="text-xs text-slate-400">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Main Chart Section */}
              <div className="bg-[#0f0f11] border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-semibold text-white">Message Volume Trend</h3>
                  <div className="flex gap-2">
                    {['24h', '7d', '30d'].map(range => (
                      <button
                        key={range}
                        onClick={() => setDateRange(range)}
                        className={`px-3 py-1.5 text-xs rounded-xl transition ${dateRange === range ? "bg-[#ff2e63] text-white font-medium" : "bg-white/5 text-slate-400 hover:text-white"}`}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
                  Interactive chart view rendering with {messages.length} total messages
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

// build refresh
