import { useEffect, useState } from 'react'
import { Code2, Zap, Wind, CheckSquare, Shield, Box, Loader2, Search, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import Editor from '@monaco-editor/react'
import type {
  SFApexClass, SFApexTrigger, SFFlow,
  SFValidationRule, SFPermissionSet, SFCustomObject
} from '../env.d'

type Category = 'apexClasses' | 'apexTriggers' | 'flows' | 'validationRules' | 'permissionSets' | 'customObjects'

interface CategoryDef {
  id:     Category
  label:  string
  icon:   React.ElementType
  color:  string
}

const CATEGORIES: CategoryDef[] = [
  { id: 'apexClasses',     label: 'Apex Classes',      icon: Code2,        color: '#1589EE' },
  { id: 'apexTriggers',    label: 'Apex Triggers',     icon: Zap,          color: '#F59E0B' },
  { id: 'flows',           label: 'Flows',             icon: Wind,         color: '#3FB950' },
  { id: 'validationRules', label: 'Validation Rules',  icon: CheckSquare,  color: '#F85149' },
  { id: 'permissionSets',  label: 'Permission Sets',   icon: Shield,       color: '#BC8CFF' },
  { id: 'customObjects',   label: 'Custom Objects',    icon: Box,          color: '#D29922' }
]

type MetaItem = SFApexClass | SFApexTrigger | SFFlow | SFValidationRule | SFPermissionSet | SFCustomObject

function getName(item: MetaItem, cat: Category): string {
  if (cat === 'flows')            return (item as SFFlow).DeveloperName
  if (cat === 'validationRules')  return (item as SFValidationRule).ValidationName
  if (cat === 'permissionSets')   return (item as SFPermissionSet).Label
  if (cat === 'customObjects')    return (item as SFCustomObject).DeveloperName + '__c'
  return (item as SFApexClass).Name
}

function getSubtitle(item: MetaItem, cat: Category): string {
  if (cat === 'apexClasses')     return (item as SFApexClass).Status
  if (cat === 'apexTriggers')    return (item as SFApexTrigger).TableEnumOrId
  if (cat === 'flows')           return `${(item as SFFlow).ProcessType} · ${(item as SFFlow).Status}`
  if (cat === 'validationRules') return (item as SFValidationRule).EntityDefinition?.QualifiedApiName ?? ''
  if (cat === 'permissionSets')  return (item as SFPermissionSet).IsCustom ? 'Custom' : 'Standard'
  if (cat === 'customObjects')   return (item as SFCustomObject).DeploymentStatus
  return ''
}

function hasSourceBody(cat: Category): boolean {
  return cat === 'apexClasses' || cat === 'apexTriggers'
}

export default function MetadataExplorer(): JSX.Element {
  const [activeCategory, setActiveCategory] = useState<Category>('apexClasses')
  const [items,          setItems]          = useState<MetaItem[]>([])
  const [loading,        setLoading]        = useState(false)
  const [selected,       setSelected]       = useState<MetaItem | null>(null)
  const [sourceBody,     setSourceBody]     = useState<string | null>(null)
  const [sourceLoading,  setSourceLoading]  = useState(false)
  const [search,         setSearch]         = useState('')
  const [cache,          setCache]          = useState<Partial<Record<Category, MetaItem[]>>>({})

  useEffect(() => { loadCategory(activeCategory) }, [activeCategory])

  const loadCategory = async (cat: Category): Promise<void> => {
    if (cache[cat]) { setItems(cache[cat]!); setSelected(null); setSourceBody(null); return }
    setLoading(true); setItems([]); setSelected(null); setSourceBody(null)
    let res: { success: boolean; records?: MetaItem[] }
    if (cat === 'apexClasses')     res = await window.api.metadata.apexClasses()
    else if (cat === 'apexTriggers')    res = await window.api.metadata.apexTriggers()
    else if (cat === 'flows')           res = await window.api.metadata.flows()
    else if (cat === 'validationRules') res = await window.api.metadata.validationRules()
    else if (cat === 'permissionSets')  res = await window.api.metadata.permissionSets()
    else                                res = await window.api.metadata.customObjects()
    const list = res.records ?? []
    setItems(list)
    setCache((c) => ({ ...c, [cat]: list }))
    setLoading(false)
  }

  const selectItem = async (item: MetaItem): Promise<void> => {
    setSelected(item); setSourceBody(null)
    if (!hasSourceBody(activeCategory)) return
    setSourceLoading(true)
    let res: { success: boolean; Body?: string }
    if (activeCategory === 'apexClasses') {
      res = await window.api.metadata.apexClassBody((item as SFApexClass).Id)
    } else {
      res = await window.api.metadata.apexTriggerBody((item as SFApexTrigger).Id)
    }
    setSourceBody(res.Body ?? null)
    setSourceLoading(false)
  }

  const filtered = search
    ? items.filter((i) => getName(i, activeCategory).toLowerCase().includes(search.toLowerCase()))
    : items

  const catDef = CATEGORIES.find((c) => c.id === activeCategory)!

  return (
    <div className="h-full flex overflow-hidden animate-fade-in">
      {/* Category sidebar */}
      <div className="w-44 flex flex-col border-r border-sf-border bg-sf-sidebar">
        <div className="px-3 py-3 border-b border-sf-border">
          <p className="text-[10px] text-sf-muted uppercase tracking-wider font-semibold">Metadata Types</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {CATEGORIES.map(({ id, label, icon: Icon, color }) => (
            <button key={id} onClick={() => setActiveCategory(id)}
              className={clsx('no-drag flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-[11px] transition-colors', activeCategory === id ? 'bg-sf-surface text-sf-white' : 'text-sf-text hover:bg-sf-surface/60 hover:text-sf-white')}>
              <Icon size={13} style={{ color: activeCategory === id ? color : undefined }} /> {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Item list */}
      <div className="w-60 flex flex-col border-r border-sf-border">
        <div className="px-3 py-2.5 border-b border-sf-border space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-sf-white">{catDef.label}</p>
            {!loading && <span className="text-[10px] text-sf-muted">{items.length}</span>}
          </div>
          <div className="flex items-center gap-2 bg-sf-bg border border-sf-border rounded-lg px-2.5 py-1.5">
            <Search size={12} className="text-sf-muted shrink-0" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter…"
              className="flex-1 bg-transparent text-xs text-sf-white placeholder-sf-muted focus:outline-none" />
          </div>
        </div>
        {loading ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 size={18} className="text-sf-muted animate-spin" /></div>
        ) : (
          <div className="flex-1 overflow-y-auto py-1">
            {filtered.map((item, i) => {
              const name = getName(item, activeCategory)
              const sub  = getSubtitle(item, activeCategory)
              const isSelected = selected === item
              return (
                <button key={i} onClick={() => selectItem(item)}
                  className={clsx('no-drag w-full text-left px-3 py-2 text-xs transition-colors border-l-2', isSelected ? 'bg-sf-surface text-sf-white border-sf-blue' : 'text-sf-text hover:bg-sf-surface/50 border-transparent')}>
                  <p className="font-medium truncate">{name}</p>
                  {sub && <p className="text-[10px] text-sf-muted truncate mt-0.5">{sub}</p>}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Detail / source */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center text-sf-muted gap-2">
            <Code2 size={36} /><p className="text-sm">Select a {catDef.label.slice(0, -1)} to view</p>
          </div>
        ) : (
          <>
            <div className="shrink-0 px-5 py-3.5 border-b border-sf-border bg-sf-surface flex items-center gap-2">
              <catDef.icon size={16} style={{ color: catDef.color }} />
              <h2 className="text-sm font-semibold text-sf-white">{getName(selected, activeCategory)}</h2>
              <span className="ml-auto text-[10px] text-sf-muted">{getSubtitle(selected, activeCategory)}</span>
            </div>
            {hasSourceBody(activeCategory) ? (
              sourceLoading ? (
                <div className="flex-1 flex items-center justify-center"><Loader2 size={24} className="text-sf-muted animate-spin" /></div>
              ) : sourceBody != null ? (
                <div className="flex-1 overflow-hidden pt-2">
                  <Editor
                    height="100%"
                    language="apex"
                    value={sourceBody}
                    options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false, theme: 'vs-dark' }}
                  />
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sf-muted text-sm">No source available</div>
              )
            ) : (
              <div className="flex-1 overflow-y-auto p-5">
                <div className="bg-sf-surface border border-sf-border rounded-xl p-5 space-y-3 text-xs">
                  {Object.entries(selected).filter(([k]) => !['Id'].includes(k)).map(([k, v]) => (
                    <div key={k} className="flex gap-3">
                      <span className="text-sf-muted w-40 shrink-0">{k}</span>
                      <span className="text-sf-white break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
