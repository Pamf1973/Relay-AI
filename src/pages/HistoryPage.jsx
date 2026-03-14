import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

function HistoryPage() {
  const [history, setHistory] = useState([])
  const [filter, setFilter] = useState('all')
  const [expandedIndex, setExpandedIndex] = useState(null)
  const [draftCustomerReplyById, setDraftCustomerReplyById] = useState({})
  const [draftAgentFollowUpById, setDraftAgentFollowUpById] = useState({})

  useEffect(() => {
    loadHistory()
  }, [])

  const ensureId = (item) => {
    if (item?.id) return item.id
    // Prefer crypto.randomUUID where available
    try {
      if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
    } catch {
      // ignore
    }
    return `triage_${Date.now()}_${Math.random().toString(16).slice(2)}`
  }

  const normalizeHistory = (items) => {
    let changed = false

    const normalized = (items || []).map((item) => {
      const next = { ...item }
      if (!next.id) {
        next.id = ensureId(next)
        changed = true
      }

      // Backward-compat: `responses` existed previously. If present, treat as customer replies.
      if (Array.isArray(next.responses) && !Array.isArray(next.customerReplies)) {
        next.customerReplies = next.responses
        changed = true
      }

      if (!Array.isArray(next.customerReplies)) {
        next.customerReplies = []
        changed = true
      }

      if (!Array.isArray(next.agentFollowUps)) {
        next.agentFollowUps = []
        changed = true
      }

      if (!next.workflowStatus) {
        next.workflowStatus = 'Open'
        changed = true
      }

      return next
    })

    return { normalized, changed }
  }

  const loadHistory = () => {
    const savedHistory = JSON.parse(localStorage.getItem('triageHistory') || '[]')
    const { normalized, changed } = normalizeHistory(savedHistory)
    if (changed) {
      localStorage.setItem('triageHistory', JSON.stringify(normalized))
    }
    setHistory(normalized)
  }

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear all history?')) {
      localStorage.setItem('triageHistory', '[]')
      setHistory([])
    }
  }

  const sortedHistory = [...history].sort((a, b) =>
    a.message.localeCompare(b.message)
  )

  const filteredHistory = filter === 'all'
    ? sortedHistory
    : sortedHistory.filter(item => item.category === filter)

  const categories = [...new Set(history.map(item => item.category))]

  const addCustomerReply = (triageId) => {
    const draft = (draftCustomerReplyById[triageId] || '').trim()
    if (!draft) return

    const nextHistory = history.map((item) => {
      if (item.id !== triageId) return item
      const replies = Array.isArray(item.customerReplies) ? item.customerReplies : []
      return {
        ...item,
        customerReplies: [
          ...replies,
          {
            id: ensureId({}),
            author: 'Customer',
            message: draft,
            timestamp: new Date().toISOString(),
          },
        ],
      }
    })

    setHistory(nextHistory)
    localStorage.setItem('triageHistory', JSON.stringify(nextHistory))
    setDraftCustomerReplyById((prev) => ({ ...prev, [triageId]: '' }))
  }

  const addAgentFollowUp = (triageId) => {
    const draft = (draftAgentFollowUpById[triageId] || '').trim()
    if (!draft) return

    const nextHistory = history.map((item) => {
      if (item.id !== triageId) return item
      const followUps = Array.isArray(item.agentFollowUps) ? item.agentFollowUps : []
      return {
        ...item,
        agentFollowUps: [
          ...followUps,
          {
            id: ensureId({}),
            author: 'Relay AI',
            message: draft,
            timestamp: new Date().toISOString(),
          },
        ],
      }
    })

    setHistory(nextHistory)
    localStorage.setItem('triageHistory', JSON.stringify(nextHistory))
    setDraftAgentFollowUpById((prev) => ({ ...prev, [triageId]: '' }))
  }

  const updateWorkflowStatus = (triageId, newStatus) => {
    const nextHistory = history.map((item) =>
      item.id === triageId ? { ...item, workflowStatus: newStatus } : item
    )
    setHistory(nextHistory)
    localStorage.setItem('triageHistory', JSON.stringify(nextHistory))
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Analysis History</h1>
              <p className="text-gray-600">View and manage past message analyses</p>
            </div>
            {history.length > 0 && (
              <button
                onClick={clearHistory}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 font-semibold"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Filter Buttons */}
          {history.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-semibold ${filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                All ({history.length})
              </button>
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setFilter(category)}
                  className={`px-4 py-2 rounded-lg font-semibold ${filter === category
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                  {category} ({history.filter(h => h.category === category).length})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* History List */}
        {filteredHistory.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="text-5xl mb-4">📭</div>
            <div className="text-xl text-gray-600 mb-2">No history yet</div>
            <p className="text-gray-500 mb-6">
              Analyzed messages will appear here
            </p>
            <a
              href="/analyze"
              className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-semibold"
            >
              Analyze a Message
            </a>
          </div>
        )}

        <div className="space-y-4">
          {filteredHistory.map((item, index) => (
            <div
              key={item.id || index}
              className="bg-white rounded-lg shadow-md overflow-hidden"
            >
              <div
                className="p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-1">
                      {new Date(item.timestamp).toLocaleString()}
                    </div>
                    <div className="text-gray-800 font-medium mb-2">
                      "{item.message.substring(0, 100)}{item.message.length > 100 ? '...' : ''}"
                    </div>
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-xs bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-semibold">
                        {item.category}
                      </span>
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${item.urgency === 'High' ? 'bg-red-200 text-red-900' :
                        item.urgency === 'Medium' ? 'bg-yellow-200 text-yellow-900' :
                          'bg-green-200 text-green-900'
                        }`}>
                        {item.urgency} Urgency
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full font-semibold">
                        💬 {(item.customerReplies || []).length} customer
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full font-semibold">
                        🤖 {(item.agentFollowUps || []).length} follow-ups
                      </span>
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${(item.workflowStatus || 'Open') === 'Open' ? 'bg-yellow-100 text-yellow-800' :
                          item.workflowStatus === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                            item.workflowStatus === 'Reopened' ? 'bg-red-100 text-red-800' :
                              'bg-green-100 text-green-800'
                        }`}>
                        {(item.workflowStatus || 'Open') === 'Open' ? '🟡' :
                          item.workflowStatus === 'In Progress' ? '🔵' :
                            item.workflowStatus === 'Reopened' ? '🔴' : '🟢'} {item.workflowStatus || 'Open'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <select
                      value={item.workflowStatus || 'Open'}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => { e.stopPropagation(); updateWorkflowStatus(item.id, e.target.value) }}
                      className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white focus:ring-2 focus:ring-blue-400 cursor-pointer"
                    >
                      <option value="Open">🟡 Open</option>
                      <option value="In Progress">🔵 In Progress</option>
                      <option value="Reopened">🔴 Reopened</option>
                      <option value="Complete">🟢 Complete</option>
                    </select>
                    <div className="text-gray-400">
                      {expandedIndex === index ? '▲' : '▼'}
                    </div>
                  </div>
                </div>
              </div>

              {expandedIndex === index && (
                <div className="border-t border-gray-200 p-4 bg-gray-50">
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-semibold text-gray-600 mb-1">Full Message</div>
                      <div className="text-sm text-gray-800 bg-white p-3 rounded border border-gray-200">
                        {item.message}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-600 mb-1">Recommended Action</div>
                      <div className="text-sm text-gray-800 bg-purple-50 p-3 rounded border border-purple-200">
                        {item.recommendedAction}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-600 mb-1">AI Reasoning</div>
                      <div className="bg-white p-3 rounded border border-gray-200">
                        <div className="prose prose-sm max-w-none text-gray-700">
                          <ReactMarkdown>
                            {item.reasoning}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>

                    {/* Customer Replies */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs font-semibold text-gray-600">Customer Replies</div>
                        <div className="text-xs text-gray-500">
                          {(item.customerReplies || []).length} total
                        </div>
                      </div>

                      <div className="bg-white rounded border border-gray-200 p-3">
                        {(item.customerReplies || []).length === 0 ? (
                          <div className="text-sm text-gray-500">
                            No customer replies yet.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(item.customerReplies || []).map((r) => (
                              <div key={r.id} className="border-l-4 border-blue-500 pl-3">
                                <div className="flex items-center justify-between">
                                  <div className="text-sm font-semibold text-gray-800">{r.author || 'Customer'}</div>
                                  <div className="text-xs text-gray-500">{new Date(r.timestamp).toLocaleString()}</div>
                                </div>
                                <div className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                                  {r.message}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 mb-2">Add a customer reply</div>
                          <textarea
                            value={draftCustomerReplyById[item.id] || ''}
                            onChange={(e) =>
                              setDraftCustomerReplyById((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="Type the customer's reply..."
                            className="w-full border border-gray-300 rounded-lg p-3 h-24 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                          <div className="mt-2 flex justify-end">
                            <button
                              onClick={() => addCustomerReply(item.id)}
                              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-semibold"
                            >
                              Save Customer Reply
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Relay AI Agent Follow-ups */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs font-semibold text-gray-600">Relay AI Agent Follow-ups</div>
                        <div className="text-xs text-gray-500">
                          {(item.agentFollowUps || []).length} total
                        </div>
                      </div>

                      <div className="bg-white rounded border border-gray-200 p-3">
                        {(item.agentFollowUps || []).length === 0 ? (
                          <div className="text-sm text-gray-500">
                            No follow-ups yet.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(item.agentFollowUps || []).map((r) => (
                              <div key={r.id} className="border-l-4 border-purple-500 pl-3">
                                <div className="flex items-center justify-between">
                                  <div className="text-sm font-semibold text-gray-800">{r.author || 'Relay AI'}</div>
                                  <div className="text-xs text-gray-500">{new Date(r.timestamp).toLocaleString()}</div>
                                </div>
                                <div className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                                  {r.message}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 mb-2">Add a follow-up</div>
                          <textarea
                            value={draftAgentFollowUpById[item.id] || ''}
                            onChange={(e) =>
                              setDraftAgentFollowUpById((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="Type the Relay AI agent follow-up..."
                            className="w-full border border-gray-300 rounded-lg p-3 h-24 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          />
                          <div className="mt-2 flex justify-end">
                            <button
                              onClick={() => addAgentFollowUp(item.id)}
                              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 font-semibold"
                            >
                              Save Follow-up
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default HistoryPage
