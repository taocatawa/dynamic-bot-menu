import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@bot-avatar/core'
import CanonicalRadialMenu from './CanonicalRadialMenu'
import { useCanonicalRadialMenu } from './useCanonicalRadialMenu'
import './demo.css'

const examples = ['动态 Bot 菜单：长按、拖动与键盘交互', '示例项目：可替换为网站自己的内容', 'AI 搜索本页：需要站点提供后端接口']

function App() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [center, setCenter] = useState<{x:number,y:number}|null>(null)
  const [active, setActive] = useState(0)
  const [dialogType, setDialogType] = useState<'search'|'ai'|null>(null)
  const [query, setQuery] = useState('')
  const close = () => setCenter(null)
  const openAt = (point?: {x:number,y:number}) => {
    const r = trigger.current?.getBoundingClientRect()
    setActive(0)
    setCenter(point || {x:(r?.left || 0) + (r?.width || 0)/2,y:(r?.top || 0) + (r?.height || 0)/2})
  }
  const openDialog = (type:'search'|'ai') => { close(); setDialogType(type); setQuery('') }
  const actions = [
    { id:'search', label:'搜索项目', run:() => openDialog('search') },
    { id:'ai-search', label:'AI 搜索本页', run:() => openDialog('ai') }
  ]
  const handlers = useCanonicalRadialMenu({isOpen:Boolean(center),openAt,close,run:index=>actions[index]?.run(),activeIndex:active,itemCount:actions.length,onActiveIndexChange:setActive,triggerRef:trigger,scope:'.bot-host, .avatar-radial-menu'})
  useEffect(() => { if (dialogType && dialog.current && !dialog.current.open) dialog.current.showModal() },[dialogType])
  return <main className="demo">
    <span className="eyebrow">DYNAMIC BOT MENU</span>
    <h1>动态 Bot 菜单</h1>
    <p>长按右下角 Bot，拖动到快捷操作后松开。也可以用鼠标右键或键盘体验。</p>
    <section className="sample-card"><h2>从页面延伸出的快捷入口</h2><p>菜单动作由所在页面决定。此演示保留搜索项目和 AI 搜索两个入口。</p></section>
    <div className={`bot-host${center ? ' menu-open' : ''}`}>
      <button ref={trigger} className="bot-trigger" type="button" aria-label="Bot：长按并拖动选择快捷操作" aria-haspopup="menu" aria-expanded={Boolean(center)} {...handlers}>
        <img src="/avatar/nadeshiko-flat.webp" alt="" draggable="false" />
        {React.createElement('bot-avatar', {rig:'/avatar/nadeshiko.json',track:'page',idle:'0 -8',fallback:'/avatar/nadeshiko-flat.webp'})}
      </button>
    </div>
    {center && <CanonicalRadialMenu actions={actions} center={center} activeIndex={active} onActiveIndexChange={setActive} onClose={close} menuLabel="快捷操作" />}
    <dialog ref={dialog} onClose={() => {setDialogType(null); trigger.current?.focus({preventScroll:true})}}>
      <div className="dialog-head"><h2>{dialogType === 'search' ? '搜索项目' : 'AI 搜索本页'}</h2><button type="button" className="close" aria-label="关闭" onClick={() => dialog.current?.close()}>×</button></div>
      {dialogType === 'search' ? <><input className="search" type="search" aria-label="搜索项目" placeholder="搜索示例内容" value={query} onChange={e=>setQuery(e.target.value)}/><ul className="results">{examples.filter(item=>item.toLowerCase().includes(query.toLowerCase())).map(item=><li key={item}>{item}</li>)}</ul></> : <p className="dialog-note">这是菜单入口演示。接入时请由你的网站提供服务端 AI 搜索接口，并在对应动作中调用。</p>}
    </dialog>
  </main>
}
createRoot(document.getElementById('app')!).render(<App />)
