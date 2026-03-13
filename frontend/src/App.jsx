import { useState, useEffect } from 'react';
import {
  saveJournalEntry,
  getJournalEntries,
  analyzeJournalText,
  getJournalInsights
} from './api';
import { Leaf, Droplets, Mountain, Send, Brain, Loader2 } from 'lucide-react';

// Hardcoded user ID for this assignment
const USER_ID = 'user_123';

function App() {
  const [entries, setEntries] = useState([]);
  const [insights, setInsights] = useState(null);
  const [text, setText] = useState('');
  const [ambience, setAmbience] = useState('forest');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [history, stats] = await Promise.all([
        getJournalEntries(USER_ID),
        getJournalInsights(USER_ID)
      ]);
      setEntries(history);
      setInsights(stats);
    } catch (err) {
      console.error("Error loading data:", err);
    }
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeJournalText(text);
      setAnalysisResult(result);
    } catch (err) {
      console.error("Analysis failed:", err);
      alert("Failed to analyze text. Check if backend is running and API key is set.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!text.trim()) return;
    setIsSaving(true);

    // If user hasn't analyzed yet, but clicks save, we just save without analysis
    // Or we could auto-analyze. Here, we just save what we currently have.
    const entryData = {
      userId: USER_ID,
      ambience,
      text,
      emotion: analysisResult?.emotion || null,
      summary: analysisResult?.summary || null,
      keywords: analysisResult?.keywords || null
    };

    try {
      await saveJournalEntry(entryData);
      setText('');
      setAnalysisResult(null);
      await loadData(); // Reload history and insights
    } catch (err) {
      console.error("Save failed:", err);
      alert("Failed to save entry.");
    } finally {
      setIsSaving(false);
    }
  };

  const ambienceConfig = {
    forest: { icon: <Leaf className="w-5 h-5 text-forest-500" />, bg: 'bg-forest-100', border: 'border-forest-500', text: 'text-forest-900', label: 'Forest' },
    ocean: { icon: <Droplets className="w-5 h-5 text-ocean-500" />, bg: 'bg-ocean-100', border: 'border-ocean-500', text: 'text-ocean-900', label: 'Ocean' },
    mountain: { icon: <Mountain className="w-5 h-5 text-mountain-500" />, bg: 'bg-mountain-100', border: 'border-mountain-500', text: 'text-mountain-900', label: 'Mountain' }
  };

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto space-y-8 font-sans">
      <header className="flex items-center gap-3">
        <Leaf className="w-8 h-8 text-forest-500" />
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-forest-500 to-ocean-500">
          ArvyaX AI Journal
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Compose & Insights */}
        <div className="lg:col-span-2 space-y-6">

          {/* Composer */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-xl font-semibold mb-4 text-slate-800">New Entry</h2>

            {/* Ambience Selector */}
            <div className="flex gap-3 mb-4">
              {Object.entries(ambienceConfig).map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => setAmbience(key)}
                  className={\`flex items-center gap-2 px-4 py-2 rounded-full border-2 transition-all \${
                ambience === key
                  ?\`\${config.border} \${config.bg} shadow-sm\`
              : 'border-transparent bg-slate-100 hover:bg-slate-200 text-slate-500'
                  }\`}
                >
              {config.icon}
              <span className={\`font-medium \${ambience === key ? config.text : ''}\`}>{config.label}</span>
          </button>
              ))}
        </div>

        <textarea
          className="w-full min-h-[150px] p-4 rounded-xl border border-slate-200 focus:border-forest-500 focus:ring-1 focus:ring-forest-500 outline-none resize-y transition-all mb-4 text-slate-700"
          placeholder={\`How did the \${ambience} session make you feel?...\`}
        value={text}
        onChange={(e) => setText(e.target.value)}
            />

        {/* Analysis Result Display */}
        {analysisResult && (
          <div className="mb-4 p-4 bg-slate-50 rounded-xl border border-slate-100 animated fadeIn">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="w-5 h-5 text-purple-500" />
              <span className="font-semibold text-slate-700">AI Analysis</span>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <p><span className="font-medium text-slate-800">Primary Emotion:</span> <span className="capitalize">{analysisResult.emotion}</span></p>
              <p><span className="font-medium text-slate-800">Summary:</span> {analysisResult.summary}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {analysisResult.keywords?.map((kw, i) => (
                  <span key={i} className="px-2 py-1 bg-purple-100 text-purple-700 rounded-md text-xs font-medium">#{kw}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !text.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            Analyze
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !text.trim()}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50 shadow-sm"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Save Entry
          </button>
        </div>
      </div>

    </div>

        {/* Right Column: History & Insights */ }
  <div className="space-y-6">

    {/* Insights Panel */}
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
      <h2 className="text-xl font-semibold mb-4 text-slate-800">Your Insights</h2>
      {insights ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-500 font-medium">Total Sessions</span>
            <span className="text-xl font-bold text-slate-800">{insights.totalEntries}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-500 font-medium">Top Emotion</span>
            <span className="text-lg font-semibold capitalize text-purple-600">
              {insights.topEmotion || 'N/A'}
            </span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-500 font-medium">Favorite Ambience</span>
            <div className="flex items-center gap-2">
              {insights.mostUsedAmbience && ambienceConfig[insights.mostUsedAmbience]?.icon}
              <span className="text-lg font-semibold capitalize text-slate-800">
                {insights.mostUsedAmbience || 'N/A'}
              </span>
            </div>
          </div>
          {insights.recentKeywords?.length > 0 && (
            <div className="mt-4">
              <span className="text-sm font-medium text-slate-500 block mb-2">Common Themes</span>
              <div className="flex flex-wrap gap-2">
                {insights.recentKeywords.map((kw, i) => (
                  <span key={i} className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      )}
    </div>

    {/* History Panel */}
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 max-h-[500px] overflow-y-auto">
      <h2 className="text-xl font-semibold mb-4 text-slate-800">Recent Entries</h2>
      {entries.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-4">No entries yet.</p>
      ) : (
        <div className="space-y-4">
          {entries.map(entry => {
            const config = ambienceConfig[entry.ambience] || ambienceConfig.forest;
            return (
                     <div key={entry.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                       <div className="flex justify-between items-start mb-2">
                         <div className="flex items-center gap-2">
                           <div className={\`p-1.5 rounded-lg \${config.bg}\`}>
                             {config.icon}
                           </div>
                           <span className="text-xs text-slate-500 font-medium">
                             {new Date(entry.createdAt).toLocaleDateString()}
                           </span>
                         </div>
                         {entry.emotion && (
                           <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium capitalize">
                             {entry.emotion}
                           </span>
                         )}
                       </div>
                       <p className="text-sm text-slate-700 mb-2 line-clamp-3">{entry.text}</p>
                       {
              entry.keywords && entry.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {entry.keywords.map((kw, i) => (
                    <span key={i} className="text-[10px] text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                      {kw}
                    </span>
                  ))}
                </div>
              )
            }
                     </div>
      );
                 })}
    </div>
             )}
  </div>

        </div >
      </div >
    </div >
  );
}

export default App;
