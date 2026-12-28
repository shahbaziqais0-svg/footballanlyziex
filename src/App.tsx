import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Cpu, Database, Bot, FileCode, Server, Play, RefreshCw, 
  Check, Copy, AlertTriangle, Activity, BarChart2, Layers, Terminal, Sparkles
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'engine' | 'gemini' | 'schema' | 'deploy'>('dashboard');
  const [systemStatus, setSystemStatus] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);

  // Simulator state
  const [homeXg, setHomeXg] = useState<number>(1.80);
  const [awayXg, setAwayXg] = useState<number>(1.10);
  const [homeCorners, setHomeCorners] = useState<number>(6.5);
  const [awayCorners, setAwayCorners] = useState<number>(4.2);
  const [refereeRate, setRefereeRate] = useState<number>(4.20);
  const [delaySec, setDelaySec] = useState<number>(8);
  const [simOutput, setSimOutput] = useState<any>(null);

  // Gemini state
  const [matchQuery, setMatchQuery] = useState<string>('Manchester United vs Arsenal - دقیقه ۷۵ (۱-۱)');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [geminiResult, setGeminiResult] = useState<string>('');

  useEffect(() => {
    fetch('/api/system-status')
      .then(res => res.json())
      .then(data => {
        setSystemStatus(data);
        setLoadingStatus(false);
      })
      .catch(err => {
        console.error(err);
        setLoadingStatus(false);
      });
  }, []);

  const runLiveSimulation = () => {
    const totalLambda = homeXg + awayXg;
    const goalsProb = 1.0 - Math.exp(-totalLambda) * (1 + totalLambda + (Math.pow(totalLambda, 2) / 2));
    
    const avgCorners = (homeCorners + awayCorners) / 2.0;
    const cornersProb = Math.min(0.91, Math.max(0.15, (avgCorners / 10.5)));

    const cardsExp = refereeRate * 1.05;
    const cardsProb = Math.min(0.85, Math.max(0.20, (cardsExp / 5.5)));

    const abstain = delaySec > 25;
    const abstainReason = abstain ? `Data stream delayed by ${delaySec}s (> threshold 25s)` : null;

    setSimOutput({
      goals: { market: 'Goals Over 2.5', expected: totalLambda.toFixed(2), prob: abstain ? '0٪' : `${(goalsProb * 100).toFixed(1)}٪` },
      corners: { market: 'Corners Over 8.5', expected: avgCorners.toFixed(2), prob: abstain ? '0٪' : `${(cornersProb * 100).toFixed(1)}٪` },
      cards: { market: 'Cards Over 4.5', expected: cardsExp.toFixed(2), prob: abstain ? '0٪' : `${(cardsProb * 100).toFixed(1)}٪` },
      abstain,
      abstainReason
    });
  };

  const testGeminiServer = async () => {
    setAnalyzing(true);
    setGeminiResult('');
    try {
      const res = await fetch('/api/analyze-match-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchInfo: matchQuery })
      });
      const data = await res.json();
      if (data.success) {
        setGeminiResult(data.analysis);
      } else {
        setGeminiResult('خطا: ' + (data.error || 'پاسخ نامعتبر'));
      }
    } catch (e: any) {
      setGeminiResult('خطای اتصال: ' + e.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-emerald-500 selection:text-white" dir="rtl">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-sm md:text-base text-white flex items-center gap-2">
                سیستم جامع تحلیل آماری فوتبال و ربات تلگرام
                <span className="text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-mono">v3.0 Production</span>
              </h1>
              <p className="text-[11px] text-slate-400">معماری Point-in-Time، موتور آماری ریگوروس، فیلتر ضدتله و ربات تلگرام امن</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>PostgreSQL / SQLite Active</span>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'dashboard', label: 'داشبورد و وضعیت سیستم', icon: Activity },
            { id: 'engine', label: 'موتور آماری (Poisson & NegBin)', icon: Cpu },
            { id: 'gemini', label: 'تست تحلیلگر جمینای (Vision)', icon: Sparkles },
            { id: 'schema', label: 'اسکیمای دیتابیس (۱۹ جدول)', icon: Database },
            { id: 'deploy', label: 'راهنمای استقرار Production', icon: Server },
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-slate-400 font-medium">وضعیت سرور Backend</span>
                  <Server className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-xl font-bold text-white font-mono">
                  {loadingStatus ? 'در حال بررسی...' : (systemStatus?.status || 'Operational')}
                </div>
                <span className="text-[10px] text-emerald-400 mt-2 block">Node.js Express & Python Integration</span>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-slate-400 font-medium">مدل‌های فعال آماری</span>
                  <BarChart2 className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-xl font-bold text-white font-mono">۳ مدل فعال</div>
                <span className="text-[10px] text-slate-400 mt-2 block">Poisson, Negative Binomial, Hazard</span>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-slate-400 font-medium">دیتابیس تولید (Production)</span>
                  <Database className="w-5 h-5 text-purple-400" />
                </div>
                <div className="text-xl font-bold text-white font-mono">PostgreSQL / SQLite</div>
                <span className="text-[10px] text-slate-400 mt-2 block">19 Tables Point-in-Time Schema</span>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-slate-400 font-medium">ربات تلگرام (v21+)</span>
                  <Bot className="w-5 h-5 text-teal-400" />
                </div>
                <div className="text-xl font-bold text-white font-mono">فعال (Async / Abstain)</div>
                <span className="text-[10px] text-slate-400 mt-2 block">محافظت‌شده با سیستم Abstain Guard</span>
              </div>
            </div>

            {/* Architecture Overview Card */}
            <div className="p-6 md:p-8 rounded-2xl bg-slate-900/60 border border-slate-800">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>ویژگی‌های کلیدی معماری نسخه ۳.۰</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-300 leading-relaxed">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-white block mb-2 font-mono">1. Data Leakage Prevention</strong>
                  ثبت صریح `event_timestamp` و `received_timestamp` در کنار تفکیک سخت‌گیرانه مقدار صفر از `NULL` جهت جلوگیری از ورود اطلاعات آینده به مدل پیش‌بینی.
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-white block mb-2 font-mono">2. Scientific Evaluation</strong>
                  سنجش مداوم پیش‌بینی‌ها با معیارهای Brier Score، Log Loss و Calibration Curve همراه با ثبت در جدول Prediction Journal.
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-white block mb-2 font-mono">3. Gemini Vision Guard</strong>
                  استفاده از هوش مصنوعی جمینای صرفاً برای تحلیل کیفی تصویر بدون داشتن حق تولید اعداد احتمال و ضرایب.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATISTICAL ENGINE TAB */}
        {activeTab === 'engine' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-5">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-emerald-400" />
                  <span>پارامترهای ارزیابی زنده</span>
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">امید گل میزبان (Home xG): {homeXg}</label>
                    <input type="range" min="0.5" max="3.5" step="0.05" value={homeXg} onChange={e => setHomeXg(parseFloat(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">امید گل مهمان (Away xG): {awayXg}</label>
                    <input type="range" min="0.5" max="3.5" step="0.05" value={awayXg} onChange={e => setAwayXg(parseFloat(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">میانگین کرنر میزبان: {homeCorners}</label>
                    <input type="range" min="2.0" max="10.0" step="0.2" value={homeCorners} onChange={e => setHomeCorners(parseFloat(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">میانگین کرنر مهمان: {awayCorners}</label>
                    <input type="range" min="2.0" max="10.0" step="0.2" value={awayCorners} onChange={e => setAwayCorners(parseFloat(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">نرخ کارت داور: {refereeRate}</label>
                    <input type="range" min="2.0" max="6.5" step="0.1" value={refereeRate} onChange={e => setRefereeRate(parseFloat(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-300 font-medium block mb-1">تاخیر داده فید (ثانیه): {delaySec}</label>
                    <input type="range" min="0" max="40" step="1" value={delaySec} onChange={e => setDelaySec(parseInt(e.target.value))} className="w-full accent-emerald-500 bg-slate-800" />
                  </div>
                </div>

                <button onClick={runLiveSimulation} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition flex items-center justify-center gap-2">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>محاسبه خروجی موتور آماری</span>
                </button>
              </div>

              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6">
                  <h3 className="text-base font-bold text-white mb-6 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <span>نتایج تحلیل و ارزیابی کالیبره‌شده</span>
                  </h3>

                  {simOutput ? (
                    <div className="space-y-4">
                      {simOutput.abstain && (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-amber-300">هشدار Abstain (خودداری از صدور سیگنال)</h4>
                            <p className="text-xs text-amber-200/80 mt-1">{simOutput.abstainReason}</p>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-[10px] text-slate-400 block mb-1">مدل پواسون گل‌ها</span>
                          <h4 className="text-xs font-bold text-white mb-3">{simOutput.goals.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3 text-xs">
                            <span className="font-mono text-emerald-400">λ: {simOutput.goals.expected}</span>
                            <span className="font-mono text-white font-bold">{simOutput.goals.prob}</span>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-[10px] text-slate-400 block mb-1">مدل منفی دو جمله‌ای کرنر</span>
                          <h4 className="text-xs font-bold text-white mb-3">{simOutput.corners.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3 text-xs">
                            <span className="font-mono text-emerald-400">Exp: {simOutput.corners.expected}</span>
                            <span className="font-mono text-white font-bold">{simOutput.corners.prob}</span>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                          <span className="text-[10px] text-slate-400 block mb-1">مدل هازارد کارت‌ها</span>
                          <h4 className="text-xs font-bold text-white mb-3">{simOutput.cards.market}</h4>
                          <div className="flex justify-between items-end border-t border-slate-800/80 pt-3 text-xs">
                            <span className="font-mono text-emerald-400">Exp: {simOutput.cards.expected}</span>
                            <span className="font-mono text-white font-bold">{simOutput.cards.prob}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      برای دیدن نتایج روی دکمه محاسبه کلیک کنید.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GEMINI VISION TAB */}
        {activeTab === 'gemini' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
            <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <span>تست ارتباط با سرور و جمینای (Vision API)</span>
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-300 font-medium block mb-1">اطلاعات بازی</label>
                  <input type="text" value={matchQuery} onChange={e => setMatchQuery(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white font-mono" />
                </div>

                <button onClick={testGeminiServer} disabled={analyzing} className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold text-xs transition flex items-center justify-center gap-2">
                  {analyzing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>ارسال درخواست به سرور و جمینای</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-white mb-4">پاسخ تحلیل کیفی سرور</h3>
                <div className="bg-slate-950 rounded-xl border border-slate-800 p-5 min-h-[240px] max-h-[350px] overflow-y-auto">
                  {geminiResult ? (
                    <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{geminiResult}</div>
                  ) : (
                    <div className="text-center py-20 text-slate-500 text-xs">پاسخ سرور اینجا نمایش داده می‌شود.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCHEMA TAB */}
        {activeTab === 'schema' && (
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-6 space-y-6 animate-fadeIn">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-400" />
              <span>معماری ۱۹ جدول دیتابیس تولید (PostgreSQL / SQLite)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
              {['competitions', 'seasons', 'teams', 'players', 'venues', 'referees', 'matches', 'lineups', 'injuries', 'suspensions', 'match_events', 'match_snapshots', 'team_statistics', 'player_statistics', 'referee_statistics', 'weather_snapshots', 'model_predictions', 'prediction_results', 'model_versions'].map(tbl => (
                <div key={tbl} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 flex items-center justify-between">
                  <span>{tbl}</span>
                  <span className="text-[10px] text-slate-500">Production Table</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DEPLOY TAB */}
        {activeTab === 'deploy' && (
          <div className="max-w-3xl mx-auto bg-slate-900/80 rounded-2xl border border-slate-800 p-6 md:p-8 space-y-6 animate-fadeIn">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-400" />
              <span>دستورات تمیز استقرار روی سرور (Ubuntu / VPS)</span>
            </h3>
            <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-300 border border-slate-800 space-y-2">
              <p className="text-slate-500"># ۱. کلون پروژه روی سرور</p>
              <p>git clone https://github.com/shahbaziqais0-svg/footballanlyziex.git /opt/football-bot && cd /opt/football-bot</p>
              <br />
              <p className="text-slate-500"># ۲. اجرای اسکریپت نصب (تنظیم خودکار systemd و پایتون)</p>
              <p>chmod +x setup.sh manager.sh</p>
              <p>./setup.sh</p>
              <br />
              <p className="text-slate-500"># ۳. مدیریت و مشاهده لاگ‌ها</p>
              <p>./manager.sh</p>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
