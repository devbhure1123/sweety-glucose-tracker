import './App.css';
import { useState, useEffect } from 'react'
import './App.css'



function Dashboard({ user, onLogout }) {
  const [toast, setToast] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState(null)

  function showToast(message, type = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const [active, setActive] = useState('Overview')
  const [profileUser, setProfileUser] = useState(user)
  const [profileName, setProfileName] = useState(profileUser.name || '')
  const [profileEmail, setProfileEmail] = useState(profileUser.email || '')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const [reminders, setReminders] = useState(localStorage.getItem('sweety_reminders') === 'true')
  const [reminderTime, setReminderTime] = useState(localStorage.getItem('sweety_reminder_time') || '08:00')
  const [theme, setTheme] = useState(localStorage.getItem('sweety_theme') || 'light')

  function savePreferences() {
    localStorage.setItem('sweety_reminders', String(reminders))
    localStorage.setItem('sweety_reminder_time', reminderTime)
    localStorage.setItem('sweety_theme', theme)
    showToast('Preferences saved successfully!')
  }

  function exportReadings() {
    const csv = ['Date,Time Slot,Glucose (mg/dL)', ...readings.map(r => `${r.date},${r.slot},${r.value}`)].join('\\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sweety-readings.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const initials = (profileUser.name || profileUser.email || 'U').trim().split(/\\s+/).map(v => v[0]).join('').slice(0, 2).toUpperCase()
  const [reportPeriod, setReportPeriod] = useState('mtd')
  const [reportDate, setReportDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [readingSearch, setReadingSearch] = useState('')
  const [readingPage, setReadingPage] = useState(1)
  const [readingSlotFilter, setReadingSlotFilter] = useState('all')
  const [readingStatusFilter, setReadingStatusFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [formDate, setFormDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [formSlot, setFormSlot] = useState('Morning (Fasting)')
  const [formValue, setFormValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [readings, setReadings] = useState([])
  const [loadingReadings, setLoadingReadings] = useState(true)
  const [readingError, setReadingError] = useState('')

  async function changePassword(e) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')
    if (newPassword.length < 8) return setPasswordError('New password must be at least 8 characters.')
    if (newPassword !== confirmPassword) return setPasswordError('New passwords do not match.')
    setPasswordSaving(true)
    try {
      const token = localStorage.getItem('sweety_token') || sessionStorage.getItem('sweety_token')
      const res = await fetch(`${API}/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword, newPassword })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Password change failed.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess('Password changed successfully.')
    } catch (err) {
      setPasswordError(err.message)
    } finally {
      setPasswordSaving(false)
    }
  }

  async function saveProfile(e) {
    e.preventDefault()
    setProfileError('')
    setProfileSuccess('')
    setProfileSaving(true)
    try {
      const token = localStorage.getItem('sweety_token') || sessionStorage.getItem('sweety_token')
      const res = await fetch(`${API}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: profileName.trim(), email: profileEmail.trim() })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Profile update failed.')
      const updated = data.user
      setProfileUser(updated)
      setProfileName(updated.name)
      setProfileEmail(updated.email)
      localStorage.setItem('sweety_user', JSON.stringify(updated))
      sessionStorage.setItem('sweety_user', JSON.stringify(updated))
      setProfileSuccess('Profile updated successfully.')
      showToast('Profile saved successfully!')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setProfileSaving(false)
    }
  }

  async function loadReadings() {
    try {
      const token = localStorage.getItem('sweety_token') || sessionStorage.getItem('sweety_token')
      const res = await fetch(`${API}/readings`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load readings.')
      setReadings(data)
    } catch (err) { setReadingError(err.message) }
    finally { setLoadingReadings(false) }
  }

  useEffect(() => {
    loadReadings()
  }, [])

  const today = new Date().toLocaleDateString('en-CA')
  const monthStart = today.slice(0, 7)
  const todayReadings = readings.filter(r => r.date.slice(0, 10) === today)
  const monthReadings = readings.filter(r => r.date.slice(0, 7) === monthStart)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const chartDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const dayReadings = readings.filter(r => r.date.slice(0, 10) === date)
    return { date, label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), value: dayReadings.length ? dayReadings.reduce((sum, r) => sum + r.value, 0) / dayReadings.length : null }
  })
  const chartLine = chartDays.map((d, i) => d.value === null ? null : `${i * 100},${180 - Math.min(250, d.value) / 250 * 180}`).filter(Boolean).join(' ')
  const chartArea = chartLine ? `0,180 ${chartLine} 600,180` : ''
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayDate = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  const yesterdayReadings = readings.filter(r => r.date.slice(0, 10) === yesterdayDate)
  const yesterdayAverage = yesterdayReadings.length ? yesterdayReadings.reduce((sum, r) => sum + r.value, 0) / yesterdayReadings.length : null
  const average = list => list.length ? (list.reduce((sum, r) => sum + r.value, 0) / list.length).toFixed(1) : '--'
  const averageChange = todayReadings.length && yesterdayAverage !== null
    ? ((average(todayReadings) - yesterdayAverage) / yesterdayAverage * 100).toFixed(1)
    : null
  const inRange = list => list.length ? Math.round(list.filter(r => r.value >= 70 && r.value <= 180).length / list.length * 100) : 0
  const selectedMonth = reportDate.slice(0, 7)
  const previousMonthDate = new Date(Number(selectedMonth.slice(0, 4)), Number(selectedMonth.slice(5, 7)) - 1, 0)
  const previousMonth = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, '0')}`
  const reportReadings = readings.filter(r => {
    const date = r.date.slice(0, 10)
    if (reportPeriod === 'day') return date === reportDate
    if (reportPeriod === 'mtd') return date >= `${selectedMonth}-01` && date <= reportDate
    if (reportPeriod === 'previous') return date.slice(0, 7) === previousMonth
    return false
  })
  const filteredReadings = [...readings].sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).filter(r => {
    const matchSearch = r.slot.toLowerCase().includes(readingSearch.toLowerCase()) || r.date.slice(0, 10).includes(readingSearch) || String(r.value).includes(readingSearch)
    const matchSlot = readingSlotFilter === 'all' || r.slot === readingSlotFilter
    const status = r.value < 70 ? 'low' : r.value > 180 ? 'high' : 'range'
    const matchStatus = readingStatusFilter === 'all' || status === readingStatusFilter
    return matchSearch && matchSlot && matchStatus
  })
  const readingsPerPage = 10
  const totalReadingPages = Math.max(1, Math.ceil(filteredReadings.length / readingsPerPage))
  const currentReadingPage = Math.min(readingPage, totalReadingPages)
  const paginatedReadings = filteredReadings.slice((currentReadingPage - 1) * readingsPerPage, currentReadingPage * readingsPerPage)
  const reportValues = reportReadings.map(r => r.value)
  const reportAverage = reportValues.length ? (reportValues.reduce((a, b) => a + b, 0) / reportValues.length).toFixed(1) : '--'
  const reportHighest = reportValues.length ? Math.max(...reportValues) : '--'
  const reportLowest = reportValues.length ? Math.min(...reportValues) : '--'

  async function downloadReport() {
    try {
      const { jsPDF } = await import('jspdf')
      const module = await import('jspdf-autotable')
      const autoTable = module.default
      const doc = new jsPDF()
      const rows = filteredReadings || readings
      const values = rows.map(r => Number(r.value)).filter(Number.isFinite)
      const avg = values.length ? Math.round(values.reduce((a,b) => a+b, 0) / values.length) : 0

      doc.setFontSize(20)
      doc.text('Sweety - Blood Glucose Report', 14, 20)
      doc.setFontSize(10)
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 28)
      doc.text(`Total: ${values.length} | Average: ${avg} mg/dL`, 14, 36)

      autoTable(doc, {
        startY: 43,
        head: [['Date', 'Time Slot', 'Glucose (mg/dL)', 'Status']],
        body: rows.map(r => [
          r.date || r.readingDate || '-',
          r.slot || r.timeSlot || '-',
          String(r.value ?? '-'),
          Number(r.value) < 70 ? 'Low' : Number(r.value) > 180 ? 'High' : 'In Range'
        ]),
        headStyles: { fillColor: [15, 118, 110] }
      })

      doc.save(`Sweety-Glucose-Report-${new Date().toISOString().slice(0,10)}.pdf`)
      showToast('PDF downloaded successfully')
    } catch (err) {
      console.error(err)
      showToast('PDF download failed')
    }
  }

  function exportReadingsCSV() {
    const headers = ['Date', 'Reading Slot', 'Glucose (mg/dL)', 'Status']
    const rows = filteredReadings.map(r => [
      r.date.slice(0, 10),
      r.slot,
      r.value,
      r.value < 70 ? 'Low' : r.value > 180 ? 'High' : 'In Range'
    ])
    const csv = [headers, ...rows].map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')
    ).join('\\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'sweety-glucose-readings.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  function deleteReading(id) {
    setConfirmDialog({
      message: 'Delete this glucose reading permanently?',
      onConfirm: () => { setConfirmDialog(null); performDelete(id) }
    })
  }

  function editReading(r) {
    setEditingId(r.id)
    setFormDate(r.date.slice(0, 10))
    setFormSlot(r.slot)
    setFormValue(String(r.value))
    setFormError('')
    setShowModal(true)
  }

  async function performDelete(id) {
    setDeletingId(id)
    try {
      const token = localStorage.getItem('sweety_token') || sessionStorage.getItem('sweety_token')
      const res = await fetch(`${API}/readings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Could not delete reading.')
      await loadReadings()
    } catch (err) {
      setReadingError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  async function saveReading(e) {
    e.preventDefault()
    setFormError('')
    if (!Number.isInteger(Number(formValue)) || Number(formValue) < 40 || Number(formValue) > 600) {
      setFormError('Glucose must be between 40 and 600 mg/dL.')
      return
    }
    setSaving(true)
    try {
      const token = localStorage.getItem('sweety_token') || sessionStorage.getItem('sweety_token')
      const res = await fetch(`${API}/readings${editingId ? `/${editingId}` : ''}`, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ date: formDate, slot: formSlot, value: Number(formValue) })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Could not save reading.')
      await loadReadings()
      setShowModal(false)
      setFormValue('')
      setEditingId(null)
    } catch (err) { setFormError(err.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon">✚</span> Sweety<span className="brand-dot">.</span></div>
        <p className="nav-label">MENU</p>
        {['Overview', 'My Readings', 'Reports', 'Profile', 'Settings'].map(item => (
          <button key={item} className={`nav-item ${active === item ? 'active' : ''}`} onClick={() => setActive(item)}>
            <span>{item === 'Overview' ? '▦' : item === 'My Readings' ? '◷' : item === 'Reports' ? '▤' : item === 'Profile' ? '◉' : '⚙'}</span>{item}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="help-card"><span>💙</span><strong>Stay on track!</strong><p>Small steps lead to healthier days.</p></div>
          <button className="sidebar-account-btn" onClick={() => setShowLogoutConfirm(true)} title="Logout">
            <span className="avatar">{initials}</span>
            <span className="account-info">
              <strong>{profileUser.name}</strong>
              <small>{profileUser.email}</small>
              <span className="account-action">Logout</span>
            </span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div><span className="breadcrumb">Pages / </span><strong>{active}</strong></div><div className="top-actions"><span className="date-chip">◷ &nbsp; {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span><button className="header-profile-btn" title="Open Profile" onClick={() => setActive("Profile")}><span className="avatar">{initials}</span><span className="header-profile-name">{profileUser.name.split(" ")[0]}</span></button></div></header>
        {active === 'Profile' && <section className="settings-page">
  <div className="welcome">
    <div><p className="eyebrow">ACCOUNT DETAILS</p><h1>My Profile</h1><p className="subheading">Manage your name and email address.</p></div>
  </div>
  <div className="settings-card password-settings-card">
    <h3>Profile Information</h3>
    <p>Update the personal details associated with your Sweety account.</p>
    <form className="password-change-form" onSubmit={saveProfile}>
      <label>Full Name<input type="text" autoComplete="name" minLength="2" maxLength="60" value={profileName} onChange={e => setProfileName(e.target.value)} required /></label>
      <label>Email Address<input type="email" autoComplete="email" value={profileEmail} onChange={e => setProfileEmail(e.target.value)} required /></label>
      {profileError && <div className="auth-error">{profileError}</div>}
      {profileSuccess && <div className="password-success">{profileSuccess}</div>}
      <button className="primary-btn" type="submit" disabled={profileSaving}>{profileSaving ? 'Saving…' : 'Save Profile'}</button>
    </form>
  </div>
</section>}
        {active === 'Settings' && <section className="settings-page">
  <div className="welcome">
    <div><p className="eyebrow">ACCOUNT SECURITY</p><h1>Settings</h1><p className="subheading">Manage your account password securely.</p></div>
  </div>
  <div className="settings-card password-settings-card">
    <h3>Change Password</h3>
    <p>Choose a strong password with at least 8 characters.</p>
    <form className="password-change-form" onSubmit={changePassword}>
      <label>Current Password<input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required /></label>
      <label>New Password<input type="password" autoComplete="new-password" minLength="8" value={newPassword} onChange={e => setNewPassword(e.target.value)} required /></label>
      <label>Confirm New Password<input type="password" autoComplete="new-password" minLength="8" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required /></label>
      {passwordError && <div className="auth-error">{passwordError}</div>}
      {passwordSuccess && <div className="password-success">{passwordSuccess}</div>}
      <button className="primary-btn" type="submit" disabled={passwordSaving}>{passwordSaving ? 'Updating…' : 'Update Password'}</button>
    </form>
  </div>
</section>}
{active === 'Overview' && <section className="welcome"><div><p className="eyebrow">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</p><h1>{greeting}, {profileUser.name.split(" ")[0]} <span>👋</span></h1><p className="subheading">Here's how your glucose health is looking today.</p></div><button className="primary-btn" onClick={() => setShowModal(true)}>＋ Add Reading</button></section>}


        {active === 'Reports' && <section className="reports-page">
          <div className="welcome"><div><p className="eyebrow">GLUCOSE INSIGHTS</p><h1>Health Reports</h1><p className="subheading">Understand your glucose patterns over time.</p></div>
            <div className="report-filters"><button className="primary-btn" onClick={downloadReport}>↓ Download PDF</button><select value={reportPeriod} onChange={e => setReportPeriod(e.target.value)}><option value="day">Daily</option><option value="mtd">Month-to-date</option><option value="previous">Previous Month</option></select><input type="date" value={reportDate} max={new Date().toLocaleDateString('en-CA')} onChange={e => setReportDate(e.target.value)}/></div>
          </div>
          <div className="stats-grid">
            <article className="stat-card"><div className="stat-top">Average Glucose <span className="stat-icon blue">⌁</span></div><div className="stat-value">{reportAverage} <small>mg/dL</small></div><div className="stat-foot muted">Across {reportReadings.length} readings</div></article>
            <article className="stat-card"><div className="stat-top">Highest Reading <span className="stat-icon orange">↑</span></div><div className="stat-value">{reportHighest} <small>mg/dL</small></div><div className="stat-foot muted">Peak recorded level</div></article>
            <article className="stat-card"><div className="stat-top">Lowest Reading <span className="stat-icon green">↓</span></div><div className="stat-value">{reportLowest} <small>mg/dL</small></div><div className="stat-foot muted">Lowest recorded level</div></article>
            <article className="stat-card"><div className="stat-top">In Target Range <span className="stat-icon purple">✓</span></div><div className="stat-value">{inRange(reportReadings)}<small>%</small></div><div className="stat-foot muted">70–180 mg/dL</div></article>
          </div>
          <section className="content-grid">
            <article className="panel"><div className="panel-heading"><div><h2>Reading History</h2><p>Glucose measurements for the selected period</p></div></div>
              <div className="table-wrap"><table><thead><tr><th>DATE</th><th>TIME SLOT</th><th>GLUCOSE</th><th>STATUS</th></tr></thead><tbody>{reportReadings.length ? reportReadings.map(r => <tr key={r.id}><td>{new Date(r.date).toLocaleDateString()}</td><td>{r.slot}</td><td><strong>{r.value}</strong> <small>mg/dL</small></td><td><span className="status">{r.value >= 70 && r.value <= 180 ? 'In Range' : 'Out of Range'}</span></td></tr>) : <tr><td colSpan="4">No readings for this period.</td></tr>}</tbody></table></div>
            </article>
            <article className="panel"><div className="panel-heading"><div><h2>By Reading Slot</h2><p>Average glucose for each daily time</p></div></div>
              {['Morning (Fasting)','After Breakfast','After Lunch','After Dinner'].map(slot => { const list = reportReadings.filter(r => r.slot === slot); return <div className="report-slot" key={slot}><div><span>{slot}</span><strong>{average(list)} <small>mg/dL</small></strong></div><div className="progress"><span style={{width:list.length ? `${Math.min(100, Number(average(list)) / 250 * 100)}%` : '0%'}}/></div><small>{list.length} reading{list.length === 1 ? '' : 's'}</small></div> })}
            </article>
          </section>
        </section>}
        {active === 'My Readings' && <section className="readings-page">
          <div className="welcome">
            <div><p className="eyebrow">GLUCOSE HISTORY</p><h1>My Readings</h1><p className="subheading">Track, search and manage your glucose measurements.</p></div>
            <div className="reading-actions"><button className="secondary-btn" onClick={exportReadingsCSV}>↓ Export CSV</button><button className="primary-btn" onClick={() => { setEditingId(null); setFormDate(new Date().toLocaleDateString('en-CA')); setFormSlot('Morning (Fasting)'); setFormValue(''); setFormError(''); setShowModal(true) }}>＋ Add Reading</button></div>
          </div>
          <div className="readings-toolbar">
            <input type="search" placeholder="Search date, slot or glucose..." value={readingSearch} onChange={e => { setReadingSearch(e.target.value); setReadingPage(1) }} />
            <select value={readingSlotFilter} onChange={e => { setReadingSlotFilter(e.target.value); setReadingPage(1) }}><option value="all">All Slots</option>{['Morning (Fasting)','After Breakfast','After Lunch','After Dinner'].map(slot => <option key={slot}>{slot}</option>)}</select>
            <select value={readingStatusFilter} onChange={e => { setReadingStatusFilter(e.target.value); setReadingPage(1) }}><option value="all">All Status</option><option value="range">In Range</option><option value="low">Low</option><option value="high">High</option></select>
            <span>{filteredReadings.length} readings</span>
          </div>
          <section className="panel readings-panel">
            <div className="table-wrap"><table><thead><tr><th>DATE</th><th>TIME SLOT</th><th>GLUCOSE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
              {loadingReadings ? <tr><td colSpan="5">Loading readings...</td></tr> : readingError ? <tr><td colSpan="5">{readingError}</td></tr> : filteredReadings.length ? paginatedReadings.map(r => <tr key={r.id}><td>{new Date(r.date).toLocaleDateString()}</td><td>{r.slot}</td><td><strong>{r.value}</strong> <small>mg/dL</small></td><td><span className="status">{r.value < 70 ? 'Low' : r.value > 180 ? 'High' : 'In Range'}</span></td><td><button className="more-btn" onClick={() => editReading(r)}>Edit</button><button className="more-btn" disabled={deletingId === r.id} onClick={() => deleteReading(r.id)}>{deletingId === r.id ? 'Deleting...' : 'Delete'}</button></td></tr>) : <tr><td colSpan="5">No matching readings found.</td></tr>}
            </tbody></table></div>
          </section>
          <div className="reading-pagination">
            <span>Showing {filteredReadings.length ? (currentReadingPage - 1) * readingsPerPage + 1 : 0}–{Math.min(currentReadingPage * readingsPerPage, filteredReadings.length)} of {filteredReadings.length} readings</span>
            <div>
              <button disabled={currentReadingPage === 1} onClick={() => setReadingPage(p => Math.max(1, p - 1))}>← Previous</button>
              <strong>Page {currentReadingPage} of {totalReadingPages}</strong>
              <button disabled={currentReadingPage >= totalReadingPages} onClick={() => setReadingPage(p => Math.min(totalReadingPages, p + 1))}>Next →</button>
            </div>
          </div>
        </section>}
        {active === 'Overview' && <>
        <section className="stats-grid">
          <article className="stat-card"><div className="stat-top"><span>Today's Average</span><span className="stat-icon blue">⌁</span></div><div className="stat-value">{average(todayReadings)} <small>mg/dL</small></div><div className="stat-foot green">{averageChange !== null ? `${Number(averageChange) > 0 ? "↗" : "↘"} ${Math.abs(averageChange)}%` : "—"} <span>vs yesterday</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>Readings Today</span><span className="stat-icon purple">◷</span></div><div className="stat-value">{todayReadings.length} <small>/ 4</small></div><div className="stat-foot muted">{Math.max(0, 4 - todayReadings.length)} more readings to go</div><div className="progress"><span style={{width:`${Math.min(100, todayReadings.length * 25)}%`}} /></div></article>
          <article className="stat-card"><div className="stat-top"><span>Time in Range</span><span className="stat-icon green">✓</span></div><div className="stat-value">{inRange(readings)}<small>%</small></div><div className="stat-foot green">Great job! <span>Keep it up</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>Monthly Average</span><span className="stat-icon orange">⌁</span></div><div className="stat-value">{average(monthReadings)} <small>mg/dL</small></div><div className="stat-foot muted">{monthReadings.length ? "Based on " + monthReadings.length + " readings" : "No readings"} <span>this month</span></div></article>
        </section>

        <section className="content-grid">
          <article className="panel chart-panel"><div className="panel-heading"><div><h2>Glucose Overview</h2><p>Your glucose trends over the past 7 days</p></div><select defaultValue="7"><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div>
            <div className="chart-legend"><span><i className="legend-dot"/> Glucose level</span><span><i className="range-dot"/> Target range (70–180)</span></div>
            <div className="chart"><div className="y-labels"><span>200</span><span>150</span><span>100</span><span>50</span></div><div className="chart-area"><div className="target-band"/><div className="grid-line one"/><div className="grid-line two"/><div className="grid-line three"/><div className="grid-line four"/><svg viewBox="0 0 600 180" preserveAspectRatio="none"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4387f5" stopOpacity=".22"/><stop offset="100%" stopColor="#4387f5" stopOpacity="0"/></linearGradient></defs>{chartLine && <polygon points={chartArea} fill="url(#fill)"/>}{chartLine && <polyline points={chartLine} fill="none" stroke="#4387f5" strokeWidth="3" vectorEffect="non-scaling-stroke"/>}</svg><div className="x-labels">{chartDays.map(d => <span key={d.date}>{d.label}</span>)}</div>{!chartLine && <p className="chart-empty">No readings in the last 7 days. Add a reading to see your glucose trend.</p>}</div></div>
          </article>
          <article className="panel goal-panel"><div className="panel-heading"><div><h2>Daily Goal</h2><p>Keep your routine consistent</p></div><span className="goal-icon">🎯</span></div><div className="goal-ring" style={{background:`conic-gradient(#0F766E ${todayReadings.length * 25}%, #edf2fa 0)`}}><div><strong>{todayReadings.length} <small>/ 4</small></strong><span>Readings</span></div></div><h3>{todayReadings.length >= 4 ? 'Daily goal completed!' : todayReadings.length >= 2 ? 'You’re halfway there!' : 'Keep building your routine!'}</h3><p className="goal-desc">{Math.max(0, 4 - todayReadings.length)} readings remaining today. Keep your health record up to date.</p><button className="secondary-btn" onClick={() => setShowModal(true)}>Add next reading &nbsp; →</button></article>
        </section>

        <section className="panel readings-panel"><div className="panel-heading"><div><h2>Recent Readings</h2><p>Your latest blood glucose entries</p></div><button className="text-btn" onClick={() => setActive('My Readings')}>View all readings →</button></div><div className="table-wrap"><table><thead><tr><th>DATE & TIME</th><th>READING SLOT</th><th>GLUCOSE LEVEL</th><th>STATUS</th><th></th></tr></thead><tbody>{loadingReadings ? <tr><td colSpan="5">Loading readings…</td></tr> : readingError ? <tr><td colSpan="5">{readingError}</td></tr> : readings.length === 0 ? <tr><td colSpan="5">No readings yet. Add your first reading.</td></tr> : [...readings].sort((a,b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).map((r,i)=><tr key={r.id}><td>{new Date(r.date).toLocaleDateString()}</td><td><span className="slot-dot"/>{r.slot}</td><td><strong>{r.value}</strong> <small>mg/dL</small></td><td><span className="status">{r.value >= 70 && r.value <= 180 ? 'In Range' : 'Out of Range'}</span></td><td><button className="more-btn" onClick={() => editReading(r)}>Edit</button> <button className="more-btn" disabled={deletingId === r.id} onClick={() => deleteReading(r.id)}>{deletingId === r.id ? '…' : 'Delete'}</button></td></tr>)}</tbody></table></div></section>
        <footer>© 2026 Sweety Health Tracker <span>Made with care for your health 💙</span></footer>
        </>}
      </main>
      {confirmDialog && <div className="modal-backdrop" onClick={() => setConfirmDialog(null)}><div className="modal logout-confirm" onClick={e => e.stopPropagation()}><h2>Confirm Action</h2><p>{confirmDialog.message}</p><div className="modal-actions"><button className="secondary-btn" onClick={() => setConfirmDialog(null)}>Cancel</button><button className="primary-btn" onClick={confirmDialog.onConfirm}>Confirm Delete</button></div></div></div>}
      {showLogoutConfirm && <div className="modal-backdrop" onClick={() => setShowLogoutConfirm(false)}><div className="modal logout-confirm" onClick={e => e.stopPropagation()}><h2>Confirm Logout</h2><p>Are you sure you want to logout from Sweety?</p><div className="modal-actions"><button className="secondary-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button><button className="primary-btn" onClick={onLogout}>Confirm Logout</button></div></div></div>}
      {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}><form className="modal" onSubmit={saveReading} onClick={e => e.stopPropagation()}><button type="button" className="close-btn" onClick={() => setShowModal(false)}>×</button><h2>{editingId ? 'Edit Glucose Reading' : 'Add Glucose Reading'}</h2><p>Record your blood glucose level</p>{formError && <div className="auth-error">{formError}</div>}<label>Date<input type="date" value={formDate} max={new Date().toLocaleDateString('en-CA')} onChange={e => setFormDate(e.target.value)} required/></label><label>Reading Slot<select value={formSlot} onChange={e => setFormSlot(e.target.value)}><option>Morning (Fasting)</option><option>After Breakfast</option><option>After Lunch</option><option>After Dinner</option></select></label><label>Glucose Level (mg/dL)<input type="number" value={formValue} onChange={e => setFormValue(e.target.value)} placeholder="e.g. 110" min="40" max="600" step="1" required/></label><button className="primary-btn full-btn" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Update Reading' : 'Save Reading'}</button></form></div>}
    </div>
  )
}


const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function Auth({ onLogin }) {
  const [mode, setMode] = useState(location.pathname === '/reset-password' ? 'reset' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [otp, setOtp] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please enter a valid email address.')
    if (mode === 'signup' && password !== confirm) return setError('Passwords do not match.')
    if (password && password.length < 8) return setError('Password must be at least 8 characters.')
    if ((mode === 'verify' || mode === 'reset') && !/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP.')
    setLoading(true)
    try {
      const endpoint = mode === 'signup' ? 'signup' : mode === 'verify' ? 'verify-signup' : mode === 'forgot' ? 'forgot-password' : mode === 'reset' ? 'reset-password' : 'login'
      const body = mode === 'signup' ? { name, email, password } : mode === 'verify' ? { email, otp } : mode === 'forgot' ? { email } : mode === 'reset' ? { email, otp, password } : { email, password }
      const res = await fetch(`${API}/auth/${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Something went wrong.')
      if (mode === 'login' || mode === 'verify') {
        const storage = remember ? localStorage : sessionStorage
        storage.setItem('sweety_token', data.token)
        storage.setItem('sweety_user', JSON.stringify(data.user))
        onLogin(data.user)
      } else if (mode === 'signup') {
        setMode('verify')
        setMessage('OTP sent to your email. Verify your account.')
      } else if (mode === 'forgot') {
        setMode('reset')
        setMessage('If your account exists, reset OTP has been sent. Enter it below.')
      } else {
        setMessage('Password reset successful. Please login.')
        setMode('login')
      }
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  const titles = { login: 'Welcome back', signup: 'Create your account', verify: 'Verify your email', forgot: 'Reset your password', reset: 'Choose a new password' }
  const subtitles = { login: 'Track your glucose. Take control of your health.', signup: 'Start your personal glucose tracking journey.', verify: 'Enter the OTP sent to your email.', forgot: 'We’ll help you get back into your account.', reset: 'Enter your reset OTP and new password.' }

  return <div className="auth-screen">
    <div className="auth-glow glow-one"/><div className="auth-glow glow-two"/>
    <section className={`auth-card auth-${mode}`} key={mode}>
      <div className="auth-brand"><span>✚</span> Sweety<span className="brand-dot">.</span></div>
      <div className="auth-kicker">YOUR PERSONAL HEALTH COMPANION</div>
      <h1>{titles[mode]}</h1><p className="auth-subtitle">{subtitles[mode]}</p>
      {message && <div className="auth-message">{message}</div>}
      {error && <div className="auth-error">{error}</div>}
      <form onSubmit={submit} key={mode}>
        {mode === 'signup' && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" minLength="2" maxLength="60" required autoComplete="name"/></label>}
        {mode !== 'reset' && <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label>}
        {(mode === 'verify' || mode === 'reset') && <label>6-digit OTP<input inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="Enter email OTP" minLength="6" maxLength="6" required/></label>}
        {(mode === 'login' || mode === 'signup' || mode === 'reset') && <>
          <label>{mode === 'reset' ? 'New password' : 'Password'}<div className="password-wrap"><input type={showPass?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==='reset'?'New password':'Enter password'} minLength="8" maxLength="72" required autoComplete={mode==='login'?'current-password':'new-password'}/><button type="button" onClick={()=>setShowPass(!showPass)}>{showPass?'Hide':'Show'}</button></div></label>
          {mode === 'signup' && <label>Confirm password<input type={showPass?'text':'password'} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Re-enter password" required/></label>}
        </>}
        {mode === 'login' && <div className="auth-options"><label className="remember"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember me</label><button type="button" className="auth-link" onClick={()=>{setError('');setMessage('');setMode('forgot')}}>Forgot password?</button></div>}
        <button className="auth-submit" disabled={loading}>{loading?'Please wait…':mode==='login'?'Sign In':mode==='signup'?'Create Account':mode==='verify'?'Verify Email':mode==='forgot'?'Send OTP':'Reset Password'} <span>→</span></button>
      </form>
      <div className="auth-switch">{mode==='login'?"Don't have an account?":mode==='signup'?'Already have an account?':mode==='forgot'?'Remember your password?':mode==='verify'?'Wrong email or want to login?':'Back to login'} <button type="button" onClick={()=>{setError('');setMessage('');setMode(mode==='login'||mode==='forgot'||mode==='reset'||mode==='verify'?'signup':'login')}}>{mode==='login'?'Create account':mode==='signup'?'Sign in':'Sign in'}</button></div>
      <div className="auth-foot"><span>🔒</span> Your health data stays private and secure</div>
    </section>
    <div className="auth-side-note"><span>✚</span><strong>Small steps. Healthier days.</strong><p>Keep track of your readings, understand your trends, and build a healthier routine.</p></div>
  </div>
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('sweety_user') || sessionStorage.getItem('sweety_user')
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  })
  function logout() {
    localStorage.removeItem('sweety_token')
    localStorage.removeItem('sweety_user')
    sessionStorage.removeItem('sweety_token')
    sessionStorage.removeItem('sweety_user')
    setUser(null)
  }
  return user ? <Dashboard user={user} onLogout={logout}/> : <Auth onLogin={setUser}/>
}

export default App

