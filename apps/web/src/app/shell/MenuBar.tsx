import { Fragment, useState } from 'react'

export interface MenuItem {
  label: string
  hint?: string
  onSelect?: () => void
  separatorBefore?: boolean
}

export interface Menu {
  label: string
  items: MenuItem[]
}

export function MenuBar({ menus }: { menus: Menu[] }) {
  const [open, setOpen] = useState<string | null>(null)

  return (
    <div className="hd-sub">
      <div className="wrap">
        {menus.map((menu) => (
          <div key={menu.label} className={`mi${open === menu.label ? ' open' : ''}`}>
            <button type="button" onClick={() => setOpen(open === menu.label ? null : menu.label)}>
              {menu.label}
            </button>
            <div className="drop">
              {menu.items.map((item) => (
                <Fragment key={item.label}>
                  {item.separatorBefore === true && <hr />}
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(null)
                      item.onSelect?.()
                    }}
                  >
                    {item.label}
                    {item.hint !== undefined && <kbd>{item.hint}</kbd>}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        ))}
        <span className="hd-hint">1–8 разделы · Ctrl+S сохранить · Ctrl+P печать</span>
      </div>
    </div>
  )
}
