import { useState } from 'react'
import { useItems } from '../items-context'
import { IconBell } from '../icons'

export default function NotificationBell({ onView }: { onView?: () => void }) {
  const { lowStock } = useItems()
  const [open, setOpen] = useState(false)
  const count = lowStock.length

  return (
    <div className="notif">
      <button
        className="icon-btn"
        aria-label={`Notifications${count ? `, ${count} needing reorder` : ''}`}
        onClick={() => setOpen((o) => !o)}
      >
        <IconBell />
        {count > 0 && <span className="notif-badge">{count > 99 ? '99+' : count}</span>}
      </button>

      {open && (
        <>
          <div className="popover-backdrop" onClick={() => setOpen(false)} />
          <div className="notif-panel" role="dialog" aria-label="Reorder alerts">
            <div className="head">
              <IconBell size={16} />
              Reorder alerts {count > 0 && <span className="pill low">{count}</span>}
            </div>
            {count === 0 ? (
              <div className="notif-empty">All good — nothing needs reordering. 🎉</div>
            ) : (
              <div className="notif-list">
                {lowStock.map((item) => (
                  <div className="notif-item" key={item.id}>
                    <div className="n-name">{item.name}</div>
                    <div className="n-meta">
                      {item.quantityInStock} {item.unit} left · reorder at {item.reorderLevel}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {count > 0 && onView && (
              <div style={{ padding: '0.6rem 1rem', borderTop: '1px solid var(--border)' }}>
                <button
                  className="primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setOpen(false)
                    onView()
                  }}
                >
                  View inventory
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
