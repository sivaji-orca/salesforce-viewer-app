import { useEffect, useState } from 'react'
import { Database, Loader2, Search, ChevronDown, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import type { SFSObjectRef, SFField, SFChildRelationship } from '../env.d'

type Tab = 'fields' | 'relationships'

const TYPE_COLORS: Record<string, string> = {
  id:        'text-sf-purple',
  string:    'text-sf-blue',
  textarea:  'text-sf-blue',
  picklist:  'text-sf-yellow',
  multipicklist: 'text-sf-yellow',
  reference: 'text-sf-green',
  boolean:   'text-sf-green',
  double:    'text-sf-text',
  integer:   'text-sf-text',
  currency:  'text-sf-text',
  date:      'text-sf-muted',
  datetime:  'text-sf-muted',
  email:     'text-sf-blue',
  phone:     'text-sf-blue',
  url:       'text-sf-blue'
}

export default function ObjectExplorer(): JSX.Element {
  const [objects,     setObjects]     = useState<SFSObjectRef[]>([])
  const [filtered,    setFiltered]    = useState<SFSObjectRef[]>([])
  const [search,      setSearch]      = useState('')
  const [showCustom,  setShowCustom]  = useState<'all'|'standard'|'custom'>('all')
  const [selected,    setSelected]    = useState<SFSObjectRef | null>(null)
  const [fields,      setFields]      = useState<SFField[]>([])
  const [childRels,   setChildRels]   = useState<SFChildRelationship[]>([])
  const [loading,     setLoading]     = useState(true)
  const [descLoading, setDescLoading] = useState(false)
  const [tab,         setTab]         = useState<Tab>('fields')
  const [fieldSearch, setFieldSearch] = useState('')
  const [expanded,    setExpanded]    = useState<Record<number, boolean>>({})

  useEffect(() => { loadObjects() }, [])

  useEffect(() => {
    let list = objects
    if (showCustom === 'custom')   list = list.filter((o) => o.custom)
    if (showCustom === 'standard') list = list.filter((o) => !o.custom)
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((o) => o.name.toLowerCase().includes(q) || o.label.toLowerCase().includes(q))
    }
    setFiltered(list)
  }, [objects, search, showCustom])

  const loadObjects = async (): Promise<void> => {
    setLoading(true)
    const res = await window.api.sobjects.list()
    if (res.success && res.sobjects) setObjects(res.sobjects.filter((o) => o.queryable))
    setLoading(false)
  }

  const selectObject = async (obj: SFSObjectRef): Promise<void> => {
    setSelected(obj); setFields([]); setChildRels([]); setDescLoading(true); setTab('fields'); setFieldSearch('')
    const res = await window.api.sobjects.describe(obj.name)
    if (res.success) {
      setFields(res.fields ?? [])
      setChildRels(res.childRelationships ?? [])
    }
    setDescLoading(false)
  }

  const visibleFields = fieldSearch
    ? fields.filter((f) => f.name.toLowerCase().includes(fieldSearch.toLowerCase()) || f.label.toLowerCase().includes(fieldSearch.toLowerCase()))
    : fields

  return (
    <div className="h-full flex overflow-hidden animate-fade-in">
      {/* Left list */}
      <div className="w-64 flex flex-col border-r border-sf-border bg-sf-sidebar">
        <div className="px-3 pt-3 pb-2 border-b border-sf-border space-y-2">
          <div className="flex items-center gap-2 bg-sf-bg border border-sf-border rounded-lg px-2.5 py-1.5">
            <Search size={13} className="text-sf-muted shrink-0" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search objects…"
              className="flex-1 bg-transparent text-xs text-sf-white placeholder-sf-muted focus:outline-none" />
          </div>
          <div className="flex gap-1">
            {(['all','standard','custom'] as const).map((v) => (
              <button key={v} onClick={() => setShowCustom(v)}
                className={clsx('no-drag flex-1 py-1 rounded text-[10px] font-medium capitalize transition-colors', showCustom === v ? 'bg-sf-blue/10 text-sf-blue border border-sf-blue/20' : 'text-sf-muted hover:text-sf-white')}>
                {v}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 size={18} className="text-sf-muted animate-spin" /></div>
        ) : (
          <div className="flex-1 overflow-y-auto py-1">
            <p className="text-[10px] text-sf-muted px-4 py-1">{filtered.length} objects</p>
            {filtered.map((obj) => (
              <button key={obj.name} onClick={() => selectObject(obj)}
                className={clsx('no-drag w-full text-left px-4 py-2 text-xs transition-colors border-l-2', selected?.name === obj.name ? 'bg-sf-surface text-sf-white border-sf-blue' : 'text-sf-text hover:bg-sf-surface/50 border-transparent')}>
                <p className="font-medium truncate">{obj.label}</p>
                <p className={clsx('text-[10px] truncate mt-0.5', obj.custom ? 'text-sf-yellow' : 'text-sf-muted')}>{obj.name}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detail */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center text-sf-muted gap-2">
            <Database size={36} /><p className="text-sm">Select an object to explore</p>
          </div>
        ) : (
          <>
            {/* Object header */}
            <div className="shrink-0 px-5 py-4 border-b border-sf-border bg-sf-surface flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-sf-white">{selected.label}</h2>
                <p className="text-xs text-sf-muted mt-0.5">{selected.name} · {fields.length} fields · {childRels.length} child relationships</p>
              </div>
              <div className="flex gap-2">
                {(['fields','relationships'] as const).map((t) => (
                  <button key={t} onClick={() => setTab(t)}
                    className={clsx('no-drag px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize', tab === t ? 'bg-sf-blue/10 text-sf-blue border border-sf-blue/20' : 'text-sf-muted hover:text-sf-white')}>
                    {t === 'fields' ? `Fields (${fields.length})` : `Relationships (${childRels.length})`}
                  </button>
                ))}
              </div>
            </div>

            {descLoading ? (
              <div className="flex-1 flex items-center justify-center"><Loader2 size={24} className="text-sf-muted animate-spin" /></div>
            ) : tab === 'fields' ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="px-5 py-2 border-b border-sf-border shrink-0">
                  <div className="flex items-center gap-2 bg-sf-bg border border-sf-border rounded-lg px-2.5 py-1.5 max-w-xs">
                    <Search size={12} className="text-sf-muted shrink-0" />
                    <input value={fieldSearch} onChange={(e) => setFieldSearch(e.target.value)} placeholder="Filter fields…"
                      className="flex-1 bg-transparent text-xs text-sf-white placeholder-sf-muted focus:outline-none" />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-sf-bar border-b border-sf-border">
                      <tr>{['Field Name','Label','Type','Required','Unique','Reference'].map((h) => (
                        <th key={h} className="text-left px-4 py-2.5 text-[10px] text-sf-muted uppercase tracking-wider font-semibold">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {visibleFields.map((f) => {
                        const hasPl = f.picklistValues?.length > 0
                        return (
                          <>
                            <tr key={f.name} className="border-b border-sf-border hover:bg-sf-surface/40">
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-1">
                                  <span className={clsx('font-mono', f.custom ? 'text-sf-yellow' : 'text-sf-white')}>{f.name}</span>
                                  {hasPl && (
                                    <button onClick={() => setExpanded((e) => ({ ...e, [fields.indexOf(f)]: !e[fields.indexOf(f)] }))}
                                      className="no-drag text-sf-muted hover:text-sf-white">
                                      {expanded[fields.indexOf(f)] ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-sf-text">{f.label}</td>
                              <td className="px-4 py-2.5">
                                <span className={clsx('font-mono', TYPE_COLORS[f.type] ?? 'text-sf-text')}>{f.type}</span>
                                {f.length > 0 && <span className="text-sf-muted ml-1">({f.length})</span>}
                              </td>
                              <td className="px-4 py-2.5">
                                {!f.nillable && <span className="text-sf-red text-[10px] font-semibold">●</span>}
                              </td>
                              <td className="px-4 py-2.5">
                                {f.unique && <span className="text-sf-blue text-[10px] font-semibold">U</span>}
                              </td>
                              <td className="px-4 py-2.5 text-sf-text font-mono text-[10px]">
                                {f.referenceTo?.join(', ')}
                              </td>
                            </tr>
                            {hasPl && expanded[fields.indexOf(f)] && (
                              <tr key={`${f.name}-pl`} className="border-b border-sf-border bg-sf-panel">
                                <td colSpan={6} className="px-8 py-2">
                                  <div className="flex flex-wrap gap-1">
                                    {f.picklistValues.map((p) => (
                                      <span key={p.value} className={clsx('text-[10px] px-2 py-0.5 rounded-full border', p.active ? 'bg-sf-blue/10 border-sf-blue/20 text-sf-blue' : 'bg-sf-border/30 border-sf-border text-sf-muted')}>
                                        {p.label}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-sf-bar border-b border-sf-border">
                    <tr>{['Child Object','Field','Relationship Name','Cascade Delete'].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 text-[10px] text-sf-muted uppercase tracking-wider font-semibold">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {childRels.map((r, i) => (
                      <tr key={i} className="border-b border-sf-border hover:bg-sf-surface/40">
                        <td className="px-4 py-2.5 font-mono text-sf-white">{r.childSObject}</td>
                        <td className="px-4 py-2.5 font-mono text-sf-text">{r.field}</td>
                        <td className="px-4 py-2.5 text-sf-muted">{r.relationshipName ?? '—'}</td>
                        <td className="px-4 py-2.5">{r.cascadeDelete && <span className="text-sf-yellow text-[10px] font-semibold">●</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
