import React from "react";
import { useState, useEffect, useRef } from "react";

const DEFAULT_SUBJECTS = [
  { id: "financial", label: "財務会計", short: "財務", color: "#60A5FA" },
  { id: "management", label: "管理会計", short: "管理", color: "#34D399" },
  { id: "audit",     label: "監査論",   short: "監査", color: "#FBBF24" },
  { id: "corporate", label: "企業法",   short: "企業", color: "#C084FC" },
  { id: "tax",       label: "租税法",   short: "租税", color: "#F87171" },
  { id: "business",  label: "経営学",   short: "経営", color: "#38BDF8" },
];
const COLOR_PALETTE = [
  "#93C5FD","#60A5FA","#3B82F6","#2563EB","#1D4ED8",
  "#C4B5FD","#A78BFA","#8B5CF6","#7C3AED","#E879F9",
  "#FDA4AF","#F87171","#EF4444","#DC2626","#FB7185",
  "#FCD34D","#FBBF24","#F59E0B","#FB923C","#F97316",
  "#86EFAC","#4ADE80","#34D399","#10B981","#059669",
  "#67E8F9","#38BDF8","#22D3EE","#06B6D4","#2DD4BF",
  "#FDE68A","#FCA5A5","#FDBA74","#FDE047","#BEF264",
  "#E5E7EB","#D1D5DB","#9CA3AF","#E5E1D8","#F0EDE6",
];
const INTERVALS = [
  { label: "翌日",    days: 1  },
  { label: "1週間後", days: 7  },
  { label: "2週間後", days: 14 },
  { label: "1ヶ月後", days: 30 },
];
const DAY_NAMES = ["日","月","火","水","木","金","土"];

const SPLASH_MESSAGES = [
  { main: "天才とは、1％のひらめきと99％の努力である。", sub: "— トーマス・エジソン" },
  { main: "どんなに遅くても、歩みを止めない者が勝利する。", sub: "— 孔子" },
  { main: "成功とは、失敗を重ねても情熱を失わないことである。", sub: "— ウィンストン・チャーチル" },
  { main: "千里の道も一歩から。", sub: "— 老子" },
  { main: "今日できることを明日に延ばすな。", sub: "— ベンジャミン・フランクリン" },
  { main: "学ぶことで才能は開花する。志なき者に才能なし。", sub: "— 松下幸之助" },
  { main: "努力した者が全て報われるとは限らない。しかし成功した者は皆、努力している。", sub: "— 王貞治" },
  { main: "やってみせ、言って聞かせて、させてみせ、ほめてやらねば、人は動かじ。", sub: "— 山本五十六" },
  { main: "夢なき者に成功なし。", sub: "— 吉田松陰" },
  { main: "人間の価値は、いかに多くを得たかではなく、いかに多くを与えたかで測られる。", sub: "— アルベルト・アインシュタイン" },
  { main: "継続は力なり。", sub: "— 格言" },
  { main: "石の上にも三年。", sub: "— 日本のことわざ" },
  { main: "勝利は準備の中にある。", sub: "— ナポレオン・ボナパルト" },
  { main: "自分を信じろ。自分の可能性を信じろ。", sub: "— ウィリアム・ジェームズ" },
  { main: "挑戦しなければ、何も始まらない。", sub: "— 松岡修造" },
];

function toKey(date) {
  return date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,"0") + "-" + String(date.getDate()).padStart(2,"0");
}
function addDays(key, n) {
  const d = new Date(key + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toKey(d);
}
function colorBg(hex) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return "rgba(" + r + "," + g + "," + b + ",0.12)";
}
function fmtTime(secs) {
  const h = Math.floor(secs/3600), m = Math.floor((secs%3600)/60), s = secs%60;
  return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
}

export default function App() {
  const [tab, setTab] = useState("calendar");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [subjects, setSubjects] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cpa_subjects")||"null")||DEFAULT_SUBJECTS; } catch { return DEFAULT_SUBJECTS; }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [colorPicking, setColorPicking] = useState(null);
  const [sessions, setSessions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cpa_v2")||"[]"); } catch { return []; }
  });
  const [modal, setModal] = useState(null);
  const [modalStep, setModalStep] = useState("day");
  const [sessionDetailTarget, setSessionDetailTarget] = useState(null);
  const [form, setForm] = useState({ subject: "financial", content: "", review: true });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ subject: "financial", content: "", review: true });
  const [detailSession, setDetailSession] = useState(null);
  const touchStartX = useRef(null);

  // Timer state
  const [activeSubject, setActiveSubject] = useState(null);
  const [timerStart, setTimerStart] = useState(null);
  const timerRef = useRef(null);
  const [timerTick, setTimerTick] = useState(0);
  const [timerLogs, setTimerLogs] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cpa_timer_logs")||"[]"); } catch { return []; }
  });
  const [timerDate, setTimerDate] = useState(toKey(new Date()));
  const [addTimeModal, setAddTimeModal] = useState(null);
  const [addTimeForm, setAddTimeForm] = useState({ startTime:"", endTime:"", date: toKey(new Date()) });
  const [confirmReset, setConfirmReset] = useState(false);
  const [logDetailModal, setLogDetailModal] = useState(null);
  const [graphRange, setGraphRange] = useState(7);

  // List tab state
  const [listSearch, setListSearch] = useState("");
  const [listSubjectFilter, setListSubjectFilter] = useState("all");
  const [listReviewFilter, setListReviewFilter] = useState("all");
  const [listMode, setListMode] = useState("date"); // "all" | "date"
  const [listDate, setListDate] = useState(toKey(new Date()));
  const [listDoneTab, setListDoneTab] = useState("all"); // "all" | "undone" | "done"

  // AI tab state
  const [examDate, setExamDate] = useState(() => {
    try { return localStorage.getItem("cpa_exam_date")||""; } catch { return ""; }
  });
  const [examDateInput, setExamDateInput] = useState("");
  const [showExamDateEdit, setShowExamDateEdit] = useState(false);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const aiChatEndRef = useRef(null);

  // Splash state
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  const getSub = (id) => subjects.find(s => s.id === id) || subjects[0];

  useEffect(() => { localStorage.setItem("cpa_subjects", JSON.stringify(subjects)); }, [subjects]);
  useEffect(() => { localStorage.setItem("cpa_v2", JSON.stringify(sessions)); }, [sessions]);
  useEffect(() => { localStorage.setItem("cpa_timer_logs", JSON.stringify(timerLogs)); }, [timerLogs]);
  useEffect(() => { localStorage.setItem("cpa_exam_date", examDate); }, [examDate]);

  useEffect(() => {
    if (activeSubject) {
      timerRef.current = setInterval(() => setTimerTick(t => t+1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [activeSubject]);

  // Timer helpers
  function getLogsForDate(dateKey) {
    const start = new Date(dateKey+"T00:00:00").getTime();
    const end = start + 86400000;
    const logs = timerLogs.filter(l => l.start >= start && l.start < end);
    if (dateKey === toKey(new Date()) && activeSubject && timerStart) {
      logs.push({ subjectId: activeSubject, start: timerStart, end: Date.now(), live: true });
    }
    return logs;
  }
  function getSecsForDate(dateKey, subId) {
    return getLogsForDate(dateKey)
      .filter(l => l.subjectId === subId)
      .reduce((sum, l) => sum + Math.floor((l.end - l.start)/1000), 0);
  }
  function getTotalSecsForDate(dateKey) {
    return subjects.reduce((sum, s) => sum + getSecsForDate(dateKey, s.id), 0);
  }
  function saveLog(subId, startTs, endTs) {
    if (endTs - startTs < 5000) return;
    setTimerLogs(prev => [...prev, { subjectId: subId, start: startTs, end: endTs }]);
  }
  function toggleTimer(subId) {
    const now = Date.now();
    if (activeSubject === subId) {
      saveLog(subId, timerStart, now);
      setActiveSubject(null); setTimerStart(null);
    } else {
      if (activeSubject && timerStart) saveLog(activeSubject, timerStart, now);
      setActiveSubject(subId); setTimerStart(now);
      setTimerDate(toKey(new Date()));
    }
  }
  function resetTimer(subId) {
    if (activeSubject === subId) { setActiveSubject(null); setTimerStart(null); }
    const todayKey = toKey(new Date());
    setTimerLogs(prev => prev.filter(l => !(l.subjectId === subId && toKey(new Date(l.start)) === todayKey)));
  }
  function resetAllTimers() {
    if (activeSubject) { setActiveSubject(null); setTimerStart(null); }
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    setTimerLogs(prev => prev.filter(l => l.start < todayStart.getTime()));
  }
  function addManualTime(subjectId, startTs, endTs) {
    if (endTs <= startTs) return;
    setTimerLogs(prev => [...prev, { subjectId, start: startTs, end: endTs, manual: true }]);
  }
  function deleteLog(log) {
    setTimerLogs(prev => prev.filter(l => !(l.start === log.start && l.subjectId === log.subjectId)));
    setLogDetailModal(null);
  }

  const today = toKey(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();

  // Build study/review maps
  const studyMap = {}, reviewMap = {};
  sessions.forEach(s => {
    (studyMap[s.date] = studyMap[s.date]||[]).push(s);
    if (s.review !== false) {
      INTERVALS.forEach(iv => {
        const k = addDays(s.date, iv.days);
        (reviewMap[k] = reviewMap[k]||[]).push({ ...s, intervalLabel: iv.label });
      });
    }
  });

  const todayStudies = studyMap[today]||[];
  const todayReviews = reviewMap[today]||[];
  const upcoming = [];
  for (let i = 1; i <= 7; i++) {
    const k = addDays(today, i);
    const d = new Date(k+"T00:00:00");
    (reviewMap[k]||[]).forEach(r => upcoming.push({ ...r, dateKey: k, dateLabel: (d.getMonth()+1)+"/"+(d.getDate()) }));
  }

  function openModal(dateKey) {
    setForm({ subject: "financial", content: "", review: true });
    setModalStep("day"); setSessionDetailTarget(null);
    setModal({ dateKey });
  }
  function addSession() {
    if (!form.content.trim()) return;
    setSessions(p => [...p, { id: Date.now().toString(), date: modal.dateKey, subject: form.subject, content: form.content.trim(), review: form.review }]);
    setForm({ subject: "financial", content: "", review: true });
    setModalStep("day");
  }
  function openEdit(s) {
    setForm({ subject: s.subject, content: s.content, review: s.review !== false });
    setEditingId(s.id); setModalStep("edit");
  }
  function saveEdit() {
    if (!form.content.trim()) return;
    setSessions(p => p.map(s => s.id === editingId ? { ...s, subject: form.subject, content: form.content.trim(), review: form.review } : s));
    setEditingId(null); setForm({ subject: "financial", content: "", review: true }); setModalStep("day");
  }
  function deleteSession(id) {
    setSessions(p => p.filter(s => s.id !== id));
    setDetailSession(null); setEditingId(null); setSessionDetailTarget(null);
  }
  function toggleDone(id) {
    setSessions(p => p.map(s => s.id === id ? { ...s, done: !s.done } : s));
    setDetailSession(prev => prev && prev.id === id ? { ...prev, done: !prev.done } : prev);
    setSessionDetailTarget(prev => prev && prev.id === id ? { ...prev, done: !prev.done } : prev);
  }
  function carryOverSession(id) {
    setSessions(p => p.map(s => {
      if (s.id !== id) return s;
      const nextDate = addDays(s.date, 1);
      return { ...s, date: nextDate };
    }));
    setSessionDetailTarget(prev => {
      if (!prev || prev.id !== id) return prev;
      return { ...prev, date: addDays(prev.date, 1) };
    });
  }
  function startEdit(s) {
    setEditingId(s.id);
    setEditForm({ subject: s.subject, content: s.content, review: s.review !== false });
  }
  function saveEditDetail() {
    if (!editForm.content.trim()) return;
    setSessions(p => p.map(s => s.id === editingId ? { ...s, subject: editForm.subject, content: editForm.content.trim(), review: editForm.review } : s));
    setEditingId(null); setDetailSession(null);
  }

  async function sendAiMessage(userText) {
    if (!userText.trim() || aiLoading) return;
    const newMessages = [...aiMessages, { role: "user", content: userText }];
    setAiMessages(newMessages);
    setAiInput("");
    setAiLoading(true);
    setTimeout(() => aiChatEndRef.current?.scrollIntoView({ behavior:"smooth" }), 50);

    const todayKey = toKey(new Date());
    const last7 = Array.from({ length:7 }, (_,i) => {
      const d = new Date(); d.setDate(d.getDate()-i);
      return toKey(d);
    });
    const weekStats = subjects.map(s => {
      const secs = last7.reduce((sum,k) => sum + getSecsForDate(k,s.id), 0);
      return s.label + ": " + Math.floor(secs/3600) + "時間" + Math.floor((secs%3600)/60) + "分";
    }).join(", ");
    const recentSessions = [...sessions].reverse().slice(0,10).map(s => {
      const sub = subjects.find(x=>x.id===s.subject)||subjects[0];
      return "[" + s.date + "] " + sub.label + ": " + s.content.slice(0,40);
    }).join("\n");
    const daysLeft = examDate
      ? Math.ceil((new Date(examDate+"T00:00:00") - new Date()) / 86400000)
      : null;
    const examInfo = examDate ? ("試験日: " + examDate + "（残り" + daysLeft + "日）") : "試験日: 未設定";

    const systemPrompt = "あなたは公認会計士試験の学習コーチです。以下のユーザーの学習データをもとに、具体的で励ましのあるアドバイスをしてください。日本語で返答してください。返答は短く簡潔に（200字以内）。\n\n【学習データ】\n" + examInfo + "\n直近7日間の勉強時間: " + weekStats + "\n最近の学習記録:\n" + (recentSessions || "記録なし");

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      const reply = data.content?.map(c => c.text||"").join("") || "エラーが発生しました";
      setAiMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch(e) {
      setAiMessages(prev => [...prev, { role: "assistant", content: "通信エラーが発生しました。" }]);
    }
    setAiLoading(false);
    setTimeout(() => aiChatEndRef.current?.scrollIntoView({ behavior:"smooth" }), 100);
  }

  function swipeCalendar(dir) {
    setCurrentDate(new Date(year, month+dir, 1));
  }
  function swipeTimerDate(dir) {
    const d = new Date(timerDate+"T00:00:00");
    d.setDate(d.getDate()+dir);
    setTimerDate(toKey(d));
  }

  const splashMsg = useRef(SPLASH_MESSAGES[Math.floor(Math.random() * SPLASH_MESSAGES.length)]);

  useEffect(() => {
    const t1 = setTimeout(() => setSplashFading(true), 10000);
    const t2 = setTimeout(() => setSplashVisible(false), 10400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  function closeSplash() {
    setSplashFading(true);
    setTimeout(() => setSplashVisible(false), 400);
  }

  // ─── RENDER ───
  return (
    <div style={{ maxWidth:430, margin:"0 auto", background:"#0D0F16", minHeight:"100vh", display:"flex", flexDirection:"column", fontFamily:"'Noto Sans JP','Hiragino Sans',sans-serif" }}>

      {/* ── SPLASH ── */}
      {splashVisible && (
        <div onClick={closeSplash} style={{ position:"fixed", inset:0, zIndex:100, display:"flex", alignItems:"center", justifyContent:"center", padding:32, background:"rgba(7,9,14,0.92)", backdropFilter:"blur(12px)", WebkitBackdropFilter:"blur(12px)", transition:"opacity 0.4s", opacity: splashFading?0:1, cursor:"pointer" }}>
          <div style={{ textAlign:"center", maxWidth:320 }} onClick={e => e.stopPropagation()}>
            {/* アイコン */}
            <div style={{ fontSize:48, marginBottom:24, lineHeight:1 }}>📚</div>
            {/* メインメッセージ */}
            <div style={{ fontSize:24, fontWeight:800, color:"#F0EDE6", lineHeight:1.4, marginBottom:12, letterSpacing:-0.5 }}>
              {splashMsg.current.main}
            </div>
            {/* サブメッセージ */}
            <div style={{ fontSize:14, color:"#6B7280", lineHeight:1.7, marginBottom:28 }}>
              {splashMsg.current.sub}
            </div>
            {/* ドット */}
            <div style={{ display:"flex", justifyContent:"center", gap:6 }}>
              {[0,1,2].map(i => <div key={i} style={{ width:6, height:6, borderRadius:"50%", background:"#3B82F6", opacity: 0.5 }} />)}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"#0D0F16", padding:"16px 18px 8px", borderBottom:"1px solid #1C1F2E", position:"sticky", top:0, zIndex:10, display:"flex", alignItems:"flex-end", justifyContent:"space-between" }}>
        <div>
          <div style={{ fontSize:10, letterSpacing:3, color:"#4B5563", textTransform:"uppercase", marginBottom:2 }}>CPA Study Tracker</div>
          <div style={{ fontSize:20, fontWeight:800, color:"#F0EDE6" }}>復習管理</div>
        </div>
        <button onClick={() => setSettingsOpen(true)} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:"#4B5563", padding:"4px 0 6px", WebkitTapHighlightColor:"transparent" }}>⚙️</button>
      </div>

      {/* Content */}
      <div style={{ flex:1, overflowY:"auto", paddingBottom:80 }}>

        {/* ── CALENDAR TAB ── */}
        {tab === "calendar" && (
          <div onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }}
               onTouchEnd={e => { if (touchStartX.current === null) return; const dx = e.changedTouches[0].clientX - touchStartX.current; if (Math.abs(dx) > 50) swipeCalendar(dx < 0 ? 1 : -1); touchStartX.current = null; }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 18px 10px" }}>
              <button onClick={() => swipeCalendar(-1)} style={navBtn}>‹</button>
              <div style={{ fontSize:17, fontWeight:700, color:"#F0EDE6" }}>{year}年 {month+1}月</div>
              <button onClick={() => swipeCalendar(1)} style={navBtn}>›</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", padding:"0 10px", marginBottom:4 }}>
              {DAY_NAMES.map((d,i) => (
                <div key={d} style={{ textAlign:"center", fontSize:11, fontWeight:700, color: i===0?"#F87171":i===6?"#60A5FA":"#4B5563", paddingBottom:6 }}>{d}</div>
              ))}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", padding:"0 10px", gap:3 }}>
              {Array(firstDow).fill(null).map((_,i) => <div key={"e"+i} />)}
              {Array.from({ length: daysInMonth }, (_,i) => {
                const day = i+1;
                const key = toKey(new Date(year, month, day));
                const isToday = key === today;
                const studies = studyMap[key]||[];
                const reviews = reviewMap[key]||[];
                const dow = (firstDow+i)%7;
                const daySecs = getTotalSecsForDate(key);
                const dayH = Math.floor(daySecs/3600);
                const dayM = Math.floor((daySecs%3600)/60);
                return (
                  <div key={day} onClick={() => openModal(key)} style={{ minHeight:62, borderRadius:10, padding:"6px 4px 5px", background: isToday?"#1A2235":"#13151F", border: isToday?"1.5px solid #3B82F6":"1.5px solid transparent", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:2, WebkitTapHighlightColor:"transparent" }}>
                    <div style={{ fontSize:13, fontWeight: isToday?800:500, color: isToday?"#60A5FA":dow===0?"#F87171":dow===6?"#60A5FA":"#9CA3AF", lineHeight:1 }}>{day}</div>
                    {daySecs > 0 && <div style={{ fontSize:9, color:"#34D399", fontWeight:700, lineHeight:1 }}>{dayH > 0 ? dayH+"h"+dayM+"m" : dayM+"m"}</div>}
                    <div style={{ display:"flex", flexWrap:"wrap", gap:2, justifyContent:"center", minHeight:10 }}>
                      {studies.slice(0,3).map(s => <div key={s.id} style={{ width:6, height:6, borderRadius:"50%", background: getSub(s.subject).color }} />)}
                      {reviews.length > 0 && <div style={{ width:6, height:6, borderRadius:"50%", background:"#374151", border:"1.5px solid "+getSub(reviews[0].subject).color }} />}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ display:"flex", gap:12, padding:"12px 18px 4px", flexWrap:"wrap" }}>
              <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:"#4B5563" }}><div style={{ width:7, height:7, borderRadius:"50%", background:"#60A5FA" }} /> 学習日</div>
              <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:"#4B5563" }}><div style={{ width:7, height:7, borderRadius:"50%", background:"#374151", border:"1.5px solid #60A5FA" }} /> 復習</div>
              <div style={{ fontSize:11, color:"#374151" }}>← スワイプで月移動 →</div>
            </div>
          </div>
        )}

        {/* ── TODAY TAB ── */}
        {tab === "today" && (
          <div style={{ padding:"16px 18px" }}>
            <div style={{ fontSize:13, color:"#4B5563", marginBottom:16 }}>
              {new Date().getMonth()+1}月{new Date().getDate()}日（{DAY_NAMES[new Date().getDay()]}）
            </div>
            <button onClick={() => openModal(today)} style={{ width:"100%", padding:"16px", borderRadius:14, border:"1.5px dashed #2A3040", background:"transparent", color:"#60A5FA", fontSize:15, fontWeight:700, cursor:"pointer", marginBottom:20, display:"flex", alignItems:"center", justifyContent:"center", gap:8, WebkitTapHighlightColor:"transparent" }}>
              <span style={{ fontSize:20 }}>＋</span> 今日の学習を記録
            </button>
            {todayStudies.length > 0 && (
              <><div style={{ fontSize:11, letterSpacing:2, color:"#4B5563", textTransform:"uppercase", marginBottom:10 }}>今日の学習</div>
              {todayStudies.map(s => <SessionCard key={s.id} s={s} subjects={subjects} onTap={() => setDetailSession(s)} />)}</>
            )}
            {todayReviews.length > 0 && (
              <><div style={{ fontSize:11, letterSpacing:2, color:"#4B5563", textTransform:"uppercase", marginBottom:10, marginTop:16 }}>今日の復習</div>
              {todayReviews.map((r,i) => <ReviewCard key={i} r={r} subjects={subjects} onTap={() => setDetailSession(r)} />)}</>
            )}
            {todayStudies.length === 0 && todayReviews.length === 0 && (
              <div style={{ textAlign:"center", color:"#2A3040", padding:"50px 0", fontSize:14 }}>今日の予定はありません</div>
            )}
            {upcoming.length > 0 && (
              <><div style={{ fontSize:11, letterSpacing:2, color:"#4B5563", textTransform:"uppercase", marginBottom:10, marginTop:24 }}>今後7日間の復習</div>
              {upcoming.map((r,i) => <ReviewCard key={i} r={r} subjects={subjects} showDate onTap={() => setDetailSession(r)} />)}</>
            )}
          </div>
        )}

        {/* ── TIMER TAB ── */}
        {tab === "timer" && (() => {
          const isToday = timerDate === toKey(new Date());
          const viewLogs = getLogsForDate(timerDate);
          const viewTotalSecs = getTotalSecsForDate(timerDate);
          const viewD = new Date(timerDate+"T00:00:00");
          const HOURS24 = Array.from({ length:24 }, (_,i) => i);

          function getBlockData(hour, blockIdx) {
            const base = new Date(timerDate+"T00:00:00").getTime();
            const bs = base + hour*3600000 + blockIdx*300000;
            const be = bs + 300000;
            for (const log of [...viewLogs].reverse()) {
              if (log.start < be && log.end > bs) return { color: getSub(log.subjectId).color, log };
            }
            return { color: null, log: null };
          }

          // ── グラフデータ計算 ──
          const graphDays = Array.from({ length: graphRange }, (_, i) => {
            const d = new Date(); d.setDate(d.getDate() - (graphRange - 1 - i));
            return toKey(d);
          });
          const graphMax = Math.max(1, ...graphDays.map(k => getTotalSecsForDate(k)));

          return (
            <div style={{ display:"flex", flexDirection:"column" }}>

              {/* Date header */}
              <div style={{ padding:"14px 18px 10px", borderBottom:"1px solid #1C1F2E" }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                  <button onClick={() => swipeTimerDate(-1)} style={navBtn}>‹</button>
                  <div style={{ textAlign:"center" }}>
                    <div style={{ fontSize:15, fontWeight:700, color: isToday?"#60A5FA":"#F0EDE6" }}>
                      {viewD.getFullYear()}/{viewD.getMonth()+1}/{viewD.getDate()}（{DAY_NAMES[viewD.getDay()]}）
                    </div>
                    {!isToday && <button onClick={() => setTimerDate(toKey(new Date()))} style={{ fontSize:11, color:"#60A5FA", background:"none", border:"none", cursor:"pointer", marginTop:2 }}>今日に戻る</button>}
                  </div>
                  <button onClick={() => swipeTimerDate(1)} style={{ ...navBtn, opacity: isToday?0.2:1 }} disabled={isToday}>›</button>
                </div>
                <div style={{ textAlign:"center", marginBottom:8 }}>
                  <div style={{ fontSize:48, fontWeight:800, color:"#F0EDE6", letterSpacing:-2, fontVariantNumeric:"tabular-nums", lineHeight:1 }}>{fmtTime(viewTotalSecs)}</div>
                  {isToday && activeSubject && (
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:5, marginTop:5 }}>
                      <div style={{ width:7, height:7, borderRadius:"50%", background: getSub(activeSubject).color }} />
                      <span style={{ fontSize:12, color: getSub(activeSubject).color, fontWeight:700 }}>{getSub(activeSubject).label} 計測中</span>
                    </div>
                  )}
                </div>
                {viewTotalSecs > 0 && (
                  <div style={{ display:"flex", height:4, borderRadius:2, overflow:"hidden", gap:1 }}>
                    {subjects.map(s => { const secs = getSecsForDate(timerDate, s.id); if (!secs) return null; return <div key={s.id} style={{ background:s.color, flex: secs/viewTotalSecs }} />; })}
                  </div>
                )}
              </div>

              {/* Subject rows */}
              <div>
                {subjects.map(sub => {
                  const secs = getSecsForDate(timerDate, sub.id);
                  const isRunning = isToday && activeSubject === sub.id;
                  return (
                    <div key={sub.id} style={{ display:"flex", alignItems:"center", padding:"13px 18px", borderBottom:"1px solid #1C1F2E", background: isRunning ? colorBg(sub.color) : "transparent" }}>
                      {isToday ? (
                        <button onClick={() => toggleTimer(sub.id)} style={{ width:44, height:44, borderRadius:"50%", border:"none", flexShrink:0, background: isRunning?sub.color:"#1C1F2E", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", WebkitTapHighlightColor:"transparent" }}>
                          {isRunning
                            ? <div style={{ width:12, height:12, borderLeft:"3px solid #fff", borderRight:"3px solid #fff", borderRadius:1 }} />
                            : <div style={{ width:0, height:0, borderTop:"7px solid transparent", borderBottom:"7px solid transparent", borderLeft:"11px solid "+sub.color, marginLeft:2 }} />}
                        </button>
                      ) : (
                        <div style={{ width:44, height:44, borderRadius:"50%", background:"#1C1F2E", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                          <div style={{ width:10, height:10, borderRadius:2, background: secs>0?sub.color:"#374151" }} />
                        </div>
                      )}
                      <div style={{ flex:1, marginLeft:14 }}>
                        <div style={{ fontSize:16, fontWeight:600, color: isRunning?sub.color:secs>0?"#E5E1D8":"#4B5563" }}>{sub.label}</div>
                      </div>
                      <div style={{ fontSize:18, fontWeight:700, color: isRunning?"#F0EDE6":secs>0?"#9CA3AF":"#2A3040", fontVariantNumeric:"tabular-nums", marginRight: isToday?8:0 }}>
                        {fmtTime(secs)}
                      </div>
                      {isToday && (
                        <div style={{ display:"flex", gap:4 }}>
                          <button onClick={() => { setAddTimeModal({ subjectId: sub.id }); setAddTimeForm({ startTime:"", endTime:"", date: timerDate }); }} style={{ background:"none", border:"1px solid #1C1F2E", borderRadius:7, color:"#60A5FA", fontSize:11, fontWeight:700, padding:"5px 8px", cursor:"pointer" }}>＋</button>
                          {secs > 0 && <button onClick={() => resetTimer(sub.id)} style={{ background:"none", border:"none", color:"#2A3040", fontSize:18, cursor:"pointer", padding:"4px" }}>⋮</button>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Timeline */}
              <div style={{ padding:"14px 18px 20px" }}>
                <div style={{ fontSize:11, letterSpacing:2, color:"#4B5563", textTransform:"uppercase", marginBottom:8 }}>タイムライン（24時間）<span style={{ color:"#2A3040", fontWeight:400, letterSpacing:0, textTransform:"none", fontSize:10 }}> 　ブロックをタップで削除</span></div>
                <div style={{ height:340, overflowY:"scroll", WebkitOverflowScrolling:"touch", borderRadius:12, border:"1px solid #1C1F2E", background:"#0D0F16", padding:"8px 10px" }}>
                  {HOURS24.map(hour => {
                    const isCurrentHour = isToday && new Date().getHours() === hour;
                    const rowBlocks = Array.from({ length:12 }, (_,i) => getBlockData(hour, i));
                    const hasAny = rowBlocks.some(b => b.color);
                    return (
                      <div key={hour} style={{ display:"flex", alignItems:"center", marginBottom:3 }}>
                        <div style={{ width:24, fontSize:11, textAlign:"right", marginRight:8, flexShrink:0, fontVariantNumeric:"tabular-nums", fontWeight: isCurrentHour?800:400, color: isCurrentHour?"#60A5FA":hasAny?"#6B7280":"#2A3040" }}>{hour}</div>
                        <div style={{ display:"flex", gap:2, flex:1 }}>
                          {rowBlocks.map(({ color, log }, i) => (
                            <div key={i} onClick={() => { if (log && !log.live) setLogDetailModal({ log }); }} style={{ flex:1, height:24, borderRadius:4, background: color||(isCurrentHour?"#1A2035":hasAny?"#1C1F2E":"#13151F"), border: color?"none":"1px solid "+(isCurrentHour?"#1E3050":"#1A1D27"), cursor: color&&!log?.live?"pointer":"default" }} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {viewTotalSecs > 0 && (
                  <div style={{ display:"flex", flexWrap:"wrap", gap:"8px 16px", marginTop:10 }}>
                    {subjects.filter(s => getSecsForDate(timerDate, s.id)>0).map(s => (
                      <div key={s.id} style={{ display:"flex", alignItems:"center", gap:5 }}>
                        <div style={{ width:10, height:10, borderRadius:3, background:s.color }} />
                        <span style={{ fontSize:12, color:"#9CA3AF" }}>{s.label}</span>
                      </div>
                    ))}
                  </div>
                )}
                {isToday && (
                  <div style={{ textAlign:"center", marginTop:16 }}>
                    <button onClick={() => setConfirmReset(true)} style={{ background:"none", border:"1px solid #1C1F2E", borderRadius:10, color:"#374151", fontSize:12, padding:"8px 20px", cursor:"pointer" }}>今日をリセット</button>
                  </div>
                )}
              </div>

              {/* ── GRAPH SECTION ── */}
              <div style={{ padding:"16px 18px 28px" }}>
                {/* Range selector */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                  <div style={{ fontSize:11, letterSpacing:2, color:"#4B5563", textTransform:"uppercase" }}>勉強時間グラフ</div>
                  <div style={{ display:"flex", gap:4 }}>
                    {[7,14,30].map(n => (
                      <button key={n} onClick={() => setGraphRange(n)} style={{ padding:"4px 10px", borderRadius:8, border:"1.5px solid "+(graphRange===n?"#3B82F6":"#1C1F2E"), background: graphRange===n?"#1E3A5F":"transparent", color: graphRange===n?"#60A5FA":"#4B5563", fontSize:11, fontWeight:700, cursor:"pointer" }}>{n}日</button>
                    ))}
                  </div>
                </div>

                {/* Bar chart */}
                <div style={{ background:"#0D0F16", borderRadius:14, padding:"14px 10px 10px", border:"1px solid #1C1F2E" }}>
                  <div style={{ display:"flex", alignItems:"flex-end", gap: graphRange===30?2:graphRange===14?4:6, height:100 }}>
                    {graphDays.map(k => {
                      const totalSecs = getTotalSecsForDate(k);
                      const barH = totalSecs > 0 ? Math.max(4, Math.round((totalSecs / graphMax) * 88)) : 0;
                      const d = new Date(k+"T00:00:00");
                      const isToday2 = k === toKey(new Date());
                      const dow = d.getDay();
                      return (
                        <div key={k} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                          <div style={{ width:"100%", height:88, display:"flex", flexDirection:"column", justifyContent:"flex-end" }}>
                            {totalSecs > 0 ? (
                              <div style={{ width:"100%", height:barH, borderRadius:3, overflow:"hidden", display:"flex", flexDirection:"column-reverse" }}>
                                {subjects.map(s => {
                                  const secs = getSecsForDate(k, s.id);
                                  if (!secs) return null;
                                  return <div key={s.id} style={{ width:"100%", flex: secs/totalSecs, background: s.color, opacity: isToday2?1:0.8 }} />;
                                })}
                              </div>
                            ) : (
                              <div style={{ width:"100%", height:2, borderRadius:1, background:"#1C1F2E" }} />
                            )}
                          </div>
                          {graphRange <= 14 && (
                            <div style={{ fontSize:9, color: isToday2?"#60A5FA":dow===0?"#F87171":dow===6?"#60A5FA":"#374151", fontWeight: isToday2?800:400, lineHeight:1 }}>
                              {graphRange === 7 ? DAY_NAMES[dow] : (d.getDate()+"/"+(d.getMonth()+1))}
                            </div>
                          )}
                          {graphRange === 30 && d.getDate() % 5 === 0 && (
                            <div style={{ fontSize:8, color:"#374151", lineHeight:1 }}>{d.getDate()}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ display:"flex", justifyContent:"flex-end", marginTop:6 }}>
                    <span style={{ fontSize:10, color:"#2A3040" }}>最大 {Math.floor(graphMax/3600)}h{Math.floor((graphMax%3600)/60)}m</span>
                  </div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:"6px 14px", marginTop:8, paddingTop:8, borderTop:"1px solid #1C1F2E" }}>
                    {subjects.map(s => {
                      const totalInRange = graphDays.reduce((sum, k) => sum + getSecsForDate(k, s.id), 0);
                      if (!totalInRange) return null;
                      return (
                        <div key={s.id} style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <div style={{ width:8, height:8, borderRadius:2, background:s.color }} />
                          <span style={{ fontSize:10, color:"#6B7280" }}>{s.short} {Math.floor(totalInRange/3600)}h{Math.floor((totalInRange%3600)/60)}m</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>
          );
        })()}

        {/* ── LIST TAB ── */}
        {tab === "list" && (() => {
          const isDateMode = listMode === "date";
          const listD = new Date(listDate + "T00:00:00");
          const isTodayList = listDate === toKey(new Date());

          const filtered = [...sessions].reverse().filter(s => {
            if (isDateMode && s.date !== listDate) return false;
            if (listDoneTab === "undone" && s.done) return false;
            if (listDoneTab === "done" && !s.done) return false;
            if (listSubjectFilter !== "all" && s.subject !== listSubjectFilter) return false;
            if (listReviewFilter === "review" && s.review === false) return false;
            if (listReviewFilter === "noreview" && s.review !== false) return false;
            if (listSearch.trim()) {
              const q = listSearch.trim().toLowerCase();
              const sub = subjects.find(x => x.id === s.subject);
              if (!s.content.toLowerCase().includes(q) && !(sub?.label.includes(q))) return false;
            }
            return true;
          });

          const undoneCount = [...sessions].filter(s => isDateMode ? s.date === listDate && !s.done : !s.done).length;
          const doneCount = [...sessions].filter(s => isDateMode ? s.date === listDate && s.done : s.done).length;

          const groups = [];
          if (!isDateMode) {
            filtered.forEach(s => {
              const last = groups[groups.length - 1];
              if (last && last.date === s.date) last.items.push(s);
              else groups.push({ date: s.date, items: [s] });
            });
          }

          function fmtGroupDate(key) {
            const d = new Date(key + "T00:00:00");
            const todayKey = toKey(new Date());
            const yesterdayKey = addDays(todayKey, -1);
            if (key === todayKey) return "今日";
            if (key === yesterdayKey) return "昨日";
            return (d.getMonth()+1) + "月" + d.getDate() + "日（" + DAY_NAMES[d.getDay()] + "）";
          }

          return (
            <div style={{ padding:"16px 18px" }}>
              <div style={{ display:"flex", background:"#13151F", borderRadius:12, padding:4, marginBottom:10, border:"1px solid #1C1F2E" }}>
                <button onClick={() => setListDoneTab("all")} style={{ flex:1, padding:"9px", borderRadius:9, border:"none", background: listDoneTab==="all"?"#1C1F2E":"transparent", color: listDoneTab==="all"?"#E5E1D8":"#4B5563" }}></button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

function SessionCard({ s, subjects, showDate, onTap }) {
  const sub = subjects.find(x => x.id===s.subject)||subjects[0];
  return (
    <div onClick={onTap} style={{ padding:"14px 16px", background:"#13151F", borderRadius:14, borderLeft:"4px solid "+sub.color, marginBottom:8, opacity: s.done?0.5:1, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
        <span style={{ fontSize:11, color:sub.color, fontWeight:700 }}>{sub.label}</span>
        {s.review === false && <span style={{ fontSize:9, background:"#1C1F2E", padding:"1px 4px", borderRadius:5, color:"#4B5563" }}>復習なし</span>}
        {showDate && <span style={{ fontSize:11, color:"#374151", marginLeft:"auto" }}>{d.getMonth()+1}/{d.getDate()}</span>}
      </div>
      <div style={{ fontSize:13, color: s.done?"#6B7280":"#9CA3AF", lineHeight:1.5 }}>{s.content.length>60?s.content.slice(0,60)+"…":s.content}</div>
    </div>
  );
}

function ReviewCard({ r, subjects, showDate, onTap }) {
  const sub = subjects.find(x => x.id===r.subject)||subjects[0];
  return (
    <div onClick={onTap} style={{ padding:"12px 16px", background:"#13151F", borderRadius:14, borderLeft:"4px solid "+sub.color+"40", marginBottom:8, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
        <span style={{ fontSize:11, color:sub.color+"CC", fontWeight:700 }}>🔄 {sub.label}</span>
        <span style={{ fontSize:11, color:"#374151" }}>· {r.intervalLabel}</span>
        {showDate && <span style={{ fontSize:11, color:"#374151", marginLeft:"auto" }}>{r.dateLabel}</span>}
      </div>
      <div style={{ fontSize:13, color: r.done?"#6B7280":"#E5E1D8", lineHeight:1.5 }}>{r.content.length>60?r.content.slice(0,60)+"…":r.content}</div>
    </div>
  );
}

const navBtn = {
  background: "#13151F",
  border: "1px solid #1C1F2E",
  color: "#9CA3AF",
  fontSize: 18,
  width: 32,
  height: 32,
  borderRadius: 8,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  paddingBottom: 2,
  WebkitTapHighlightColor: "transparent"
};
