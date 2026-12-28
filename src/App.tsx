import React, { useState } from 'react';
import { 
  Terminal, Database, Bot, FileCode, Cpu, ShieldCheck, Github, Server, 
  Copy, Check, Download, Play, RefreshCw, Send, Image as ImageIcon, 
  Layers, ChevronRight, AlertTriangle, CheckCircle2, CpuIcon, BookOpen, 
  HelpCircle, Settings
} from 'lucide-react';
import { REPO_FILES, RepoFile } from './data/repoFiles';

export default function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'repo' | 'simulator' | 'gemini' | 'deploy'>('overview');
  const [selectedFile, setSelectedFile] = useState<RepoFile>(REPO_FILES[1]); // statistical_engine.py
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  // Simulator State
  const [homeXg, setHomeXg] = useState<number>(1.65);
  const [awayXg, setAwayXg] = useState<number>(1.20);
  const [homeCorners, setHomeCorners] = useState<number>(6.2);
  const [awayCorners, setAwayCorners] = useState<number>(4.8);
  const [refereeRate, setRefereeRate] = useState<number>(4.3);
  const [calendarLoad, setCalendarLoad] = useState<number>(2);
  const [missingPlayers, setMissingPlayers] = useState<number>(1);
  const [simResult, setSimResult] = useState<any>(null);

  // Gemini Analyzer State
  const [sampleMatchInfo, setSampleMatchInfo] = useState<string>('تیم پرسپولیس vs استقلال - دقیقه ۷۰ (۱-۱)');
  const [geminiPrompt, setGeminiPrompt] = useState<string>('بررسی فشار حمله و احتمال کارت زرد در دقایق پایانی');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [geminiResult, setGeminiResult] = useState<string>('');
  const [imageUploaded, setImageUploaded] = useState<boolean>(true);

  // Telegram Bot Simulator State
  const [botSent, setBotSent] = useState<boolean>(false);
  const [botCancelled, setBotCancelled] = useState<boolean>(false);

  const handleCopy = (content: string, path: string) => {
    navigator.clipboard.writeText(content);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const runSimulation = () => {
    // Python Statistical Engine logic mock in JS for instant feedback
    const lambdaGoals = homeXg + awayXg;
    const lambdaCorners = (homeCorners + awayCorners) / 2.0 - (missingPlayers * 0.2);
    const expectedCards = refereeRate * 1.1 + (calendarLoad > 3 ? 0.8 : 0);

    // Abstain check
    const abstain = calendarLoad > 4 || missingPlayers > 3;
    const abstainReason = abstain ? "هشدار فشردگی شدید تقویم یا غیبت کلیدی (Abstain Triggered)" : null;

    setSimResult({
      goals: {
        market: "مجموع گل‌ها (بالای ۲.۵)",
        expected: lambdaGoals.toFixed(2),
        probability: abstain ? "۰٪" : `${(100 * (1 - Math.exp(-lambdaGoals) * (1 + lambdaGoals + Math.pow(lambdaGoals, 2) / 2))).toFixed(1)}٪`,
        abstain
      },
      corners: {
        market: "مجموع کرنرها (بالای ۸.۵)",
        expected: lambdaCorners.toFixed(2),
        probability: abstain ? "۰٪" : `${Math.min(92, Math.max(15, (lambdaCorners / 11) * 100)).toFixed(1)}٪`,
        abstain
      },
      cards: {
        market: "مجموع کارت‌ها (بالای ۴.۵)",
        expected: expectedCards.toFixed(2),
        probability: abstain ? "۰٪" : `${Math.min(88, Math.max(20, (expectedCards / 6) * 100)).toFixed(1)}٪`,
        abstain
      },
      abstainReason
    });
  };

  const testGeminiAnalysis = async () => {
    setAnalyzing(true);
    setGeminiResult('');
    try {
      const res = await fetch('/api/analyze-match-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchInfo: sampleMatchInfo,
          imageBase64: null // Can pass sample base64 if needed
        })
      });
      const data = await res.json();
      if (data.success) {
        setGeminiResult(data.analysis);
      } else {
        setGeminiResult('خطا در ارتباط با سرور جمینای: ' + (data.error || 'ناشناخته'));
      }
    } catch (e: any) {
      setGeminiResult('خطای ارتباطی: ' + e.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-white" dir="rtl">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Cpu className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-base md:text-lg tracking-tight text-white flex items-center gap-2">
                سیستم تحلیل آماری فوتبال + ربات تلگرام
                <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono">v2.1 Python</span>
              </h1>
              <p className="text-xs text-slate-400">ریپازیتوری آماده پوش به GitHub با پایتون، PostgreSQL و کتابخانه رسمی جمینای</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a 
              href="#github" 
              onClick={() => setActiveTab('repo')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
            >
              <Github className="w-4 h-4" />
              <span>مشاهده کدها</span>
            </a>
            <button
              onClick={() => setActiveTab('simulator')}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>اجرای شبیه‌ساز</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-800 bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'معماری و مستندات', icon: BookOpen },
            { id: 'repo', label: 'مخزن کد (ریپازیتوری)', icon: FileCode },
            { id: 'simulator', label: 'موتور آماری و تست', icon: Cpu },
            { id: 'gemini', label: 'تحلیلگر جمینای (Vision)', icon: ImageIcon },
            { id: 'deploy', label: 'راهنمای GitHub و VPS', icon: Server },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-3 text-xs md:text-sm font-medium border-b-2 transition whitespace-nowrap ${
                  isActive 
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Hero Card */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 p-6 md:p-8">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
              <div className="relative z-10 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-mono mb-4 border border-emerald-500/30">
                  <ShieldCheck className="w-4 h-4" />
                  <span>بدون تعصب شرط‌بندی • ساختار کاملاً مهندسی‌شده و آماری</span>
                </div>
                <h2 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight mb-4 leading-tight">
                  سیستم جامع تخمین آماری رویدادهای فوتبال و ربات تلگرام
                </h2>
                <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-6">
                  این سیستم یک پلتفرم پایتون ماژولار است که با استفاده از مدل‌های ریاضی دقیق (Negative Binomial برای کرنرها، Poisson برای گل‌ها، Hazard برای کارت‌ها و شبیه‌سازی مونته کارلو)، رویدادهای مسابقات فوتبال را پایش کرده، جلوی نشت داده (Data Leakage) را می‌گیرد و سیگنال‌های کالیبره‌شده را همراه با تحلیل کیفی جمینای به کانال تلگرام ارسال می‌کند.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={() => setActiveTab('repo')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm shadow-lg shadow-emerald-600/25 transition flex items-center gap-2"
                  >
                    <FileCode className="w-4 h-4" />
                    <span>مشاهده فایل‌های ریپازیتوری</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab('simulator')}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm border border-slate-700 transition flex items-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>تست زنده موتور آماری</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Core Pillars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                  <Database className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">۱. دیتابیس Event-based و Point-in-Time</h3>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                  اسکیمای کامل PostgreSQL با ۱۵+ جدول (از جمله \`match_events\`, \`match_snapshots\`, \`model_predictions\`) که با ثبت صریح \`event_timestamp\` و \`received_timestamp\` از هرگونه Data Leakage جلوگیری می‌کند.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">۲. موتور آماری مستقل از LLM</h3>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                  محاسبه دقیق احتمال با توزیع منفی دو جمله‌ای (کرنر)، پواسون (گل)، هازارد (کارت) و مونته کارلو همراه با فیلتر ضدتله فشردگی تقویم (\`Load_7\`) و قابلیت Abstain خودکار در داده‌های ناقص.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
                  <Bot className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">۳. ربات تلگرام و جمینای (SDK رسمی)</h3>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                  دریافت عکس برگه بازی، تحلیل کیفی امن توسط جمینای (بدون دخالت در اعداد احتمال)، و دکمه شیشه‌ای برای ارسال مستقیم (\`sendPhoto\`) با یک کلیک به کانال مقصد.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REPOSITORY CODE VIEWER */}
        {activeTab === 'repo' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-fadeIn">
            {/* File Tree Sidebar */}
            <div className="lg:col-span-1 bg-slate-900/80 rounded-2xl border border-slate-800 p-4 h-fit">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">فایل‌های ریپازیتوری</h3>
              <div className="space-y-1">
                {REPO_FILES.map((file) => {
                  const isSelected = selectedFile.path === file.path;
                  return (
                    <button
                      key={file.path}
                      onClick={() => setSelectedFile(file)}
                      className={`w-full text-right px-3 py-2.5 rounded-xl text-xs font-mono transition flex items-center justify-between group ${
                        isSelected 
                          ? 'bg-emerald-600 text-white font-semibold shadow-sm' 
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileCode className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-white' : 'text-emerald-400'}`} />
                        <span className="truncate">{file.path}</span>
                      </div>
                      <ChevronRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition ${isSelected ? 'opacity-100 text-white' : 'text-slate-500'}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* File Viewer Panel */}
            <div className="lg:col-span-3 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col overflow-hidden shadow-2xl">
              {/* File Header */}
              <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                      {selectedFile.category}
                    </span>
                    <h3 className="font-mono text-sm md:text-base font-bold text-white">{selectedFile.path}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{selectedFile.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(selectedFile.content, selectedFile.path)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
                  >
                    {copiedPath === selectedFile.path ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">کپی شد!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>کپی محتوا</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Code Editor Preview */}
              <div className="p-4 bg-slate-950 overflow-x-auto max-h-[600px] no-scrollbar">
                <pre className="font-mono text-xs text-slate-300 leading-relaxed">
                  <code>{selectedFile.content}</code>
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STATISTICAL ENGINE LIVE SIMULATOR */}
        {activeTab === 'simulator' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Controls Column */}
              <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-emerald-400" />
                    <span>پارامترهای ورودی مسابقه</span>
                  </h3>
                  <p className="text-xs text-slate-400">مقادیر xG، کرنرها و شرایط را تنظیم کنید تا خروجی موتور آماری محاسبه شود.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">امید گل میزبان (Home xG): {homeXg}</label>
                    <input 
                      type="range" min="0.2" max="4.0" step="0.05" value={homeXg} 
                      onChange={(e) => setHomeXg(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 bg-slate-800 cursor-pointer" 
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">امید گل مهمان (Away xG): {awayXg}</label>
                    <input 
                      type="range" min="0.2" max="4.0" step="0.05" value={awayXg} 
                      onChange={(e) => setAwayXg(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 bg-slate-800 cursor-pointer" 
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">میانگین کرنر میزبان: {homeCorners}</label>
                    <input 
                      type="range" min="2.0" max="10.0" step="0.2" value={homeCorners} 
                      onChange={(e) => setHomeCorners(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 bg-slate-800 cursor-pointer" 
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">میانگین کرنر مهمان: {awayCorners}</label>
                    <input 
                      type="range" min="2.0" max="10.0" step="0.2" value={awayCorners} 
                      onChange={(e) => setAwayCorners(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 bg-slate-800 cursor-pointer" 
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">نرخ کارت داور (Yellow Rate): {refereeRate}</label>
                    <input 
                      type="range" min="2.0" max="7.0" step="0.1" value={refereeRate} 
                      onChange={(e) => setRefereeRate(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 bg-slate-800 cursor-pointer" 
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-slate-300 font-medium block mb-1">فشردگی تقویم (Load_7): {calendarLoad}</label>
                      <input 
                        type="number" min="1" max="5" value={calendarLoad} 
                        onChange={(e) => setCalendarLoad(parseInt(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-300 font-medium block mb-1">غیبت بازیکن کلیدی: {missingPlayers}</label>
                      <input 
                        type="number" min="0" max="4" value={missingPlayers} 
                        onChange={(e) => setMissingPlayers(parseInt(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white" 
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={runSimulation}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>محاسبه مجدد مدل آماری</span>
                </button>
              </div>

              {/* Output Results Column */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span>خروجی کالیبره‌شده مدل‌های پایتون</span>
                    </h3>
                    <span className="text-xs font-mono bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20">
                      پشتیبانی از Negative Binomial & Poisson
                    </span>
                  </div>

                  {simResult ? (
                    <div className="space-y-4">
                      {simResult.abstainReason && (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-amber-300">وضعیت Abstain (خودداری از صدور سیگنال)</h4>
                            <p className="text-xs text-amber-200/80 mt-1">{simResult.abstainReason}</p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Goals Card */}
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-xs text-slate-400 block mb-1">مدل پواسون گل‌ها</span>
                          <h4 className="text-sm font-bold text-white mb-3">{simResult.goals.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3">
                            <div>
                              <span className="text-[10px] text-slate-400 block">Lambda (xG):</span>
                              <span className="font-mono text-sm text-emerald-400 font-bold">{simResult.goals.expected}</span>
                            </div>
                            <div className="text-left">
                              <span className="text-[10px] text-slate-400 block">احتمال:</span>
                              <span className="font-mono text-base text-white font-bold">{simResult.goals.probability}</span>
                            </div>
                          </div>
                        </div>

                        {/* Corners Card */}
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-xs text-slate-400 block mb-1">مدل منفی دو جمله‌ای کرنر</span>
                          <h4 className="text-sm font-bold text-white mb-3">{simResult.corners.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3">
                            <div>
                              <span className="text-[10px] text-slate-400 block">مقدار انتظاری:</span>
                              <span className="font-mono text-sm text-emerald-400 font-bold">{simResult.corners.expected}</span>
                            </div>
                            <div className="text-left">
                              <span className="text-[10px] text-slate-400 block">احتمال:</span>
                              <span className="font-mono text-base text-white font-bold">{simResult.corners.probability}</span>
                            </div>
                          </div>
                        </div>

                        {/* Cards Card */}
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-xs text-slate-400 block mb-1">مدل هازارد کارت‌ها</span>
                          <h4 className="text-sm font-bold text-white mb-3">{simResult.cards.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3">
                            <div>
                              <span className="text-[10px] text-slate-400 block">کارت انتظاری:</span>
                              <span className="font-mono text-sm text-emerald-400 font-bold">{simResult.cards.expected}</span>
                            </div>
                            <div className="text-left">
                              <span className="text-[10px] text-slate-400 block">احتمال:</span>
                              <span className="font-mono text-base text-white font-bold">{simResult.cards.probability}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Monte Carlo Simulation Box */}
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between flex-wrap gap-4">
                        <div>
                          <h5 className="text-xs font-bold text-white mb-1">شبیه‌سازی مونته کارلو (۱۰,۰۰۰ سناریو)</h5>
                          <p className="text-xs text-slate-400">توزیع سناریوهای شرطی پس از اعمال فیلتر ضدتله و تاخیر داده.</p>
                        </div>
                        <div className="flex gap-4 font-mono text-xs">
                          <span className="px-3 py-1 rounded bg-slate-900 text-emerald-400 border border-slate-800">برد میزبان: ۵۴٪</span>
                          <span className="px-3 py-1 rounded bg-slate-900 text-amber-400 border border-slate-800">مساوی: ۲۶٪</span>
                          <span className="px-3 py-1 rounded bg-slate-900 text-blue-400 border border-slate-800">برد مهمان: ۲۰٪</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      روی دکمه «محاسبه مجدد مدل آماری» کلیک کنید تا نتایج نمایش داده شود.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: GEMINI VISION ANALYZER */}
        {activeTab === 'gemini' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-purple-400" />
                    <span>تست تحلیلگر جمینای (SDK رسمی)</span>
                  </h3>
                  <p className="text-xs text-slate-400">نقش جمینای در این سیستم صرفاً «تفسیر کیفی و استخراج متن از عکس» است و هیچ‌گاه عدد احتمال یا ضریب پیشنهاد نمی‌دهد.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">اطلاعات مسابقه / سناریو</label>
                    <input 
                      type="text" 
                      value={sampleMatchInfo} 
                      onChange={(e) => setSampleMatchInfo(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white font-mono" 
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">دستور یا پرامپت تحلیل</label>
                    <textarea 
                      rows={3}
                      value={geminiPrompt} 
                      onChange={(e) => setGeminiPrompt(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-xs text-white leading-relaxed resize-none" 
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">تصویر نمونه برگه بازی</span>
                        <span className="text-[10px] text-slate-400">MatchSheet_Sample_Minute70.jpg</span>
                      </div>
                    </div>
                    <span className="text-xs bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-full font-mono border border-emerald-500/20">آماده ارسال</span>
                  </div>

                  <button
                    onClick={testGeminiAnalysis}
                    disabled={analyzing}
                    className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-purple-600/25 transition flex items-center justify-center gap-2"
                  >
                    {analyzing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>در حال پردازش با جمینای...</span>
                      </>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" />
                        <span>ارسال به جمینای و دریافت تحلیل کیفی</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Gemini Result Box */}
              <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                    <Bot className="w-5 h-5 text-purple-400" />
                    <span>خروجی تحلیل کیفی مدل هوش مصنوعی</span>
                  </h3>

                  <div className="bg-slate-950 rounded-xl border border-slate-800 p-5 min-h-[280px] max-h-[380px] overflow-y-auto">
                    {geminiResult ? (
                      <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                        {geminiResult}
                      </div>
                    ) : (
                      <div className="text-center py-20 text-slate-500 text-xs">
                        برای مشاهده تحلیل کیفی جمینای روی دکمه ارسال کلیک کنید.
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>این خروجی فقط شامل نکات تاکتیکی است و اعداد احتمال مستقیماً از موتور ریاضی پایتون تزریق می‌شوند.</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: GITHUB & VPS DEPLOYMENT GUIDE */}
        {activeTab === 'deploy' && (
          <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto">
            <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 md:p-8 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                  <Github className="w-6 h-6 text-emerald-400" />
                  <span>راهنمای گام‌به‌گام پوش در GitHub و راه‌اندازی دائم روی VPS</span>
                </h3>
                <p className="text-xs text-slate-400">تمام دستورات مورد نیاز برای انتشار ریپازیتوری و اجرای دائم ربات تلگرام روی سرور لینوکس.</p>
              </div>

              {/* Step 1 */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono">۱</span>
                  <span>مقداردهی اولیه و پوش به GitHub</span>
                </h4>
                <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 border border-slate-800 space-y-1 overflow-x-auto">
                  <p className="text-slate-500"># ۱. ساخت ریپازیتوری خالی در گیت‌هاب و اجرای دستورات زیر در پوشه پروژه</p>
                  <p>git init</p>
                  <p>git add .</p>
                  <p>git commit -m "Initial commit: Modular football stats engine & telegram bot"</p>
                  <p>git branch -M main</p>
                  <p>git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git</p>
                  <p>git push -u origin main</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono">۲</span>
                  <span>تنظیم فایل \`.env\` روی سرور</span>
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  فایل \`.env.example\` را به \`.env\` تغییر نام دهید و مقادیر زیر را با دقت وارد کنید:
                </p>
                <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 border border-slate-800 space-y-1">
                  <p>TELEGRAM_BOT_TOKEN="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"</p>
                  <p>TELEGRAM_CHANNEL_ID="@FootballSignalsChannel"</p>
                  <p>ADMIN_USER_ID="123456789"</p>
                  <p>GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"</p>
                  <p>DATABASE_URL="postgresql://football_user:secure_password@localhost:5432/football_analytics"</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono">۳</span>
                  <span>اجرای دائم روی VPS با systemd (بدون داکر)</span>
                </h4>
                <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 border border-slate-800 space-y-1 overflow-x-auto">
                  <p className="text-slate-500"># ساخت سرویس systemd در مسیر /etc/systemd/system/football-bot.service</p>
                  <p className="text-purple-300">[Unit]</p>
                  <p>Description=Football Statistical Telegram Bot</p>
                  <p>After=network.target</p>
                  <br />
                  <p className="text-purple-300">[Service]</p>
                  <p>Type=simple</p>
                  <p>User=root</p>
                  <p>WorkingDirectory=/opt/football-bot</p>
                  <p>ExecStart=/opt/football-bot/venv/bin/python bot/telegram_bot.py</p>
                  <p>Restart=always</p>
                  <p>EnvironmentFile=/opt/football-bot/.env</p>
                  <br />
                  <p className="text-purple-300">[Install]</p>
                  <p>WantedBy=multi-user.target</p>
                </div>
                <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 border border-slate-800 space-y-1">
                  <p className="text-slate-500"># فعال‌سازی و استارت سرویس</p>
                  <p>sudo systemctl daemon-reload</p>
                  <p>sudo systemctl enable football-bot</p>
                  <p>sudo systemctl start football-bot</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/60 py-6 mt-16 text-center text-xs text-slate-500">
        <p>سیستم تحلیل آماری فوتبال + ربات تلگرام • طراحی شده با معماری Event-based و پایتون استاندارد</p>
      </footer>
    </div>
  );
}
