import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'

const STATUSES = [
  {
    key: 'Open',
    label: 'Open',
    emoji: '🟡',
    headerBg: 'bg-yellow-50',
    headerBorder: 'border-yellow-300',
    headerText: 'text-yellow-800',
    badge: 'bg-yellow-100 text-yellow-800',
    cardBorder: 'border-l-yellow-400',
    dropBg: 'bg-yellow-50/70',
  },
  {
    key: 'In Progress',
    label: 'In Progress',
    emoji: '🔵',
    headerBg: 'bg-blue-50',
    headerBorder: 'border-blue-300',
    headerText: 'text-blue-800',
    badge: 'bg-blue-100 text-blue-800',
    cardBorder: 'border-l-blue-400',
    dropBg: 'bg-blue-50/70',
  },
  {
    key: 'Reopened',
    label: 'Reopened',
    emoji: '🔴',
    headerBg: 'bg-red-50',
    headerBorder: 'border-red-300',
    headerText: 'text-red-800',
    badge: 'bg-red-100 text-red-800',
    cardBorder: 'border-l-red-400',
    dropBg: 'bg-red-50/70',
  },
  {
    key: 'Complete',
    label: 'Complete',
    emoji: '🟢',
    headerBg: 'bg-green-50',
    headerBorder: 'border-green-300',
    headerText: 'text-green-800',
    badge: 'bg-green-100 text-green-800',
    cardBorder: 'border-l-green-400',
    dropBg: 'bg-green-50/70',
  },
]

const URGENCY_STYLES = {
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-yellow-100 text-yellow-800',
  Low: 'bg-green-100 text-green-800',
}

const STATUS_BADGE = {
  'Open': 'bg-yellow-100 text-yellow-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  'Reopened': 'bg-red-100 text-red-800',
  'Complete': 'bg-green-100 text-green-800',
}

function WorkflowPage() {
  const [tickets, setTickets] = useState([])
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverColumn, setDragOverColumn] = useState(null)
  const [selectedTicket, setSelectedTicket] = useState(null)

  useEffect(() => {
    loadTickets()
  }, [])

  // Keep modal in sync if ticket data changes (e.g. status update)
  useEffect(() => {
    if (selectedTicket) {
      const fresh = tickets.find((t) => t.id === selectedTicket.id)
      if (fresh) setSelectedTicket(fresh)
    }
  }, [tickets])

  const loadTickets = () => {
    const raw = JSON.parse(localStorage.getItem('triageHistory') || '[]')
    const normalized = raw.map((item) => ({
      ...item,
      workflowStatus: item.workflowStatus || 'Open',
    }))
    const anyChanged = raw.some((item) => !item.workflowStatus)
    if (anyChanged) localStorage.setItem('triageHistory', JSON.stringify(normalized))
    setTickets(normalized)
  }

  const updateStatus = (ticketId, newStatus) => {
    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, workflowStatus: newStatus } : t
    )
    setTickets(updated)
    localStorage.setItem('triageHistory', JSON.stringify(updated))
  }

  // ── Drag handlers ──────────────────────────────────────────
  const handleDragStart = (e, ticketId) => {
    setDraggedId(ticketId)
    e.dataTransfer.effectAllowed = 'move'
    // Slight visual delay so the ghost image renders correctly
    setTimeout(() => e.target.classList.add('opacity-40'), 0)
  }

  const handleDragEnd = (e) => {
    e.target.classList.remove('opacity-40')
    setDraggedId(null)
    setDragOverColumn(null)
  }

  const handleDragOver = (e, statusKey) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverColumn(statusKey)
  }

  const handleDragLeave = () => {
    setDragOverColumn(null)
  }

  const handleDrop = (e, statusKey) => {
    e.preventDefault()
    setDragOverColumn(null)
    if (draggedId) updateStatus(draggedId, statusKey)
    setDraggedId(null)
  }

  // ── Helpers ─────────────────────────────────────────────────
  const allCategories = [...new Set(tickets.map((t) => t.category).filter(Boolean))]

  const filtered =
    categoryFilter === 'all'
      ? tickets
      : tickets.filter((t) => t.category === categoryFilter)

  const getTicketsForStatus = (statusKey) =>
    filtered.filter((t) => (t.workflowStatus || 'Open') === statusKey)

  const openCount = tickets.filter((t) => (t.workflowStatus || 'Open') === 'Open').length
  const inProgressCount = tickets.filter((t) => t.workflowStatus === 'In Progress').length
  const reopenedCount = tickets.filter((t) => t.workflowStatus === 'Reopened').length
  const completeCount = tickets.filter((t) => t.workflowStatus === 'Complete').length
  const actionableCount = openCount + inProgressCount + reopenedCount

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">

        {/* ── Header ── */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">🗂️ Workflow Management</h1>
              <p className="text-gray-500 text-sm mt-1">
                Drag cards between columns to update status · Click a card to view details
              </p>
            </div>

            {allCategories.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-gray-500 font-medium">Filter:</span>
                <button
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 py-1 rounded-full text-sm font-semibold transition ${categoryFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                  All
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-sm font-semibold transition ${categoryFilter === cat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Summary counts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            {[
              { label: 'Open', count: openCount, color: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
              { label: 'In Progress', count: inProgressCount, color: 'bg-blue-50 border-blue-200 text-blue-800' },
              { label: 'Reopened', count: reopenedCount, color: 'bg-red-50 border-red-200 text-red-800' },
              { label: 'Complete', count: completeCount, color: 'bg-green-50 border-green-200 text-green-800' },
            ].map(({ label, count, color }) => (
              <div key={label} className={`rounded-lg border p-3 text-center ${color}`}>
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-xs font-semibold mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {actionableCount > 0 && (
            <div className="mt-4 text-sm bg-orange-50 border border-orange-200 rounded-lg px-4 py-2 text-orange-800 font-medium">
              ⚡ {actionableCount} ticket{actionableCount !== 1 ? 's' : ''} need{actionableCount === 1 ? 's' : ''} attention
            </div>
          )}
        </div>

        {/* ── Empty state ── */}
        {tickets.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <div className="text-5xl mb-4">📭</div>
            <div className="text-xl text-gray-600 mb-2">No tickets yet</div>
            <p className="text-gray-500 mb-6">Analyze a customer message to create your first ticket</p>
            <a href="/analyze" className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-semibold">
              Analyze a Message
            </a>
          </div>
        )}

        {/* ── Kanban Board ── */}
        {tickets.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STATUSES.map((status) => {
              const cols = getTicketsForStatus(status.key)
              const isOver = dragOverColumn === status.key
              return (
                <div
                  key={status.key}
                  className="flex flex-col"
                  onDragOver={(e) => handleDragOver(e, status.key)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, status.key)}
                >
                  {/* Column header */}
                  <div className={`rounded-t-xl border-2 ${status.headerBorder} ${status.headerBg} px-4 py-3 flex items-center justify-between`}>
                    <div className={`font-bold text-sm ${status.headerText}`}>
                      {status.emoji} {status.label}
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${status.badge}`}>
                      {cols.length}
                    </span>
                  </div>

                  {/* Drop zone */}
                  <div
                    className={`flex-1 border-2 border-t-0 ${status.headerBorder} rounded-b-xl p-3 space-y-3 min-h-40 transition-colors duration-150 ${isOver ? status.dropBg : 'bg-white'
                      }`}
                  >
                    {isOver && cols.length === 0 && (
                      <div className={`border-2 border-dashed ${status.headerBorder} rounded-lg py-6 text-center text-xs font-semibold ${status.headerText} opacity-70`}>
                        Drop here
                      </div>
                    )}
                    {cols.length === 0 && !isOver && (
                      <div className="text-center text-gray-400 text-xs py-6">No tickets</div>
                    )}
                    {cols.map((ticket) => (
                      <TicketCard
                        key={ticket.id}
                        ticket={ticket}
                        cardBorder={status.cardBorder}
                        onStatusChange={updateStatus}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onOpen={() => setSelectedTicket(ticket)}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Ticket Detail Modal ── */}
      {selectedTicket && (
        <TicketModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onStatusChange={updateStatus}
        />
      )}
    </div>
  )
}

// ── Ticket Card ─────────────────────────────────────────────────────────────
function TicketCard({ ticket, cardBorder, onStatusChange, onDragStart, onDragEnd, onOpen }) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, ticket.id)}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      className={`bg-gray-50 rounded-lg border border-gray-200 border-l-4 ${cardBorder} p-3 shadow-sm hover:shadow-md transition cursor-pointer select-none group`}
    >
      {/* Timestamp */}
      <div className="text-xs text-gray-400 mb-1 flex items-center justify-between">
        <span>{new Date(ticket.timestamp).toLocaleString()}</span>
        <span className="opacity-0 group-hover:opacity-100 transition text-gray-400 text-xs">⋯ view</span>
      </div>

      {/* Message preview */}
      <div className="text-sm text-gray-800 font-medium mb-2 line-clamp-2">
        &ldquo;{ticket.message.substring(0, 80)}{ticket.message.length > 80 ? '…' : ''}&rdquo;
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-1 mb-3">
        {ticket.category && (
          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">
            {ticket.category}
          </span>
        )}
        {ticket.urgency && (
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${URGENCY_STYLES[ticket.urgency] || 'bg-gray-100 text-gray-700'}`}>
            {ticket.urgency}
          </span>
        )}
        {(ticket.customerReplies || []).length > 0 && (
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            💬 {ticket.customerReplies.length}
          </span>
        )}
      </div>

      {/* Status changer — stops click propagation so it doesn't open modal */}
      <select
        value={ticket.workflowStatus || 'Open'}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => { e.stopPropagation(); onStatusChange(ticket.id, e.target.value) }}
        className="w-full text-xs border border-gray-300 rounded-md px-2 py-1 bg-white focus:ring-2 focus:ring-blue-400 focus:border-blue-400 cursor-pointer"
      >
        <option value="Open">🟡 Open</option>
        <option value="In Progress">🔵 In Progress</option>
        <option value="Reopened">🔴 Reopened</option>
        <option value="Complete">🟢 Complete</option>
      </select>

      {/* Drag hint */}
      <div className="text-center text-gray-300 text-xs mt-2 opacity-0 group-hover:opacity-100 transition">
        ⠿ drag to move
      </div>
    </div>
  )
}

// ── Ticket Detail Modal ──────────────────────────────────────────────────────
function TicketModal({ ticket, onClose, onStatusChange }) {
  const overlayRef = useRef(null)

  // Close on backdrop click
  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose()
  }

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const statusColor = STATUS_BADGE[ticket.workflowStatus || 'Open']

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-gray-900">Ticket Detail</span>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColor}`}>
              {(ticket.workflowStatus || 'Open') === 'Open' ? '🟡' :
                ticket.workflowStatus === 'In Progress' ? '🔵' :
                  ticket.workflowStatus === 'Reopened' ? '🔴' : '🟢'} {ticket.workflowStatus || 'Open'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none font-bold"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <span>📅 {new Date(ticket.timestamp).toLocaleString()}</span>
            {ticket.category && (
              <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">
                {ticket.category}
              </span>
            )}
            {ticket.urgency && (
              <span className={`px-2 py-0.5 rounded-full font-semibold ${URGENCY_STYLES[ticket.urgency] || ''}`}>
                {ticket.urgency} Urgency
              </span>
            )}
            {(ticket.customerReplies || []).length > 0 && (
              <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                💬 {ticket.customerReplies.length} customer repl{ticket.customerReplies.length === 1 ? 'y' : 'ies'}
              </span>
            )}
          </div>

          {/* Full message */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Customer Message</div>
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-800 leading-relaxed">
              {ticket.message}
            </div>
          </div>

          {/* Recommended action */}
          {ticket.recommendedAction && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Recommended Action</div>
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-sm text-gray-800">
                {ticket.recommendedAction}
              </div>
            </div>
          )}

          {/* AI Reasoning */}
          {ticket.reasoning && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">AI Reasoning</div>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="prose prose-sm max-w-none text-gray-700">
                  <ReactMarkdown>{ticket.reasoning}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {/* Customer Replies */}
          {(ticket.customerReplies || []).length > 0 && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Customer Replies ({ticket.customerReplies.length})
              </div>
              <div className="space-y-3">
                {ticket.customerReplies.map((r) => (
                  <div key={r.id} className="border-l-4 border-blue-400 pl-3 bg-blue-50/50 rounded-r-lg py-2 pr-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-blue-700">{r.author || 'Customer'}</span>
                      <span className="text-xs text-gray-400">{new Date(r.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-sm text-gray-700 whitespace-pre-wrap">{r.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Agent Follow-ups */}
          {(ticket.agentFollowUps || []).length > 0 && (
            <div>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Agent Follow-ups ({ticket.agentFollowUps.length})
              </div>
              <div className="space-y-3">
                {ticket.agentFollowUps.map((r) => (
                  <div key={r.id} className="border-l-4 border-purple-400 pl-3 bg-purple-50/50 rounded-r-lg py-2 pr-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-purple-700">{r.author || 'Relay AI'}</span>
                      <span className="text-xs text-gray-400">{new Date(r.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-sm text-gray-700 whitespace-pre-wrap">{r.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal footer — status changer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 font-medium">Move to:</span>
            <select
              value={ticket.workflowStatus || 'Open'}
              onChange={(e) => onStatusChange(ticket.id, e.target.value)}
              className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white focus:ring-2 focus:ring-blue-400 cursor-pointer"
            >
              <option value="Open">🟡 Open</option>
              <option value="In Progress">🔵 In Progress</option>
              <option value="Reopened">🔴 Reopened</option>
              <option value="Complete">🟢 Complete</option>
            </select>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-800 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default WorkflowPage
