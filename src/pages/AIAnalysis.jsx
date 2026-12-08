import React, { useState } from 'react';
import {
  Upload,
  Sparkles,
  Save,
  Check,
  RefreshCw,
  Eye,
  Trash2,
  Send,
  ShieldCheck,
  AlertCircle,
  ImageOff,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES } from '../data/authDemoData';
import { compressUploadedImage, analyzeWellImage } from '../utils/visionAnalyzer';
import StatusBadge from '../components/StatusBadge';
import AIDisclaimer from '../components/AIDisclaimer';

export default function AIAnalysis() {
  const { wells, aiAnalyses, submitAiAnalysis } = useApp();
  const { currentUser } = useAuth();

  const [imagePreview, setImagePreview] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  const [selectedWellId, setSelectedWellId] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isInspector = currentUser?.role === USER_ROLES.INSPECTOR;

  const visibleHistory = isInspector
    ? aiAnalyses.filter((a) => a.submittedById === currentUser?.id || a.submittedByName === currentUser?.name)
    : aiAnalyses;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setSaveSuccess(false);

    try {
      const compressed = await compressUploadedImage(file);
      setImagePreview(compressed.dataUrl);
      setImageMeta({
        fileName: compressed.fileName,
        dimensions: `${compressed.width}x${compressed.height}`,
        sizeKb: compressed.fileSizeKb
      });
      setAnalysisResult(null);
      setNotes('');
    } catch (err) {
      setUploadError(err.message || 'Failed to load image file.');
    }
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setImageMeta(null);
    setAnalysisResult(null);
    setSaveSuccess(false);
    setUploadError('');
    setNotes('');
  };

  const handleRunAnalysis = async () => {
    if (!imagePreview) return;
    setIsAnalyzing(true);
    setSaveSuccess(false);
    setUploadError('');

    try {
      const result = await analyzeWellImage(imagePreview);
      setAnalysisResult(result);
      setNotes(result.notesDraft);
    } catch (err) {
      setUploadError(err.message || 'AI optical analysis failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAnalysis = (e) => {
    e.preventDefault();
    if (!analysisResult || !imagePreview) return;

    const matchedWell = selectedWellId ? wells.find((w) => w.id === selectedWellId) : null;

    submitAiAnalysis({
      sourceRole: isInspector ? 'inspector' : 'admin',
      submittedById: currentUser?.id,
      submittedByName: currentUser?.name || (isInspector ? 'Field Inspector' : 'Administrator'),
      wellId: matchedWell?.id || '',
      wellName: matchedWell?.name || customLocation || 'Field Photo Upload',
      district: matchedWell?.district || currentUser?.assignedDistricts?.[0] || 'Jakarta Barat',
      locationLabel: customLocation || matchedWell?.address || 'Uploaded field evidence',
      photoUrl: imagePreview,
      detectedIssue: analysisResult.detectedIssue,
      classification: analysisResult.classification,
      severity: analysisResult.severity,
      confidence: analysisResult.confidence,
      confidenceScore: analysisResult.confidenceScore,
      features: analysisResult.features,
      recommendation: analysisResult.recommendation,
      notes
    });

    setSaveSuccess(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              AI Vision Analysis
            </h1>
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold border border-sky-300 shadow-xs">
              Aqua Vision v2.4
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Upload an actual infiltration well photograph for optical surface classification.{' '}
            {isInspector
              ? 'Submitted inspector analyses are sent directly to the Admin Dashboard for review & technician dispatch.'
              : 'Saved analyses can be reviewed and used to assign repair tasks.'}
          </p>
        </div>
        <AIDisclaimer />
      </div>

      {uploadError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Main Grid: Upload & Analysis Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Upload & Real Preview Box (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="content-card p-5 shadow-xl space-y-4">
            <div className="relative rounded-2xl overflow-hidden aspect-16/10 bg-slate-950 border border-slate-200 flex items-center justify-center shadow-inner">
              {imagePreview ? (
                <>
                  <img
                    src={imagePreview}
                    alt="Uploaded well preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-900/85 text-cyan-300 border border-cyan-400/40 backdrop-blur-md flex items-center gap-2 shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                      UPLOADED PHOTO PREVIEW
                    </span>
                  </div>
                  {imageMeta && (
                    <div className="absolute bottom-3 right-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-900/85 text-white/90 border border-white/20 backdrop-blur-md">
                        {imageMeta.dimensions} &bull; {imageMeta.sizeKb} KB
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center gap-2.5 p-6 text-center text-slate-300 hover:bg-slate-900/70 transition-colors">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
                    <ImageOff className="w-7 h-7 text-cyan-300" />
                  </div>
                  <div className="text-sm font-bold text-white">No Photo Uploaded Yet</div>
                  <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                    Belum ada foto yang diunggah. Klik di sini atau gunakan tombol di bawah untuk mengunggah foto asli sumur resapan dari perangkat Anda.
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Upload Controls & Analyze Action */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <label className="cursor-pointer px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-2 transition-colors border border-slate-200">
                  <Upload className="w-4 h-4 text-sky-600" />
                  <span>{imagePreview ? 'Change Photo' : 'Upload Photo from Device'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {imagePreview && (
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleRunAnalysis}
                disabled={!imagePreview || isAnalyzing}
                className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold flex items-center gap-2 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>Analyzing Image...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-cyan-200" />
                    <span>Analyze Image</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Real Saved AI Analyses History (Empty until user runs & saves an analysis) */}
          <div className="content-card p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {isInspector ? 'My Submitted AI Vision Analyses' : 'Saved AI Vision Analyses'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Only real user-uploaded photos and verified analysis outputs are stored here.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {visibleHistory.length} records
              </span>
            </div>

            {visibleHistory.length === 0 ? (
              <div className="py-8 text-center rounded-2xl border-2 border-dashed border-slate-200 text-xs text-slate-500 space-y-1.5">
                <Clock className="w-7 h-7 text-slate-300 mx-auto" />
                <div className="font-bold text-slate-700">No Saved AI Analyses Yet</div>
                <p className="text-[11px] text-slate-500">
                  Upload a photo and click &ldquo;Analyze Image&rdquo; to create your first saved record.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {visibleHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 text-xs"
                  >
                    <img
                      src={item.photoUrl}
                      alt={item.detectedIssue}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-300 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-slate-700">{item.id}</span>
                        <StatusBadge status={item.classification} size="xs" />
                        <span className="font-mono text-[10px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full">
                          {item.confidence}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900 truncate">{item.detectedIssue}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.wellName} &bull; {item.createdAt} &bull; Status: <strong>{item.status}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Results & Commit to Admin / Database (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {analysisResult ? (
            <div className="content-card p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-wider font-bold">
                    AI Vision Diagnosis
                  </span>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    <StatusBadge status={analysisResult.classification} />
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Severity: {analysisResult.severity}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block font-bold uppercase">Confidence</span>
                  <span className="font-mono font-extrabold text-xl text-slate-900">{analysisResult.confidence}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Detected Issue</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{analysisResult.detectedIssue}</p>
              </div>

              {/* Confidence Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-600 font-semibold">
                  <span>Confidence Metric</span>
                  <span className="font-mono text-sky-900">{analysisResult.confidence}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-500 transition-all duration-700 shadow-sm"
                    style={{ width: analysisResult.confidence }}
                  />
                </div>
              </div>

              {/* Detected features */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                <span className="font-bold text-slate-900 block text-[11px]">Detected Optical Features:</span>
                <ul className="space-y-1.5 text-slate-700">
                  {analysisResult.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0 mt-1.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendation */}
              <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-xs space-y-1">
                <span className="font-bold text-cyan-900 block text-[11px] uppercase">Recommended Action</span>
                <p className="text-cyan-950 leading-relaxed">{analysisResult.recommendation}</p>
              </div>

              {/* Save / Submit Form */}
              <form onSubmit={handleSaveAnalysis} className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Associate with Infiltration Well (Optional):
                  </label>
                  <select
                    value={selectedWellId}
                    onChange={(e) => setSelectedWellId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
                  >
                    <option value="">-- Standalone Upload / Specify Location Below --</option>
                    {wells.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.id} &bull; {w.name} ({w.district})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Location / Street Reference:
                  </label>
                  <input
                    type="text"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    placeholder="e.g. Jl. Raya Daan Mogot KM 11"
                    className="w-full p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Officer Notes:
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 font-medium"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-[11px] text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>
                    Submitted by: <strong className="text-slate-900">{currentUser?.name}</strong> ({currentUser?.role})
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={saveSuccess}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md ${
                    saveSuccess
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                      : 'btn-green text-white'
                  }`}
                >
                  {saveSuccess ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>
                        {isInspector
                          ? 'Sent to Admin Dashboard for Review!'
                          : 'Saved to Admin AI Repository!'}
                      </span>
                    </>
                  ) : isInspector ? (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit AI Analysis to Admin</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save AI Analysis Result</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="content-card p-8 shadow-xl text-center text-xs text-slate-500 space-y-3">
              <Eye className="w-8 h-8 mx-auto text-sky-400" />
              <div className="font-bold text-base text-slate-800">
                {imagePreview ? 'Ready to Analyze Photo' : 'Awaiting Photo Upload'}
              </div>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                {imagePreview
                  ? 'Click "Analyze Image" on the left to inspect optical condition, detected issue, confidence score, and recommendation.'
                  : 'Upload a real infiltration well photo from your device first. No sample or demo photos are pre-loaded.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
