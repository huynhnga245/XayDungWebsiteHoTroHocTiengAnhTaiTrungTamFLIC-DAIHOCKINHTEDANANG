import styles from "./kyNangTAPageQTV.module.css"
import { useState, useEffect, useRef } from "react"


const API = 'http://localhost:5000'


type ApprovalStatus = 'Hoạt động' | 'Ẩn' | 'Chờ duyệt'
const SKILL_CATS = ['Reading', 'Listening', 'Speaking', 'Writing', 'Grammar', 'Vocabulary']
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'TOEIC', 'IELTS']
const CEFR_LEVELS = ['A2', 'B1', 'B2', 'C1'] as const
type CefrLevel = typeof CEFR_LEVELS[number]


interface BaiHocMo {
  MaBaiHocMo: number; TieuDe: string; MoTa: string; KyNang: string; CapDo: string
  LoaiBaiHoc: string; NoiDung: string; FileUrl: string; LinkUrl: string
  TrangThai: ApprovalStatus; TenNguoiTao: string; NgayTao: string
}


const cefrColor: Record<CefrLevel, { bg: string; color: string; border: string }> = {
  A2: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  B1: { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  B2: { bg: '#fef3c7', color: '#b45309', border: '#fcd34d' },
  C1: { bg: '#fce7f3', color: '#be185d', border: '#f9a8d4' },
}


const cefrDesc: Record<CefrLevel, string> = {
  A2: 'Sơ cấp – câu đơn giản, từ vựng cơ bản',
  B1: 'Trung cấp – câu phức, ý tưởng rõ ràng',
  B2: 'Trên trung cấp – lập luận mạch lạc',
  C1: 'Nâng cao – ngôn ngữ phong phú, súc tích',
}

type WritingSamples = Record<CefrLevel, string>

interface VocabRow       { word: string; meaning: string; example: string }
interface ReadingQRow    { text: string; answer: string }
interface QuestionRow   {text: string; options: [string, string, string, string]; answer: string}  // 'A' | 'B' | 'C' | 'D'}
interface UploadedFile   { name: string; size: string; type: string }
interface SpeakingPhrase { text: string; phonetic: string; translation: string }

// ── UPDATED: GrammarExRow now has 4 options A/B/C/D ──────────────────────
interface GrammarExRow {
  question: string
  options: [string, string, string, string]
  answer: string  // 'A' | 'B' | 'C' | 'D'
}

interface FormExtra {
  passage: string; vocab: VocabRow[]; readingQuestions: ReadingQRow[]
  objectives: string[]; listenQuestions: QuestionRow[]
  speakingTopics: string; speakingLevel: string; speakingPhrases: SpeakingPhrase[]; speakingTips: string
  writingPrompt: string; writingSentences: string[]; writingSamples: WritingSamples
  grammarSubtitle: string; grammarExplanation: string; grammarExRows: GrammarExRow[]
  vocabTheme: string; vocabList: VocabRow[]
  uploadedFiles: UploadedFile[]; linkUrl: string
}

const emptyPhrase         = (): SpeakingPhrase => ({ text: '', phonetic: '', translation: '' })
const emptyWritingSamples = (): WritingSamples  => ({ A2: '', B1: '', B2: '', C1: '' })

// ── UPDATED: emptyGrammarEx with 4 options ───────────────────────────────
const emptyGrammarEx = (): GrammarExRow => ({
  question: '',
  options: ['', '', '', ''],
  answer: 'A'
})

const emptyVocabRow = (): VocabRow => ({ word: '', meaning: '', example: '' })

const emptyExtra = (): FormExtra => ({
  passage: '', vocab: [emptyVocabRow()], readingQuestions: [{ text: '', answer: '' }],
  objectives: [''], listenQuestions: [{ text: '', options: ['','','',''] as [string,string,string,string], answer: 'A' }],
  speakingTopics: '', speakingLevel: 'Easy', speakingPhrases: [emptyPhrase()], speakingTips: '',
  writingPrompt: '', writingSentences: ['', '', '', ''], writingSamples: emptyWritingSamples(),
  grammarSubtitle: '', grammarExplanation: '', grammarExRows: [emptyGrammarEx()],
  vocabTheme: '', vocabList: [emptyVocabRow()],
  uploadedFiles: [], linkUrl: '',
})


const parseNoiDungToExtra = (noiDung: string, kyNang: string, linkUrl: string): FormExtra => {
  const base = emptyExtra()
  base.linkUrl = linkUrl || ''
  try {
    const p = JSON.parse(noiDung || '{}')
    if (kyNang === 'Reading') {
      base.passage = p.passage || ''
      base.vocab = Array.isArray(p.vocab) && p.vocab.length
        ? p.vocab.map((v: any) => ({ word: v.word||'', meaning: v.meaning||'', example: v.example||'' }))
        : [emptyVocabRow()]
      base.readingQuestions = Array.isArray(p.questions) && p.questions.length
        ? p.questions.map((q: any) => typeof q==='string' ? {text:q,answer:''} : {text:q.text||'',answer:q.answer||''})
        : [{text:'',answer:''}]
    } else if (kyNang === 'Listening') {
      base.objectives = Array.isArray(p.objectives) && p.objectives.length ? p.objectives : ['']
      base.listenQuestions = Array.isArray(p.questions) && p.questions.length
      ? p.questions.map((q: any) => {
          if (typeof q === 'string') return { text: q, options: ['','','',''] as [string,string,string,string], answer: 'A' }
          // backward compat: old string options
          if (typeof q.options === 'string') {
            const parts = q.options.split(',').map((s: string) => s.trim())
            const opts: [string,string,string,string] = ['','','','']
            parts.slice(0,4).forEach((p: string, i: number) => { opts[i] = p })
            return { text: q.text||'', options: opts, answer: q.answer||'A' }
          }
          return {
            text: q.text||'',
            options: Array.isArray(q.options) && q.options.length===4
              ? q.options as [string,string,string,string]
              : ['','','',''] as [string,string,string,string],
            answer: ['A','B','C','D'].includes(q.answer) ? q.answer : 'A'
          }
        })
      : [{ text:'', options: ['','','',''] as [string,string,string,string], answer:'A' }]
    } else if (kyNang === 'Speaking') {
      base.speakingTopics  = p.topics || ''; base.speakingLevel = p.level || 'Easy'
      base.speakingPhrases = Array.isArray(p.phrases) && p.phrases.length ? p.phrases : [emptyPhrase()]
      base.speakingTips    = p.tips || ''
    } else if (kyNang === 'Writing') {
      base.writingPrompt    = p.prompt || ''
      base.writingSentences = Array.isArray(p.sentences) && p.sentences.length ? p.sentences : ['','','','']
      base.writingSamples   = { A2: p.samples?.A2||'', B1: p.samples?.B1||'', B2: p.samples?.B2||'', C1: p.samples?.C1||'' }
    } else if (kyNang === 'Grammar') {
      // ── UPDATED: parse exercises as array of objects ──────────────────
      base.grammarSubtitle    = p.subtitle || ''
      base.grammarExplanation = p.explanation || ''
      if (Array.isArray(p.exercises) && p.exercises.length) {
        const rows: GrammarExRow[] = p.exercises.map((ex: any) => ({
          question: ex.question || '',
          options: Array.isArray(ex.options) && ex.options.length === 4
            ? ex.options as [string, string, string, string]
            : ['', '', '', ''],
          answer: ['A','B','C','D'].includes(ex.answer) ? ex.answer : 'A'
        }))
        base.grammarExRows = rows.length ? rows : [emptyGrammarEx()]
      } else if (typeof p.exercises === 'string') {
        // backward-compat: old string format → migrate to new structure
        const rows: GrammarExRow[] = []
        p.exercises.split('\n').filter((l: string) => l.trim()).forEach((line: string) => {
          const match = line.match(/^\d+\.\s(.+?)\s*→\s*(.+)$/)
          if (match) {
            rows.push({
              question: match[1].trim(),
              options: [match[2].trim(), '', '', ''],
              answer: 'A'
            })
          } else {
            const s = line.replace(/^\d+\.\s*/,'').trim()
            if (s) rows.push({ question: s, options: ['', '', '', ''], answer: 'A' })
          }
        })
        base.grammarExRows = rows.length ? rows : [emptyGrammarEx()]
      }
    } else if (kyNang === 'Vocabulary') {
      base.vocabTheme = p.theme || ''
      base.vocabList = Array.isArray(p.vocabList) && p.vocabList.length
        ? p.vocabList.map((v: any) => ({ word: v.word||'', meaning: v.meaning||'', example: v.example||'' }))
        : [emptyVocabRow()]
    }
  } catch { /* keep defaults */ }
  return base
}


const buildContentFromExtra = (cat: string, ex: FormExtra): string => {
  if (cat === 'Reading')   return JSON.stringify({ passage: ex.passage, vocab: ex.vocab, questions: ex.readingQuestions })
  if (cat === 'Listening') return JSON.stringify({ objectives: ex.objectives, questions: ex.listenQuestions })
  if (cat === 'Speaking')  return JSON.stringify({ topics: ex.speakingTopics, level: ex.speakingLevel, phrases: ex.speakingPhrases, tips: ex.speakingTips })
  if (cat === 'Writing')   return JSON.stringify({ prompt: ex.writingPrompt, sentences: ex.writingSentences.filter(s => s.trim()), samples: ex.writingSamples })
  if (cat === 'Grammar') {
    // ── UPDATED: serialize exercises as array of objects ─────────────────
    const exercises = ex.grammarExRows.filter(r =>
      r.question.trim() && r.options.some(o => o.trim())
    )
    return JSON.stringify({ subtitle: ex.grammarSubtitle, explanation: ex.grammarExplanation, exercises })
  }
  if (cat === 'Vocabulary') return JSON.stringify({ theme: ex.vocabTheme, vocabList: ex.vocabList.filter(v => v.word.trim() && v.meaning.trim()) })
  return '{}'
}


const statusClass = (s: string) =>
  s === 'Hoạt động' ? styles.statusActive : s === 'Ẩn' ? styles.statusHidden : styles.statusPending


type PageMode = 'list' | 'add' | 'view' | 'edit'

const GRAMMAR_OPTS = ['A', 'B', 'C', 'D'] as const

// Helper: lấy text option theo chữ cái đáp án — tránh lỗi TypeScript tuple index
const getOptText = (row: GrammarExRow): string => {
  const map: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 }
  const idx = map[row.answer] ?? 0
  return row.options[idx as 0 | 1 | 2 | 3] ?? ''
}

const KyNangPage = () => {
  const [lessons, setLessons]           = useState<BaiHocMo[]>([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState("")
  const [skillFilter, setSkillFilter]   = useState("Tất cả")
  const [statusFilter, setStatusFilter] = useState<"Tất cả" | ApprovalStatus>("Tất cả")

  const [pageMode, setPageMode]             = useState<PageMode>('list')
  const [selectedLesson, setSelectedLesson] = useState<BaiHocMo | null>(null)

  const [activeCefr, setActiveCefr]   = useState<CefrLevel>('B1')
  const [newLesson, setNewLesson]     = useState({ title: "", category: "Reading", level: "Beginner", desc: "" })
  const [extra, setExtra]             = useState<FormExtra>(emptyExtra())
  const [uploading, setUploading]     = useState(false)
  const [uploadedFileObjects, setUploadedFileObjects] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [editActiveCefr, setEditActiveCefr] = useState<CefrLevel>('B1')
  const [editLesson, setEditLesson]         = useState({ title: "", category: "Reading", level: "Beginner", desc: "", status: "Chờ duyệt" as ApprovalStatus })
  const [editExtra, setEditExtra]           = useState<FormExtra>(emptyExtra())
  const [editUploading, setEditUploading]   = useState(false)
  const [editUploadedFileObjects, setEditUploadedFileObjects] = useState<File[]>([])
  const editFileInputRef = useRef<HTMLInputElement | null>(null)

  const [toast, setToast]         = useState("")
  const [toastType, setToastType] = useState<"success" | "warn">("success")

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteMessage, setDeleteMessage]     = useState('')
  const [deleteAction, setDeleteAction]       = useState<(() => Promise<void>) | null>(null)

  const confirmAction = (msg: string, action: () => Promise<void>) => {
    setDeleteMessage(msg); setDeleteAction(() => action); setShowDeleteModal(true)
  }
  const showToast = (msg: string, type: "success" | "warn" = "success") => {
    setToast(msg); setToastType(type); setTimeout(() => setToast(""), 2500)
  }

  const goTo = (mode: PageMode) => {
    setPageMode(mode); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goBack = () => goTo('list')

  const loadLessons = () => {
    setLoading(true)
    fetch(`${API}/baihocmo`).then(r => r.json())
      .then(data => setLessons(Array.isArray(data) ? data : []))
      .catch(() => showToast('Lỗi tải dữ liệu', 'warn'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { loadLessons() }, [])

  const filtered = lessons.filter(item => {
    const ms  = item.TieuDe?.toLowerCase().includes(search.toLowerCase()) || item.TenNguoiTao?.toLowerCase().includes(search.toLowerCase())
    const mk  = skillFilter === "Tất cả" || item.KyNang === skillFilter
    const mst = statusFilter === "Tất cả" || item.TrangThai === statusFilter
    return ms && mk && mst
  })

  const totalLesson   = lessons.length
  const activeLesson  = lessons.filter(i => i.TrangThai === "Hoạt động").length
  const pendingLesson = lessons.filter(i => i.TrangThai === "Chờ duyệt").length
  const teacherCount  = new Set(lessons.map(i => i.TenNguoiTao).filter(Boolean)).size

  const uploadFileToServer = async (file: File): Promise<string> => {
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch(`${API}/upload`, { method: 'POST', body: fd })
    return (await res.json()).url || ''
  }

  const openAddPage = () => {
    setNewLesson({ title: "", category: "Reading", level: "Beginner", desc: "" })
    setExtra(emptyExtra()); setUploadedFileObjects([]); setActiveCefr('B1')
    goTo('add')
  }

  const openViewPage = (item: BaiHocMo) => {
    setSelectedLesson(item); goTo('view')
  }

  const openEditPage = (item: BaiHocMo) => {
    setSelectedLesson(item)
    setEditLesson({ title: item.TieuDe, category: item.KyNang, level: item.CapDo, desc: item.MoTa||'', status: item.TrangThai })
    setEditExtra(parseNoiDungToExtra(item.NoiDung, item.KyNang, item.LinkUrl))
    setEditActiveCefr('B1'); setEditUploadedFileObjects([])
    goTo('edit')
  }

  const handleAdd = async () => {
    if (!newLesson.title.trim()) { alert("Vui lòng nhập tiêu đề!"); return }
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    try {
      setUploading(true)
      let fileUrl = ''
      if (uploadedFileObjects.length > 0) { showToast('Đang upload...'); fileUrl = await uploadFileToServer(uploadedFileObjects[0]) }
      await fetch(`${API}/baihocmo`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ TieuDe: newLesson.title, MoTa: newLesson.desc, KyNang: newLesson.category, CapDo: newLesson.level, LoaiBaiHoc: newLesson.category, NoiDung: buildContentFromExtra(newLesson.category, extra), LinkUrl: extra.linkUrl, FileUrl: fileUrl, MaNguoiDung: user.MaNguoiDung || 6 })
      })
      showToast("Đã thêm bài học – đang chờ duyệt"); goBack(); loadLessons()
    } catch { showToast('Lỗi khi thêm bài', 'warn') }
    finally { setUploading(false) }
  }

  const handleSaveEdit = async () => {
    if (!selectedLesson) return
    try {
      setEditUploading(true)
      let fileUrl = selectedLesson.FileUrl || ''
      if (editUploadedFileObjects.length > 0) { showToast('Đang upload...'); fileUrl = await uploadFileToServer(editUploadedFileObjects[0]) }
      await fetch(`${API}/baihocmo/${selectedLesson.MaBaiHocMo}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ TieuDe: editLesson.title, MoTa: editLesson.desc, KyNang: editLesson.category, CapDo: editLesson.level, LoaiBaiHoc: editLesson.category, NoiDung: buildContentFromExtra(editLesson.category, editExtra), LinkUrl: editExtra.linkUrl, FileUrl: fileUrl, TrangThai: editLesson.status })
      })
      showToast("Đã lưu thay đổi!"); goBack(); loadLessons()
    } catch { showToast('Lỗi khi lưu', 'warn') }
    finally { setEditUploading(false) }
  }

  const handleDelete = (id: number, title: string) => {
    confirmAction(`Bạn có chắc chắn muốn xóa bài học "${title}" không?`, async () => {
      await fetch(`${API}/baihocmo/${id}`, { method: 'DELETE' }); showToast("Đã xóa!", "warn"); loadLessons()
    })
  }

  const handleToggleStatus = async (item: BaiHocMo) => {
    const next: ApprovalStatus = item.TrangThai === 'Hoạt động' ? 'Ẩn' : 'Hoạt động'
    try {
      await fetch(`${API}/baihocmo/${item.MaBaiHocMo}/duyet`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ TrangThai: next }) })
      showToast(`Đã ${next === 'Hoạt động' ? 'bật' : 'ẩn'} bài học!`); loadLessons()
    } catch { showToast('Lỗi', 'warn') }
  }

  const formatSize = (b: number) => b < 1024 ? b+' B' : b < 1048576 ? (b/1024).toFixed(1)+' KB' : (b/1048576).toFixed(1)+' MB'

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const files = e.target.files; if (!files) return
    const fa = Array.from(files)
    const mapped = fa.map(f => ({ name: f.name, size: formatSize(f.size), type: f.type }))
    if (isEdit) { setEditUploadedFileObjects(p => [...p, ...fa]); setEditExtra(ex => ({ ...ex, uploadedFiles: [...ex.uploadedFiles, ...mapped] })) }
    else        { setUploadedFileObjects(p => [...p, ...fa]);     setExtra(ex => ({ ...ex, uploadedFiles: [...ex.uploadedFiles, ...mapped] })) }
    e.target.value = ''
  }

  const fileIcon = (t: string) => t.includes('pdf') ? '📄' : t.includes('audio') ? '🎵' : t.includes('video') ? '🎬' : t.includes('image') ? '🖼️' : '📎'

  const uploadAccept: Record<string, string> = {
    Reading:    '.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp',
    Listening:  '.mp3,.wav,.ogg,.m4a',
    Speaking:   '.mp3,.wav,.ogg,.mp4,.mov',
    Writing:    '.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp',
    Grammar:    '.pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp',
    Vocabulary: '.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp',
  }
  const uploadLabel: Record<string, string> = {
    Reading: 'PDF / Word / Hình ảnh', Listening: 'File âm thanh',
    Speaking: 'File âm thanh / video', Writing: 'PDF / Word / Hình ảnh',
    Grammar: 'PDF / PPT / Hình ảnh', Vocabulary: 'PDF / Word / Hình ảnh',
  }

  // ── updaters ─────────────────────────────────────────────────────────────
  const updVocab     = (i: number, f: keyof VocabRow, v: string)       => setExtra(e => { const a=[...e.vocab]; a[i]={...a[i],[f]:v}; return {...e,vocab:a} })
  const updVocabList = (i: number, f: keyof VocabRow, v: string)       => setExtra(e => { const a=[...e.vocabList]; a[i]={...a[i],[f]:v}; return {...e,vocabList:a} })
  const updLQ        = (i: number, f: keyof Omit<QuestionRow,'options'>, v: string) => setExtra(e => { const a=[...e.listenQuestions]; a[i]={...a[i],[f]:v}; return {...e,listenQuestions:a} })
  const updLQOpt     = (i: number, oi: number, v: string) => setExtra(e => {
  const a = [...e.listenQuestions]
  const opts = [...a[i].options] as [string,string,string,string]
  opts[oi] = v
  a[i] = { ...a[i], options: opts }
  return { ...e, listenQuestions: a }
})
  const updRQ        = (i: number, f: keyof ReadingQRow, v: string)    => setExtra(e => { const a=[...e.readingQuestions]; a[i]={...a[i],[f]:v}; return {...e,readingQuestions:a} })
  const updObj       = (i: number, v: string) => setExtra(e => { const a=[...e.objectives]; a[i]=v; return {...e,objectives:a} })
  const updPhrase    = (i: number, f: keyof SpeakingPhrase, v: string) => setExtra(e => { const a=[...e.speakingPhrases]; a[i]={...a[i],[f]:v}; return {...e,speakingPhrases:a} })
  const updGrEx      = (i: number, f: keyof Omit<GrammarExRow,'options'>, v: string) => setExtra(e => { const a=[...e.grammarExRows]; a[i]={...a[i],[f]:v}; return {...e,grammarExRows:a} })
  // ── NEW: update individual option ────────────────────────────────────────
  const updGrExOpt   = (i: number, oi: number, v: string) => setExtra(e => {
    const a = [...e.grammarExRows]
    const opts = [...a[i].options] as [string,string,string,string]
    opts[oi] = v
    a[i] = { ...a[i], options: opts }
    return { ...e, grammarExRows: a }
  })

  const eUpdVocab     = (i: number, f: keyof VocabRow, v: string)       => setEditExtra(e => { const a=[...e.vocab]; a[i]={...a[i],[f]:v}; return {...e,vocab:a} })
  const eUpdVocabList = (i: number, f: keyof VocabRow, v: string)       => setEditExtra(e => { const a=[...e.vocabList]; a[i]={...a[i],[f]:v}; return {...e,vocabList:a} })
  const eUpdLQ        = (i: number, f: keyof Omit<QuestionRow,'options'>, v: string) => setEditExtra(e => { const a=[...e.listenQuestions]; a[i]={...a[i],[f]:v}; return {...e,listenQuestions:a} })
  const eUpdLQOpt     = (i: number, oi: number, v: string) => setEditExtra(e => {
  const a = [...e.listenQuestions]
  const opts = [...a[i].options] as [string,string,string,string]
  opts[oi] = v
  a[i] = { ...a[i], options: opts }
  return { ...e, listenQuestions: a }
})
  const eUpdRQ        = (i: number, f: keyof ReadingQRow, v: string)    => setEditExtra(e => { const a=[...e.readingQuestions]; a[i]={...a[i],[f]:v}; return {...e,readingQuestions:a} })
  const eUpdObj       = (i: number, v: string) => setEditExtra(e => { const a=[...e.objectives]; a[i]=v; return {...e,objectives:a} })
  const eUpdPhrase    = (i: number, f: keyof SpeakingPhrase, v: string) => setEditExtra(e => { const a=[...e.speakingPhrases]; a[i]={...a[i],[f]:v}; return {...e,speakingPhrases:a} })
  const eUpdGrEx      = (i: number, f: keyof Omit<GrammarExRow,'options'>, v: string) => setEditExtra(e => { const a=[...e.grammarExRows]; a[i]={...a[i],[f]:v}; return {...e,grammarExRows:a} })
  // ── NEW: edit mode option updater ─────────────────────────────────────────
  const eUpdGrExOpt   = (i: number, oi: number, v: string) => setEditExtra(e => {
    const a = [...e.grammarExRows]
    const opts = [...a[i].options] as [string,string,string,string]
    opts[oi] = v
    a[i] = { ...a[i], options: opts }
    return { ...e, grammarExRows: a }
  })


  // ── UPLOAD SECTION ──────────────────────────────────────────────────────
  const renderUploadSection = (isEdit = false) => {
    const cat      = isEdit ? editLesson.category : newLesson.category
    const exData   = isEdit ? editExtra : extra
    const accept   = uploadAccept[cat] || '*'
    const label    = uploadLabel[cat]  || 'Tài liệu'
    const fRef     = isEdit ? editFileInputRef : fileInputRef
    const setEx    = isEdit ? setEditExtra : setExtra
    const setObjs  = isEdit ? setEditUploadedFileObjects : setUploadedFileObjects
    const fileObjs = isEdit ? editUploadedFileObjects : uploadedFileObjects

    const isImageFile = (type: string) => type.startsWith('image/')

    return (
      <div>
        <div className={styles.secHeading}>📁 Tải file lên</div>
        {isEdit && selectedLesson?.FileUrl && (
          <div className={styles.currentFileBox}>
            <span>📄</span>
            <span className={styles.currentFileLabel}>File hiện tại: {selectedLesson.FileUrl.split('/').pop()}</span>
            <button
              className={styles.uploadFileRemoveBtn}
              onClick={() => {
                setSelectedLesson((prev: any) => ({ ...prev, FileUrl: null }))
                setEx(ex => ({ ...ex, uploadedFiles: [] }))
                setObjs([])
              }}
            >✕</button>
          </div>
        )}
        <p className={styles.uploadHint}>Định dạng: <strong>{accept}</strong></p>
        {exData.uploadedFiles.length > 0 && (
          <div className={styles.uploadFileList}>
            {exData.uploadedFiles.map((f, i) => {
              const fileObj    = fileObjs[i]
              const previewUrl = fileObj && isImageFile(f.type) ? URL.createObjectURL(fileObj) : null
              return (
                <div key={i} className={styles.uploadFileItem}>
                  {previewUrl ? (
                    <img src={previewUrl} alt={f.name}
                      style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid #e2e8f0' }} />
                  ) : (
                    <span className={styles.uploadFileIcon}>{fileIcon(f.type)}</span>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className={styles.uploadFileName} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</p>
                    <p className={styles.uploadFileSize}>{f.size}</p>
                  </div>
                  <button className={styles.uploadFileRemoveBtn}
                    onClick={() => {
                      setEx(ex => ({ ...ex, uploadedFiles: ex.uploadedFiles.filter((_, j) => j !== i) }))
                      setObjs(p => p.filter((_, j) => j !== i))
                    }}>✕</button>
                </div>
              )
            })}
          </div>
        )}
        <div className={styles.uploadZone}
          onClick={() => fRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault()
            const fa = Array.from(e.dataTransfer.files)
            setObjs(p => [...p, ...fa])
            setEx(ex => ({ ...ex, uploadedFiles: [...ex.uploadedFiles, ...fa.map(f => ({ name: f.name, size: formatSize(f.size), type: f.type }))] }))
          }}>
          <div className={styles.uploadZoneIcon}>⬆️</div>
          <p className={styles.uploadZoneTitle}>Kéo thả file vào đây</p>
          <p className={styles.uploadZoneSub}>hoặc nhấn để chọn — {label}</p>
        </div>
        <input ref={fRef} type="file" multiple accept={accept} style={{ display: 'none' }} onChange={e => handleFileUpload(e, isEdit)} />
        <div className={styles.form}>
          <div className={styles.full}>
            <label>Hoặc nhập link (YouTube / Google Drive...)</label>
            <input className={styles.inp} placeholder="https://..." value={exData.linkUrl} onChange={e => setEx(ex => ({ ...ex, linkUrl: e.target.value }))} />
          </div>
        </div>
      </div>
    )
  }


  // ── VOCABULARY ──────────────────────────────────────────────────────────
  const renderVocabularyFields = (isEdit = false) => {
    const ex        = isEdit ? editExtra    : extra
    const setEx     = isEdit ? setEditExtra : setExtra
    const uVocList  = isEdit ? eUpdVocabList : updVocabList
    const filledCount = ex.vocabList.filter(v => v.word.trim() && v.meaning.trim()).length
    const isEnough    = filledCount >= 4
    const autoExample = (word: string, meaning: string) => word && meaning ? `The word "${word}" means "${meaning}" in Vietnamese.` : ''
    return (
      <>
        <div className={styles.secHeading}>📚 Thông tin bài học từ vựng</div>
        <div className={styles.form}>
          <div className={styles.full}>
            <label>Chủ đề từ vựng</label>
            <input className={styles.inp} placeholder="VD: Technology & Internet, Daily Life, Office..."
              value={ex.vocabTheme} onChange={e => setEx(ex2 => ({ ...ex2, vocabTheme: e.target.value }))} />
          </div>
        </div>
        <div className={styles.secHeading}>📋 Danh sách từ vựng</div>
        <div className={styles.hintBox}>
          <p className={styles.hintBoxTitle}>📌 Lưu ý</p>
          <ul className={styles.hintBoxList}>
            <li>Sinh viên sẽ thấy bảng từ vựng 2 cột: <strong>Từ vựng</strong> | <strong>Nghĩa tiếng Việt</strong></li>
            <li>Phần <strong>Ví dụ sử dụng</strong> hiển thị bên dưới — có thể để trống (tự tạo từ từ + nghĩa)</li>
            <li>Bài luyện tập: quiz <em>"What is the meaning of...?"</em> — 4 đáp án A/B/C/D</li>
            <li>Cần tối thiểu <strong>4 từ</strong> để tạo đủ đáp án nhiễu cho sinh viên</li>
          </ul>
        </div>
        {!isEnough && (
          <div className={styles.warnBanner}>
            <span>⚠️</span>
            <div><span className={styles.warnBannerTitle}>Cần thêm từ vựng! </span><span className={styles.warnBannerSub}>Đã điền: <strong>{filledCount}</strong>/4 từ tối thiểu.</span></div>
          </div>
        )}
        {isEnough && (
          <div className={styles.successBanner}>
            <span>✅</span>
            <span className={styles.successBannerText}>
              <strong>{filledCount} từ</strong> — đủ để tạo bài luyện tập
              {filledCount > 8 && <span className={styles.successBannerBlue}> · Hệ thống chọn ngẫu nhiên 8 câu</span>}
            </span>
          </div>
        )}
        {filledCount > 0 && (
          <div className={styles.vocabPreviewTable}>
            <div className={styles.vocabPreviewHeader}><span>Từ vựng</span><span>Nghĩa tiếng Việt</span></div>
            {ex.vocabList.filter(v => v.word.trim() && v.meaning.trim()).map((v, i) => (
              <div key={i} className={i%2===0 ? styles.vocabPreviewRowEven : styles.vocabPreviewRowOdd}>
                <span className={styles.vocabPreviewWord}>{i+1}. {v.word}</span>
                <span className={styles.vocabPreviewMeaning}>{v.meaning}</span>
              </div>
            ))}
          </div>
        )}
        {ex.vocabList.map((v, i) => {
          const filled = v.word.trim() && v.meaning.trim()
          return (
            <div key={i} className={`${styles.vocabCard} ${filled ? styles.vocabCardFilled : ''}`}>
              <div className={styles.vocabCardHeader}>
                <div className={styles.vocabCardLeft}>
                  <span className={`${styles.vocabIndexBadge} ${filled ? styles.vocabIndexBadgeFilled : ''}`}>{filled ? `✓ ${i+1}` : i+1}</span>
                  {filled && <span className={styles.vocabFilledLabel}>{v.word}</span>}
                </div>
                <button className={styles.rmBtnRed} onClick={() => setEx(e => ({ ...e, vocabList: e.vocabList.filter((_,j) => j!==i) }))}>✕ Xóa</button>
              </div>
              <div className={styles.vocabFieldGrid}>
                <div>
                  <label className={styles.vocabFieldLabel}>Từ vựng (tiếng Anh)</label>
                  <input className={styles.inp} placeholder="VD: artificial intelligence" value={v.word} onChange={e => uVocList(i,'word',e.target.value)} />
                </div>
                <div>
                  <label className={styles.vocabFieldLabel}>Nghĩa tiếng Việt</label>
                  <input className={styles.inp} placeholder="VD: trí tuệ nhân tạo" value={v.meaning} onChange={e => uVocList(i,'meaning',e.target.value)} />
                </div>
              </div>
              <div>
                <label className={styles.vocabExLabel}>
                  💡 Ví dụ sử dụng
                  <span className={styles.vocabExOptional}>(tuỳ chọn — để trống sẽ tự tạo)</span>
                </label>
                <input className={`${styles.inp} ${v.example ? styles.inpBlue : ''}`}
                  placeholder={filled ? autoExample(v.word, v.meaning) : 'VD: The word "..." means "..." in Vietnamese.'}
                  value={v.example} onChange={e => uVocList(i,'example',e.target.value)} />
                {filled && !v.example && <p className={styles.vocabAutoHint}>→ Tự tạo: <em>{autoExample(v.word, v.meaning)}</em></p>}
              </div>
            </div>
          )
        })}
        <button className={styles.addRowBtn} onClick={() => setEx(e => ({ ...e, vocabList: [...e.vocabList, emptyVocabRow()] }))}>+ Thêm từ vựng</button>
        {renderUploadSection(isEdit)}
      </>
    )
  }


  // ── WRITING ─────────────────────────────────────────────────────────────
  const renderWritingFields = (isEdit = false) => {
    const ex = isEdit ? editExtra : extra; const setEx = isEdit ? setEditExtra : setExtra
    const cefr = isEdit ? editActiveCefr : activeCefr; const setCefr = isEdit ? setEditActiveCefr : setActiveCefr
    const updSent = (i: number, v: string) => setEx(e => { const a=[...e.writingSentences]; a[i]=v; return {...e,writingSentences:a} })
    return (
      <>
        <div className={styles.secHeading}>✍️ Đề bài (Writing Prompt)</div>
        <div className={styles.form}>
          <div className={styles.full}>
            <label>Yêu cầu đề bài <span style={{ color: 'red' }}>*</span></label>
            <input className={styles.inp} placeholder="VD: Luyện viết thư xin việc chính thức bằng tiếng Anh"
              value={ex.writingPrompt} onChange={e => setEx(ex2 => ({ ...ex2, writingPrompt: e.target.value }))} />
          </div>
        </div>
        <div className={styles.secHeading}>🔀 Các câu luyện tập sắp xếp (Drag & Drop)</div>
        <div className={styles.hintBox}>
          <p className={styles.hintBoxTitle}>📌 Cách hoạt động</p>
          <ul className={styles.hintBoxList}>
            <li>Nhập từng câu theo <strong>đúng thứ tự</strong> tạo thành đoạn văn hoàn chỉnh</li>
            <li>Hệ thống sẽ <strong>tự xáo trộn</strong> thứ tự khi hiển thị cho sinh viên</li>
            <li>Sinh viên kéo thả sắp xếp lại → nộp bài → nhận điểm tự động</li>
            <li><strong>Thứ tự nhập = đáp án đúng</strong></li>
          </ul>
        </div>
        <div className={`${styles.rowGridHeader} ${styles.rowGridHeader3}`}>
          <span style={{ textAlign: 'center' }}>STT</span><span>Nội dung câu (tiếng Anh)</span><span />
        </div>
        {ex.writingSentences.map((sent, i) => (
          <div key={i} className={styles.rowGridWriting} style={{ alignItems: 'flex-start' }}>
            <div className={styles.writingSentenceNum}>{i+1}</div>
            <textarea className={styles.inp} style={{ height: 58, resize: 'vertical', lineHeight: 1.5 }}
              placeholder={`Câu ${i+1}`} value={sent} onChange={e => updSent(i, e.target.value)} />
            <button className={styles.rmBtn} style={{ marginTop: 6 }} onClick={() => setEx(e => ({ ...e, writingSentences: e.writingSentences.filter((_,j) => j!==i) }))}>✕</button>
          </div>
        ))}
        {ex.writingSentences.some(s => s.trim()) && (
          <div className={styles.writingPreview}>
            <span className={styles.writingPreviewTitle}>👁 Preview đoạn văn đúng thứ tự:</span>
            {ex.writingSentences.filter(s => s.trim()).map((s, i) => (
              <div key={i} className={styles.writingPreviewItem}>
                <span className={styles.writingPreviewNum}>{i+1}</span>
                <span className={styles.writingPreviewText}>{s}</span>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <button className={styles.addRowBtn} onClick={() => setEx(e => ({ ...e, writingSentences: [...e.writingSentences, ''] }))}>+ Thêm câu</button>
          {ex.writingSentences.length > 1 && <button className={styles.addRowBtnRed} onClick={() => setEx(e => ({ ...e, writingSentences: e.writingSentences.slice(0,-1) }))}>− Bớt câu cuối</button>}
        </div>
        <div className={styles.secHeading}>📝 Bài mẫu theo cấp độ CEFR</div>
        <p className={styles.cefrTabHint}>Sinh viên xem sau khi nộp bài. Nên điền ít nhất <strong>B1</strong>.</p>
        <div className={styles.cefrTabBar}>
          {CEFR_LEVELS.map(lvl => {
            const c = cefrColor[lvl]; const isAct = cefr === lvl; const hasTxt = !!ex.writingSamples[lvl]
            return (
              <button key={lvl} onClick={() => setCefr(lvl)} className={styles.cefrTabBtn}
                style={isAct ? { border: `2px solid ${c.border}`, background: c.bg, color: c.color } : {}}>
                {lvl}
                {lvl === 'B1' && !hasTxt && <span className={styles.cefrStar}>★</span>}
                {hasTxt && <span className={styles.cefrDot} style={{ background: c.color }} />}
              </button>
            )
          })}
        </div>
        {CEFR_LEVELS.map(lvl => {
          const c = cefrColor[lvl]
          return (
            <div key={lvl} style={{ display: cefr === lvl ? 'block' : 'none' }}>
              <div className={styles.cefrLevelHeader}>
                <span className={styles.cefrTabBtn} style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, cursor: 'default', padding: '3px 12px' }}>{lvl}</span>
                <span className={styles.cefrLevelDesc}>{cefrDesc[lvl]}</span>
                {lvl === 'B1' && <span className={styles.cefrDefaultBadge}>Mặc định hiển thị</span>}
              </div>
              <textarea className={styles.inp} style={{ height: 160, resize: 'vertical', lineHeight: 1.6 }}
                placeholder={`Nhập bài mẫu cấp ${lvl}...`} value={ex.writingSamples[lvl]}
                onChange={e => setEx(ex2 => ({ ...ex2, writingSamples: { ...ex2.writingSamples, [lvl]: e.target.value } }))} />
            </div>
          )
        })}
        {renderUploadSection(isEdit)}
      </>
    )
  }


  // ── GRAMMAR (UPDATED: A/B/C/D multiple choice) ──────────────────────────
  const renderGrammarFields = (isEdit = false) => {
    const ex      = isEdit ? editExtra    : extra
    const setEx   = isEdit ? setEditExtra : setExtra
    const uGrEx   = isEdit ? eUpdGrEx    : updGrEx
    const uGrExOpt = isEdit ? eUpdGrExOpt : updGrExOpt

    return (
      <>
        <div className={styles.secHeading}>📐 Thông tin ngữ pháp</div>
        <div className={styles.form}>
          <div className={styles.full}>
            <label>Tiêu đề phụ</label>
            <input className={styles.inp}
              placeholder="VD: Future Tenses, Must vs Have to..."
              value={ex.grammarSubtitle}
              onChange={e => setEx(ex2 => ({ ...ex2, grammarSubtitle: e.target.value }))} />
          </div>
          <div className={styles.full}>
            <label>Lý thuyết &amp; Ví dụ</label>
            <textarea className={styles.inp} style={{ height: 100, resize: 'vertical' }}
              placeholder="Giải thích ngữ pháp, ví dụ minh hoạ..."
              value={ex.grammarExplanation}
              onChange={e => setEx(ex2 => ({ ...ex2, grammarExplanation: e.target.value }))} />
          </div>
        </div>

        <div className={styles.secHeading}>✏️ Câu hỏi trắc nghiệm (A / B / C / D)</div>
        <div className={styles.hintBox}>
          <p className={styles.hintBoxTitle}>📌 Cách nhập</p>
          <ul className={styles.hintBoxList}>
            <li>Nhập câu hỏi, dùng <code style={{ background: '#fde8d4', padding: '1px 5px', borderRadius: 4 }}>___</code> để đánh dấu chỗ trống</li>
            <li>Điền nội dung cho 4 lựa chọn A / B / C / D</li>
            <li>Chọn đáp án đúng bằng cách nhấn vào radio button bên trái</li>
          </ul>
        </div>

        {ex.grammarExRows.map((row, i) => (
          <div key={i} className={styles.qBlock}>
            {/* Header câu */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className={styles.qBlockTitle} style={{ letterSpacing: 1 }}>CÂU {i + 1}</span>
              <button className={styles.rmBtnRed}
                onClick={() => setEx(e => ({ ...e, grammarExRows: e.grammarExRows.filter((_, j) => j !== i) }))}>
                ✕ Xóa
              </button>
            </div>

            {/* Câu hỏi */}
            <div className={styles.form} style={{ marginBottom: 12 }}>
              <div className={styles.full}>
                <label>Câu hỏi</label>
                <input className={styles.inp}
                  placeholder="VD: I think it ___ (rain) tomorrow."
                  value={row.question}
                  onChange={e => uGrEx(i, 'question', e.target.value)} />
              </div>
            </div>

            {/* 4 lựa chọn A/B/C/D */}
            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#555', marginBottom: 8, display: 'block' }}>
              Lựa chọn &amp; đáp án đúng <span style={{ fontWeight: 400, color: '#94a3b8' }}>(nhấn radio để chọn đáp án đúng)</span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {GRAMMAR_OPTS.map((opt, oi) => {
                const isSelected = row.answer === opt
                return (
                  <div key={opt} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {/* Radio */}
                    <input
                      type="radio"
                      name={`grammar-ans-${isEdit ? 'e' : 'a'}-${i}`}
                      checked={isSelected}
                      onChange={() => uGrEx(i, 'answer', opt)}
                      style={{ accentColor: '#22c55e', width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }}
                    />
                    {/* Badge chữ cái */}
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                      fontSize: 12, fontWeight: 700,
                      background: isSelected ? '#dcfce7' : '#f1f5f9',
                      color: isSelected ? '#16a34a' : '#64748b',
                      border: `2px solid ${isSelected ? '#86efac' : '#e2e8f0'}`,
                      transition: 'all .15s',
                    }}>{opt}</span>
                    {/* Input nội dung */}
                    <input
                      className={`${styles.inp} ${isSelected ? styles.inpGreen : ''}`}
                      style={{ flex: 1, margin: 0 }}
                      placeholder={`Nhập lựa chọn ${opt}...`}
                      value={row.options[oi]}
                      onChange={e => uGrExOpt(i, oi, e.target.value)}
                    />
                  </div>
                )
              })}
            </div>

            {/* Preview đáp án đúng */}
            {row.answer && getOptText(row).trim() && (
              <div style={{
                marginTop: 10, padding: '7px 12px', borderRadius: 8,
                background: '#f0fdf4', border: '1px solid #bbf7d0',
                fontSize: 12.5, color: '#15803d', display: 'flex', alignItems: 'center', gap: 6
              }}>
                <span>✅</span>
                <span>Đáp án đúng: <strong>{row.answer}</strong> — {getOptText(row)}</span>
              </div>
            )}
          </div>
        ))}

        <button className={styles.addRowBtn}
          onClick={() => setEx(e => ({ ...e, grammarExRows: [...e.grammarExRows, emptyGrammarEx()] }))}>
          + Thêm câu hỏi
        </button>
        {renderUploadSection(isEdit)}
      </>
    )
  }


  // ── SKILL FIELDS dispatcher ─────────────────────────────────────────────
  const renderSkillFields = (isEdit = false) => {
    const cat   = isEdit ? editLesson.category : newLesson.category
    const ex    = isEdit ? editExtra : extra
    const setEx = isEdit ? setEditExtra : setExtra
    const uVocab  = isEdit ? eUpdVocab  : updVocab
    const uLQ     = isEdit ? eUpdLQ     : updLQ
    const uRQ     = isEdit ? eUpdRQ     : updRQ
    const uObj    = isEdit ? eUpdObj    : updObj
    const uPhrase = isEdit ? eUpdPhrase : updPhrase

    if (cat === 'Writing')    return renderWritingFields(isEdit)
    if (cat === 'Grammar')    return renderGrammarFields(isEdit)
    if (cat === 'Vocabulary') return renderVocabularyFields(isEdit)

    if (cat === 'Reading') return (
      <>
        <div className={styles.secHeading}>📖 Bài đọc (Reading Passage)</div>
        <div className={styles.form}>
          <div className={styles.full}>
            <label>Đoạn văn</label>
            <textarea className={styles.inp} style={{ height: 110, resize: 'vertical' }}
              placeholder="Nhập đoạn văn tiếng Anh..." value={ex.passage}
              onChange={e => setEx(ex2 => ({ ...ex2, passage: e.target.value }))} />
          </div>
        </div>
        <div className={styles.secHeading}>📝 Từ vựng</div>
        <div className={styles.readingVocabHeader}>
          <span>Từ vựng</span>
          <span>/Nghĩa tiếng Việt</span>
          <span>/Giải thích (tiếng Anh)</span>
          <span />
        </div>
        {ex.vocab.map((v, i) => (
          <div key={i} className={styles.readingVocabRow}>
            <input className={styles.inp} placeholder="Nhập từ Tiếng Anh"
              value={v.word} onChange={e => uVocab(i, 'word', e.target.value)} />
            <input className={styles.inp} placeholder="Nghĩa Tiếng Việt"
              value={v.meaning} onChange={e => uVocab(i, 'meaning', e.target.value)} />
            <input className={styles.inp} placeholder="Dịch nghĩa theo Tiếng Anh"
              value={v.example} onChange={e => uVocab(i, 'example', e.target.value)} />
            <button className={styles.rmBtn}
              onClick={() => setEx(e => ({ ...e, vocab: e.vocab.filter((_,j) => j!==i) }))}>✕</button>
          </div>
        ))}
        <button className={styles.addRowBtn}
          onClick={() => setEx(e => ({ ...e, vocab: [...e.vocab, emptyVocabRow()] }))}>
          + Thêm từ vựng
        </button>
        <div className={styles.secHeading}>❓ Câu hỏi &amp; Đáp án</div>
        {ex.readingQuestions.map((q, i) => (
          <div key={i} className={styles.qBlock}>
            <div className={styles.qBlockTitle}>Câu {i+1}</div>
            <div className={styles.form} style={{ marginBottom: 0 }}>
              <div className={styles.full}><label>Câu hỏi</label><input className={styles.inp} value={q.text} onChange={e => uRQ(i,'text',e.target.value)} /></div>
              <div className={styles.full}><label>Đáp án</label><input className={`${styles.inp} ${styles.inpGreen}`} value={q.answer} onChange={e => uRQ(i,'answer',e.target.value)} /></div>
            </div>
            <button className={styles.rmBtnRed} style={{ marginTop: 8 }}
              onClick={() => setEx(e => ({ ...e, readingQuestions: e.readingQuestions.filter((_,j) => j!==i) }))}>✕ Xóa</button>
          </div>
        ))}
        <button className={styles.addRowBtn}
          onClick={() => setEx(e => ({ ...e, readingQuestions: [...e.readingQuestions, {text:'',answer:''}] }))}>
          + Thêm câu hỏi
        </button>
        {renderUploadSection(isEdit)}
      </>
    )

      if (cat === 'Listening') {
      const uLQOpt = isEdit ? eUpdLQOpt : updLQOpt
      return (
        <>
          <div className={styles.secHeading}>🎯 Mục tiêu bài nghe</div>
          {ex.objectives.map((o, i) => (
            <div key={i} className={styles.rowGrid1}>
              <input className={styles.inp} placeholder="VD: Hiểu hội thoại mua sắm cơ bản"
                value={o} onChange={e => uObj(i, e.target.value)} />
              <button className={styles.rmBtn}
                onClick={() => setEx(e => ({ ...e, objectives: e.objectives.filter((_,j) => j!==i) }))}>✕</button>
            </div>
          ))}
          <button className={styles.addRowBtn}
            onClick={() => setEx(e => ({ ...e, objectives: [...e.objectives, ''] }))}>
            + Thêm mục tiêu
          </button>

          <div className={styles.secHeading}>❓ Câu hỏi trắc nghiệm (A / B / C / D)</div>
          <div className={styles.hintBox}>
            <p className={styles.hintBoxTitle}>📌 Cách nhập</p>
            <ul className={styles.hintBoxList}>
              <li>Nhập câu hỏi về nội dung bài nghe</li>
              <li>Điền nội dung cho 4 lựa chọn A / B / C / D</li>
              <li>Chọn đáp án đúng bằng cách nhấn vào radio button bên trái</li>
            </ul>
          </div>

          {ex.listenQuestions.map((q, i) => (
            <div key={i} className={styles.qBlock}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                <span className={styles.qBlockTitle} style={{ letterSpacing:1 }}>CÂU {i+1}</span>
                <button className={styles.rmBtnRed}
                  onClick={() => setEx(e => ({ ...e, listenQuestions: e.listenQuestions.filter((_,j) => j!==i) }))}>
                  ✕ Xóa
                </button>
              </div>

              {/* Câu hỏi */}
              <div className={styles.form} style={{ marginBottom:12 }}>
                <div className={styles.full}>
                  <label>Câu hỏi</label>
                  <input className={styles.inp}
                    placeholder="VD: What does the man want to buy?"
                    value={q.text}
                    onChange={e => uLQ(i, 'text', e.target.value)} />
                </div>
              </div>

              {/* 4 lựa chọn A/B/C/D */}
              <label style={{ fontSize:12.5, fontWeight:600, color:'#555', marginBottom:8, display:'block' }}>
                Lựa chọn &amp; đáp án đúng{' '}
                <span style={{ fontWeight:400, color:'#94a3b8' }}>(nhấn radio để chọn đáp án đúng)</span>
              </label>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {GRAMMAR_OPTS.map((opt, oi) => {
                  const isSelected = q.answer === opt
                  return (
                    <div key={opt} style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <input
                        type="radio"
                        name={`listen-ans-${isEdit ? 'e' : 'a'}-${i}`}
                        checked={isSelected}
                        onChange={() => uLQ(i, 'answer', opt)}
                        style={{ accentColor:'#22c55e', width:16, height:16, cursor:'pointer', flexShrink:0 }}
                      />
                      <span style={{
                        display:'inline-flex', alignItems:'center', justifyContent:'center',
                        width:30, height:30, borderRadius:'50%', flexShrink:0,
                        fontSize:12, fontWeight:700,
                        background: isSelected ? '#dcfce7' : '#f1f5f9',
                        color: isSelected ? '#16a34a' : '#64748b',
                        border: `2px solid ${isSelected ? '#86efac' : '#e2e8f0'}`,
                        transition:'all .15s',
                      }}>{opt}</span>
                      <input
                        className={`${styles.inp} ${isSelected ? styles.inpGreen : ''}`}
                        style={{ flex:1, margin:0 }}
                        placeholder={`Nhập lựa chọn ${opt}...`}
                        value={q.options[oi]}
                        onChange={e => uLQOpt(i, oi, e.target.value)}
                      />
                    </div>
                  )
                })}
              </div>

              {/* Preview đáp án đúng */}
              {(() => {
                const map: Record<string,number> = { A:0, B:1, C:2, D:3 }
                const optText = q.options[map[q.answer] ?? 0] ?? ''
                return q.answer && optText.trim() ? (
                  <div style={{
                    marginTop:10, padding:'7px 12px', borderRadius:8,
                    background:'#f0fdf4', border:'1px solid #bbf7d0',
                    fontSize:12.5, color:'#15803d', display:'flex', alignItems:'center', gap:6
                  }}>
                    <span>✅</span>
                    <span>Đáp án đúng: <strong>{q.answer}</strong> — {optText}</span>
                  </div>
                ) : null
              })()}
            </div>
          ))}

          <button className={styles.addRowBtn}
            onClick={() => setEx(e => ({
              ...e,
              listenQuestions: [...e.listenQuestions, {
                text:'',
                options: ['','','',''] as [string,string,string,string],
                answer:'A'
              }]
            }))}>
            + Thêm câu hỏi
          </button>
          {renderUploadSection(isEdit)}
        </>
      )
    }

    if (cat === 'Speaking') return (
      <>
        <div className={styles.secHeading}>🎤 Thông tin bài luyện nói</div>
        <div className={styles.form}>
          <div className={styles.full}><label>Chủ đề</label><input className={styles.inp} placeholder="VD: Shopping, Job Interview..." value={ex.speakingTopics} onChange={e => setEx(ex2 => ({ ...ex2, speakingTopics: e.target.value }))} /></div>
          <div><label>Mức độ</label><select className={styles.inp} value={ex.speakingLevel} onChange={e => setEx(ex2 => ({ ...ex2, speakingLevel: e.target.value }))}><option value="Easy">Dễ</option><option value="Medium">Trung bình</option><option value="Hard">Khó</option></select></div>
          <div className={styles.full}><label>Gợi ý phát âm</label><input className={styles.inp} value={ex.speakingTips} onChange={e => setEx(ex2 => ({ ...ex2, speakingTips: e.target.value }))} /></div>
        </div>
        <div className={styles.secHeading}>🔊 Câu luyện nói</div>
        {ex.speakingPhrases.map((ph, i) => (<div key={i} className={styles.speakingCard2}><div className={styles.speakingCardHeader}><span className={styles.speakingCardLabel}>Câu {i+1}</span><button className={styles.rmBtnRed} onClick={() => setEx(e => ({ ...e, speakingPhrases: e.speakingPhrases.filter((_,j) => j!==i) }))}>✕ Xóa</button></div><div style={{ display:'flex', flexDirection:'column', gap:8 }}><div><label className={styles.speakingFieldLabel}>🇬🇧 Tiếng Anh</label><input className={styles.inp} value={ph.text} onChange={e => uPhrase(i,'text',e.target.value)} /></div><div><label className={styles.speakingFieldLabelBlue}>🔡 IPA</label><input className={`${styles.inp} ${styles.inpBlue}`} style={{ fontStyle:'italic' }} value={ph.phonetic} onChange={e => uPhrase(i,'phonetic',e.target.value)} /></div><div><label className={styles.speakingFieldLabel}>🇻🇳 Dịch nghĩa</label><input className={styles.inp} value={ph.translation} onChange={e => uPhrase(i,'translation',e.target.value)} /></div></div></div>))}
        <button className={styles.addRowBtn} onClick={() => setEx(ex2 => ({ ...ex2, speakingPhrases: [...ex2.speakingPhrases, emptyPhrase()] }))}>+ Thêm câu luyện nói</button>
        {renderUploadSection(isEdit)}
      </>
    )
    return null
  }


  // ── VIEW CONTENT renderers ──────────────────────────────────────────────
  const renderViewVocabulary = (parsed: any) => {
    const vocabList: VocabRow[] = Array.isArray(parsed.vocabList) ? parsed.vocabList : []
    const autoEx = (w: string, m: string) => `The word "${w}" means "${m}" in Vietnamese.`
    return (
      <>
        {parsed.theme && <div className={styles.vocabViewTheme}>{parsed.theme}</div>}
        {vocabList.length > 0 && (
          <>
            <div className={styles.vocabViewTable}>
              <div className={styles.vocabViewTableHeader}><span>Từ vựng</span><span>Nghĩa tiếng Việt</span></div>
              {vocabList.map((v, i) => (<div key={i} className={i%2===0 ? styles.vocabViewTableRowEven : styles.vocabViewTableRowOdd}><span className={styles.vocabViewWord}>{i+1}. {v.word}</span><span className={styles.vocabViewMeaning}>{v.meaning}</span></div>))}
            </div>
            {vocabList.some(v => v.word && v.meaning) && (
              <>{vocabList.filter(v => v.word && v.meaning).map((v, i) => (<div key={i} className={styles.vocabExSection}><div className={styles.vocabExWord}>{v.word}</div><div className={styles.vocabExMeaning}><span className={styles.vocabExArrow}>➡</span><span>{v.example || autoEx(v.word, v.meaning)}</span></div></div>))}</>
            )}
            <div className={styles.vocabQuizInfo}><span className={styles.vocabQuizLabel}>🎯 Bài luyện tập: </span><span className={styles.vocabQuizText}>Quiz trắc nghiệm "What is the meaning of...?" với {vocabList.length} từ — tối đa 8 câu hỏi</span></div>
          </>
        )}
      </>
    )
  }

  const renderViewWriting = (parsed: any) => (
    <>
      {parsed.prompt && (<><div className={styles.vSec}>✍️ Đề bài</div><div className={styles.vBox}>{parsed.prompt}</div></>)}
      {Array.isArray(parsed.sentences) && parsed.sentences.length > 0 && (<><div className={styles.vSec}>🔀 Câu luyện tập ({parsed.sentences.length} câu)</div><div className={styles.writingViewList}>{parsed.sentences.map((s: string, i: number) => (<div key={i} className={styles.writingViewItem}><span className={styles.writingViewNum}>{i+1}</span><span className={styles.writingViewText}>{s}</span></div>))}</div></>)}
      {parsed.samples && Object.entries(parsed.samples).some(([,v]) => v) && (<><div className={styles.vSec}>📝 Bài mẫu CEFR</div>{(Object.entries(parsed.samples) as [CefrLevel,string][]).filter(([,v]) => v).map(([lvl, txt]) => { const c=cefrColor[lvl]; return (<div key={lvl} className={styles.writingSampleTitle}><span className={styles.vTag} style={{ background:c.bg, color:c.color, border:`1px solid ${c.border}` }}>{lvl}</span><div className={`${styles.vBox} ${styles.writingSampleText}`}>{txt}</div></div>) })}</>)}
    </>
  )

  const renderViewContent = (lesson: BaiHocMo) => {
    const parsed = (() => { try { return JSON.parse(lesson.NoiDung || '{}') } catch { return {} } })()
    const ky = lesson.KyNang
    if (ky === 'Writing')    return renderViewWriting(parsed)
    if (ky === 'Vocabulary') return renderViewVocabulary(parsed)
    if (ky === 'Reading') return (
      <>
        {parsed.passage && (<><div className={styles.vSec}>📖 Bài đọc</div><div className={`${styles.vBox} ${styles.vBoxPreWrap}`}>{parsed.passage}</div></>)}
        {Array.isArray(parsed.vocab) && parsed.vocab.length > 0 && (
          <>
            <div className={styles.vSec}>📝 Từ vựng</div>
            <div className={styles.readingVocabViewHeader}>
              <span>Từ vựng</span><span>Nghĩa tiếng Việt</span><span>Giải thích (tiếng Anh)</span>
            </div>
            {parsed.vocab.map((v: any, i: number) => (
              <div key={i} className={styles.readingVocabViewRow}>
                <strong>{v.word}</strong>
                <span className={styles.readingVocabMeaning}>{v.meaning}</span>
                <span className={styles.readingVocabExample}>{v.example || '—'}</span>
              </div>
            ))}
          </>
        )}
        {Array.isArray(parsed.questions) && parsed.questions.length > 0 && (<><div className={styles.vSec}>❓ Câu hỏi</div>{parsed.questions.map((q: any, i: number) => (<div key={i} className={styles.vBox}><span className={styles.qBlockTitle}>Câu {i+1}. </span>{q.text||q}{q.answer && <div className={styles.answerText}>✅ {q.answer}</div>}</div>))}</>)}
      </>
    )
    if (ky === 'Listening') return (
      <>
        {Array.isArray(parsed.objectives) && parsed.objectives.length > 0 && (
          <>
            <div className={styles.vSec}>🎯 Mục tiêu</div>
            <ul style={{ margin:'0 0 8px', paddingLeft:20 }}>
              {parsed.objectives.map((o: string, i: number) => (
                <li key={i} style={{ fontSize:13, marginBottom:4 }}>{o}</li>
              ))}
            </ul>
          </>
        )}
        {Array.isArray(parsed.questions) && parsed.questions.length > 0 && (
          <>
            <div className={styles.vSec}>❓ Câu hỏi · Chọn đáp án đúng</div>
            <div className={styles.grammarViewList}>
              {parsed.questions.map((q: any, i: number) => (
                <div key={i} className={`${styles.vBox} ${styles.grammarViewItem}`} style={{ margin:0 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', gap:8, marginBottom:12 }}>
                    <span className={styles.grammarViewNum}>{i+1}</span>
                    <strong style={{ fontSize:14, lineHeight:1.5 }}>{q.text || q}</strong>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                    {GRAMMAR_OPTS.map((opt, oi) => {
                      const isCorrect = q.answer === opt
                      const optText = Array.isArray(q.options) ? (q.options[oi] || '') : ''
                      return (
                        <div key={opt} style={{
                          display:'flex', alignItems:'center', gap:10,
                          padding:'9px 14px', borderRadius:8,
                          background: isCorrect ? '#f0fdf4' : '#f8fafc',
                          border: `1px solid ${isCorrect ? '#86efac' : '#e2e8f0'}`,
                        }}>
                          <span style={{
                            display:'inline-flex', alignItems:'center', justifyContent:'center',
                            width:28, height:28, borderRadius:'50%',
                            fontSize:12, fontWeight:700, flexShrink:0,
                            background: isCorrect ? '#dcfce7' : '#f1f5f9',
                            color: isCorrect ? '#16a34a' : '#64748b',
                            border: `2px solid ${isCorrect ? '#86efac' : '#e2e8f0'}`,
                          }}>{opt}</span>
                          <span style={{
                            fontSize:13.5, flex:1,
                            color: isCorrect ? '#15803d' : '#374151',
                            fontWeight: isCorrect ? 600 : 400,
                          }}>{optText}</span>
                          {isCorrect && (
                            <span style={{
                              fontSize:12, color:'#16a34a', fontWeight:600,
                              background:'#dcfce7', padding:'2px 8px',
                              borderRadius:20, border:'1px solid #86efac', flexShrink:0,
                            }}>✅ Đúng</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </>
    )
    if (ky === 'Speaking') return (
      <>
        <div className={styles.vSec}>🎤 Thông tin</div>
        <div className={styles.speakingViewTags}>{parsed.topics && <span className={styles.speakingViewTopicTag}>📌 {parsed.topics}</span>}{parsed.level && <span className={styles.speakingViewLevelTag}>⚡ {parsed.level}</span>}</div>
        {parsed.tips && <div className={`${styles.vBox} ${styles.speakingViewTipBox}`}>💡 {parsed.tips}</div>}
        {Array.isArray(parsed.phrases) && parsed.phrases.length > 0 && (<><div className={styles.vSec}>🔊 Câu luyện nói</div>{parsed.phrases.map((p: any, i: number) => (<div key={i} className={styles.vBox}><div className={styles.speakingViewPhraseEn}>🇬🇧 {p.text}</div>{p.phonetic && <div className={styles.speakingViewPhrasePho}>/{p.phonetic}/</div>}{p.translation && <div className={styles.speakingViewPhraseVi}>🇻🇳 {p.translation}</div>}</div>))}</>)}
      </>
    )

    // ── GRAMMAR VIEW (UPDATED: render A/B/C/D options) ────────────────────
    if (ky === 'Grammar') return (
      <>
        {parsed.subtitle && (
          <><div className={styles.vSec}>📐 Tiêu đề phụ</div>
          <div className={styles.vBox} style={{ fontWeight: 600 }}>{parsed.subtitle}</div></>
        )}
        {parsed.explanation && (
          <><div className={styles.vSec}>📖 Lý thuyết</div>
          <div className={`${styles.vBox} ${styles.vBoxPreWrap18}`}>{parsed.explanation}</div></>
        )}
        {Array.isArray(parsed.exercises) && parsed.exercises.length > 0 && (
          <>
            <div className={styles.vSec}>
              ✏️ Bài tập ({parsed.exercises.length} câu) · Chọn đáp án đúng
            </div>
            <div className={styles.grammarViewList}>
              {parsed.exercises.map((ex: any, i: number) => (
                <div key={i} className={`${styles.vBox} ${styles.grammarViewItem}`} style={{ margin: 0 }}>
                  {/* Số thứ tự + câu hỏi */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
                    <span className={styles.grammarViewNum}>{i + 1}</span>
                    <strong style={{ fontSize: 14, lineHeight: 1.5 }}>{ex.question}</strong>
                  </div>
                  {/* Các lựa chọn A/B/C/D */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {GRAMMAR_OPTS.map((opt, oi) => {
                      const isCorrect = ex.answer === opt
                      const optText   = Array.isArray(ex.options) ? (ex.options[oi] || '') : ''
                      return (
                        <div key={opt} style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '9px 14px', borderRadius: 8,
                          background: isCorrect ? '#f0fdf4' : '#f8fafc',
                          border: `1px solid ${isCorrect ? '#86efac' : '#e2e8f0'}`,
                          transition: 'all .15s',
                        }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            width: 28, height: 28, borderRadius: '50%',
                            fontSize: 12, fontWeight: 700, flexShrink: 0,
                            background: isCorrect ? '#dcfce7' : '#f1f5f9',
                            color: isCorrect ? '#16a34a' : '#64748b',
                            border: `2px solid ${isCorrect ? '#86efac' : '#e2e8f0'}`,
                          }}>{opt}</span>
                          <span style={{
                            fontSize: 13.5,
                            color: isCorrect ? '#15803d' : '#374151',
                            fontWeight: isCorrect ? 600 : 400,
                            flex: 1,
                          }}>{optText}</span>
                          {isCorrect && (
                            <span style={{
                              fontSize: 12, color: '#16a34a', fontWeight: 600,
                              background: '#dcfce7', padding: '2px 8px',
                              borderRadius: 20, border: '1px solid #86efac',
                              flexShrink: 0,
                            }}>✅ Đúng</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </>
    )

    return <div style={{ color:'#aaa', fontSize:13 }}>Không có nội dung.</div>
  }


  // ════ TRANG XEM ════════════════════════════════════════════════════════
  if (pageMode === 'view' && selectedLesson) {
    return (
      <div className={styles.container}>
        <div className={styles.addPageHeader}>
          <button className={styles.addPageBackBtn} onClick={goBack}>← Quay lại</button>
          <div>
            <h1 className={styles.addPageTitle}>{selectedLesson.TieuDe}</h1>
            <div style={{ display:'flex', gap:8, marginTop:6, flexWrap:'wrap', alignItems:'center' }}>
              <span className={styles.badge}>{selectedLesson.KyNang}</span>
              <span className={statusClass(selectedLesson.TrangThai)}>{selectedLesson.TrangThai}</span>
              {selectedLesson.CapDo && <span className={styles.statusHidden}>{selectedLesson.CapDo}</span>}
            </div>
          </div>
        </div>
        <div className={styles.addPageFormWrap}>
          <div className={styles.viewMetaGrid} style={{ marginBottom:20 }}>
            <div><span className={styles.viewMetaLabel}>Người tạo: </span><strong>{selectedLesson.TenNguoiTao || '—'}</strong></div>
            <div><span className={styles.viewMetaLabel}>Ngày tạo: </span><strong>{selectedLesson.NgayTao ? new Date(selectedLesson.NgayTao).toLocaleDateString('vi-VN') : '—'}</strong></div>
            {selectedLesson.MoTa && <div className={styles.viewMetaFull}><span className={styles.viewMetaLabel}>Mô tả: </span><strong>{selectedLesson.MoTa}</strong></div>}
          </div>
          {renderViewContent(selectedLesson)}
          <div className={styles.addPageFooter}>
            <button className={styles.addPageCancelBtn} onClick={goBack}>Đóng</button>
            <button className={styles.addPageSubmitBtn} onClick={() => openEditPage(selectedLesson)}>✏️ Sửa bài này</button>
          </div>
        </div>
        {toast && <div className={`${styles.toast} ${toastType === 'warn' ? styles.toastWarn : ''}`}>{toast}</div>}
      </div>
    )
  }


  // ════ TRANG SỬA ════════════════════════════════════════════════════════
  if (pageMode === 'edit' && selectedLesson) {
    return (
      <div className={styles.container}>
        <div className={styles.addPageHeader}>
          <button className={styles.addPageBackBtn} onClick={goBack}>← Quay lại</button>
          <div>
            <h1 className={styles.addPageTitle}>Sửa bài học kỹ năng</h1>
            <p className={styles.addPageSubtitle}>Chỉnh sửa nội dung và thông tin bài học</p>
          </div>
        </div>
        <div className={styles.addPageFormWrap}>
          <div className={styles.secHeading}>📋 Thông tin chung</div>
          <div className={styles.form}>
            <div className={styles.full}><label>Tiêu đề <span style={{ color:'red' }}>*</span></label><input value={editLesson.title} onChange={e => setEditLesson({ ...editLesson, title: e.target.value })} /></div>
            <div><label>Kỹ năng</label><select value={editLesson.category} onChange={e => { setEditLesson({ ...editLesson, category: e.target.value }); setEditActiveCefr('B1'); setEditExtra(emptyExtra()); setEditUploadedFileObjects([]) }}>{SKILL_CATS.map(s => <option key={s}>{s}</option>)}</select></div>
            <div><label>Cấp độ</label><select value={editLesson.level} onChange={e => setEditLesson({ ...editLesson, level: e.target.value })}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></div>
            <div className={styles.full}><label>Mô tả ngắn</label><input value={editLesson.desc} onChange={e => setEditLesson({ ...editLesson, desc: e.target.value })} /></div>
          </div>
          {renderSkillFields(true)}
          <div className={styles.addPageFooter}>
            <button className={styles.addPageCancelBtn} onClick={goBack}>Hủy</button>
            <button className={styles.addPageSubmitBtn} onClick={handleSaveEdit} disabled={editUploading}>
              {editUploading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
        {toast && <div className={`${styles.toast} ${toastType === 'warn' ? styles.toastWarn : ''}`}>{toast}</div>}
      </div>
    )
  }


  // ════ TRANG THÊM ════════════════════════════════════════════════════════
  if (pageMode === 'add') {
    return (
      <div className={styles.container}>
        <div className={styles.addPageHeader}>
          <button className={styles.addPageBackBtn} onClick={goBack}>← Quay lại</button>
          <div>
            <h1 className={styles.addPageTitle}>Thêm bài học kỹ năng mới</h1>
            <p className={styles.addPageSubtitle}>Bài học sẽ ở trạng thái "Chờ duyệt" sau khi tạo</p>
          </div>
        </div>
        <div className={styles.addPageFormWrap}>
          <div className={styles.secHeading}>📋 Thông tin chung</div>
          <div className={styles.form}>
            <div className={styles.full}><label>Tiêu đề bài học <span style={{ color:'red' }}>*</span></label><input placeholder="VD: Vocabulary: Technology & Internet" value={newLesson.title} onChange={e => setNewLesson({ ...newLesson, title: e.target.value })} /></div>
            <div><label>Kỹ năng</label><select value={newLesson.category} onChange={e => { setNewLesson({ ...newLesson, category: e.target.value }); setActiveCefr('B1'); setExtra(emptyExtra()); setUploadedFileObjects([]) }}>{SKILL_CATS.map(s => <option key={s}>{s}</option>)}</select></div>
            <div><label>Cấp độ</label><select value={newLesson.level} onChange={e => setNewLesson({ ...newLesson, level: e.target.value })}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></div>
            <div className={styles.full}><label>Mô tả ngắn</label><input placeholder="Nhập mô tả" value={newLesson.desc} onChange={e => setNewLesson({ ...newLesson, desc: e.target.value })} /></div>
          </div>
          {renderSkillFields(false)}
          <div className={styles.addPageFooter}>
            <button className={styles.addPageCancelBtn} onClick={goBack}>Hủy</button>
            <button className={styles.addPageSubmitBtn} onClick={handleAdd} disabled={uploading}>
              {uploading ? 'Đang upload...' : '+ Thêm bài học'}
            </button>
          </div>
        </div>
        {toast && <div className={`${styles.toast} ${toastType === 'warn' ? styles.toastWarn : ''}`}>{toast}</div>}
      </div>
    )
  }


  // ════ TRANG DANH SÁCH CHÍNH ════════════════════════════════════════════
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Quản lý kỹ năng học Tiếng Anh</h1>
        <p className={styles.subTitle}>Thêm mới, sửa, xóa, duyệt các bài học kỹ năng</p>
      </div>

      <div className={styles.searchBox}>
        <input placeholder="Tìm kiếm bài học..." value={search} onChange={e => setSearch(e.target.value)} />
        <button>🔍</button>
      </div>

      <div className={styles.stats}>
        <div className={`${styles.box} ${styles.box1}`}><p>Tổng bài học</p><h2>{totalLesson}</h2></div>
        <div className={`${styles.box} ${styles.box2}`}><p>Đang hoạt động</p><h2>{activeLesson}</h2></div>
        <div className={`${styles.box} ${styles.box3}`}><p>Chờ duyệt</p><h2>{pendingLesson}</h2></div>
        <div className={`${styles.box} ${styles.box4}`}><p>Số người tạo</p><h2>{teacherCount}</h2></div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h3>Danh sách kỹ năng học Tiếng Anh</h3>
            <p className={styles.subTitle}>Quản lý bài học Reading, Listening, Speaking, Writing, Grammar, Vocabulary</p>
          </div>
          <div className={styles.actions}>
            <select value={skillFilter} onChange={e => setSkillFilter(e.target.value)}>
              <option value="Tất cả">Tất cả kỹ năng</option>
              {SKILL_CATS.map(s => <option key={s}>{s}</option>)}
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}>
              <option value="Tất cả">Tất cả trạng thái</option>
              <option value="Hoạt động">Hoạt động</option>
              <option value="Chờ duyệt">Chờ duyệt</option>
              <option value="Ẩn">Ẩn</option>
            </select>
            <button className={styles.addBtn} onClick={openAddPage}>+ Thêm bài</button>
          </div>
        </div>

        {loading ? (
          <div style={{ padding:40, textAlign:'center', color:'#999' }}>Đang tải...</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr><th>Tiêu đề</th><th>Kỹ năng</th><th>Cấp độ</th><th>Người tạo</th><th>Ngày tạo</th><th>Trạng thái</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0
                ? <tr><td colSpan={7} style={{ textAlign:'center', padding:'40px', color:'#aaa' }}>Không có bài học nào.</td></tr>
                : filtered.map(item => (
                  <tr key={item.MaBaiHocMo}>
                    <td className={styles.title}>{item.TieuDe}</td>
                    <td><span className={styles.badge}>{item.KyNang}</span></td>
                    <td>{item.CapDo}</td>
                    <td>{item.TenNguoiTao || '—'}</td>
                    <td>{item.NgayTao ? new Date(item.NgayTao).toLocaleDateString('vi-VN') : '—'}</td>
                    <td><span className={statusClass(item.TrangThai)}>{item.TrangThai}</span></td>
                    <td>
                      <button className={styles.btnView}     onClick={() => openViewPage(item)}>Xem</button>
                      <button className={styles.btnEditBlue} onClick={() => openEditPage(item)}>Sửa</button>
                      <button className={item.TrangThai === 'Hoạt động' ? styles.btnToggleHide : styles.btnToggleShow}
                        onClick={() => handleToggleStatus(item)}>
                        {item.TrangThai === 'Hoạt động' ? 'Ẩn' : 'Hiện'}
                      </button>
                      <button className={styles.btnDelete} onClick={() => handleDelete(item.MaBaiHocMo, item.TieuDe)}>Xóa</button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      {showDeleteModal && (
        <div className={styles.deleteModalOverlay} onClick={() => { setShowDeleteModal(false); setDeleteAction(null) }}>
          <div className={styles.deleteModalBox} onClick={e => e.stopPropagation()}>
            <div className={styles.deleteModalIcon}>!</div>
            <h3 className={styles.deleteModalTitle}>Xác nhận Xóa</h3>
            <p className={styles.deleteModalMsg}>{deleteMessage}</p>
            <div className={styles.deleteModalBtns}>
              <button className={styles.deleteModalBtnConfirm}
                onClick={async () => {
                  if (deleteAction) { try { await deleteAction() } catch { showToast('Lỗi khi thực hiện!', 'warn') } }
                  setShowDeleteModal(false); setDeleteAction(null)
                }}>Xác nhận</button>
              <button className={styles.deleteModalBtnCancel}
                onClick={() => { setShowDeleteModal(false); setDeleteAction(null) }}>Không</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`${styles.toast} ${toastType === 'warn' ? styles.toastWarn : ''}`}>{toast}</div>}
    </div>
  )
}

export default KyNangPage