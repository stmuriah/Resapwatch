import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  MapPin,
  Camera,
  Info,
  Send,
  Eye,
  ShieldAlert,
  Droplets,
  ImageOff,
  Trash2,
  ClipboardCheck,
  Wrench
} from 'lucide-react';
import { compressUploadedImage } from '../utils/visionAnalyzer';

export default function CommunityDashboard() {
  const { currentUser } = useAuth();
  const { communityReports, addCommunityReport, wells } = useApp();

  // Form state (zero hardcoded demo photos!)
  const [district, setDistrict] = useState(currentUser?.district || 'Jakarta Barat');
  const [subdistrict, setSubdistrict] = useState(currentUser?.subdistrict || 'Cengkareng');
  const [address, setAddress] = useState('');
  const [wellId, setWellId] = useState('');
  const [issueType, setIssueType] = useState('Severe Blockage / Trash Accumulation');
  const [urgency, setUrgency] = useState('High');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoMeta, setPhotoMeta] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [selectedReportModal, setSelectedReportModal] = useState(null);

  // Filter reports submitted by current citizen user
  const myReports = communityReports.filter(
    (r) =>
      r.reporterId === currentUser?.id ||
      r.reporterEmail?.toLowerCase() === currentUser?.email?.toLowerCase() ||
      r.userEmail?.toLowerCase() === currentUser?.email?.toLowerCase()
  );

  const pendingCount = myReports.filter(
    (r) => r.status === 'Pending Admin Review' || r.status === 'Unverified'
  ).length;
  const inspectorCount = myReports.filter(
    (r) => r.status === 'Assigned to Inspector' || r.status === 'Inspector Verified - Pending Admin Decision'
  ).length;
  const repairCount = myReports.filter(
    (r) =>
      r.status === 'Assigned to Technician' ||
      r.status === 'Under Repair' ||
      r.status === 'Repair Submitted - Pending Admin Verification' ||
      r.status === 'Rework Requested'
  ).length;
  const resolvedCount = myReports.filter((r) => r.status === 'Completed' || r.status === 'Resolved').length;

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    try {
      const compressed = await compressUploadedImage(file);
      setPhotoUrl(compressed.dataUrl);
      setPhotoMeta({
        fileName: compressed.fileName,
        dimensions: `${compressed.width}x${compressed.height}`,
        sizeKb: compressed.fileSizeKb
      });
    } catch (err) {
      setUploadError(err.message || 'Failed to load uploaded photo.');
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setUploadError('');

    if (!address.trim() || !description.trim()) {
      setUploadError('Please fill in the street location and detailed problem description.');
      return;
    }

    if (!photoUrl) {
      setUploadError('Please upload an actual photo of the infiltration well issue before submitting.');
      return;
    }

    const reportData = {
      reporterId: currentUser?.id || 'USR-COM-01',
      reporterName: currentUser?.name || 'Citizen Reporter',
      reporterEmail: currentUser?.email || 'citizen@jakarta.go.id',
      reporterPhone: currentUser?.phone || '+62 812-0000-0000',
      district,
      subdistrict,
      address: address.trim(),
      wellId: wellId || '',
      issueType,
      urgency,
      description: description.trim(),
      photoUrl,
      coordinates: '-6.1754, 106.8272'
    };

    addCommunityReport(reportData);
    setSubmittedSuccess(true);
    setDescription('');
    setAddress('');
    setWellId('');
    setPhotoUrl('');
    setPhotoMeta(null);
    setTimeout(() => setSubmittedSuccess(false), 6000);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending Admin Review':
      case 'Unverified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pending Admin Review
          </span>
        );
      case 'Assigned to Inspector':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-800 border border-cyan-300">
            <ClipboardCheck className="w-3.5 h-3.5 text-cyan-600" />
            Assigned to Field Inspector
          </span>
        );
      case 'Inspector Verified - Pending Admin Decision':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
            Inspector Verified &bull; Admin Reviewing
          </span>
        );
      case 'Assigned to Technician':
      case 'Under Repair':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-300">
            <Wrench className="w-3.5 h-3.5 text-sky-600" />
            {status}
          </span>
        );
      case 'Repair Submitted - Pending Admin Verification':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300">
            <Clock className="w-3.5 h-3.5 text-purple-600" />
            Repair Complete &bull; Final Admin Audit
          </span>
        );
      case 'Completed':
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed &amp; Resolved
          </span>
        );
      case 'Rejected':
      case 'Rework Requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* ─── Hero Citizen Header ─── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 p-4 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] sm:text-xs font-bold tracking-wide uppercase text-white border border-white/35 shadow-xs">
              <Droplets className="w-3.5 h-3.5 text-cyan-200" />
              <span>Community Citizen Portal</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
              Welcome back, {currentUser?.name || 'Citizen'}!
            </h1>
            <p className="text-xs sm:text-sm text-cyan-50 font-medium max-w-2xl leading-relaxed drop-shadow-xs">
              Report clogged drainage grates, broken well covers, or localized ponding with real photo evidence.
              Reports are reviewed by Dinas SDA Admin, verified in the field by Inspectors, and repaired by Technicians.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-md px-3.5 sm:px-4 py-2 sm:py-3 rounded-2xl border border-white/25 text-left sm:text-center">
              <div className="text-[10px] sm:text-xs text-cyan-100 font-medium">My Jurisdiction</div>
              <div className="text-sm sm:text-base font-bold text-white">{currentUser?.district || 'Jakarta Barat'}</div>
              <div className="text-[10px] sm:text-[11px] text-cyan-200 font-mono">{currentUser?.subdistrict || 'DKI Jakarta'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Citizen Metrics Strip ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">My Reports</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-800">{myReports.length}</span>
            <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Submitted from account</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-amber-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-amber-700 uppercase tracking-wider truncate">Pending Admin</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600">{pendingCount}</span>
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Awaiting Admin review</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-sky-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-sky-700 uppercase tracking-wider truncate">In Progress</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-sky-600">{inspectorCount + repairCount}</span>
            <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Inspection or repair active</p>
        </div>

        <div className="bg-white/90 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-emerald-200/80 shadow-md">
          <div className="text-[10px] sm:text-xs font-semibold text-emerald-700 uppercase tracking-wider truncate">Completed</div>
          <div className="mt-1.5 sm:mt-2 flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{resolvedCount}</span>
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 shrink-0" />
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 truncate">Verified resolved</p>
        </div>
      </div>

      {/* ─── Main Section: Submit Report + My Reports ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8">
        {/* Form: Submit New Citizen Report (5 Cols) */}
        <div className="lg:col-span-5 bg-white/95 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/90 shadow-lg space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-md shadow-sky-500/20">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Submit New Well Report</h2>
                <p className="text-xs text-slate-500">Upload an actual photo and describe the issue</p>
              </div>
            </div>
          </div>

          {submittedSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-3 animate-in fade-in duration-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Report Submitted Successfully!</p>
                <p className="text-emerald-700 mt-0.5">
                  Your report and photo have been sent to the <strong>Admin Dashboard</strong> for AI pre-screening and Field Inspector assignment.
                </p>
              </div>
            </div>
          )}

          {uploadError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReport} className="space-y-4 text-xs font-medium text-slate-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">District (Wilayah)</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  <option value="Jakarta Pusat">Jakarta Pusat</option>
                  <option value="Jakarta Selatan">Jakarta Selatan</option>
                  <option value="Jakarta Barat">Jakarta Barat</option>
                  <option value="Jakarta Timur">Jakarta Timur</option>
                  <option value="Jakarta Utara">Jakarta Utara</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Subdistrict (Kecamatan)</label>
                <input
                  type="text"
                  value={subdistrict}
                  onChange={(e) => setSubdistrict(e.target.value)}
                  placeholder="e.g. Cengkareng / Kebon Jeruk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block mb-1 font-semibold text-slate-700">Street Name &amp; Landmark</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Jl. Daan Mogot KM 11 in front of SDN 03"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block mb-1 font-semibold text-slate-700">
                Nearest Known Well ID <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <select
                value={wellId}
                onChange={(e) => setWellId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
              >
                <option value="">-- Let Admin Identify from Location --</option>
                {wells.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.id} &bull; {w.name} ({w.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Defect / Issue Type</label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  <option value="Severe Blockage / Trash Accumulation">Severe Blockage (Trash)</option>
                  <option value="Standing Water / Infiltration Failure">Standing Water / Flooding</option>
                  <option value="Damaged / Cracked Well Cover">Broken / Cracked Cover</option>
                  <option value="Heavy Sediment & Silt Overfill">Heavy Silt / Mud Inflow</option>
                  <option value="Foul Odor / Mosquito Breeding">Odor / Standing Puddle</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Citizen Urgency</label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                >
                  <option value="High">High (Immediate Flood Threat)</option>
                  <option value="Medium">Medium (Moderate Clogging)</option>
                  <option value="Low">Low (Preventative Notice)</option>
                </select>
              </div>
            </div>

            {/* Real Photo Upload Only (Zero demo photos) */}
            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">
                Upload Photo Evidence <span className="text-rose-600 font-bold">*</span>
              </label>

              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 h-40 flex items-center justify-center">
                {photoUrl ? (
                  <>
                    <img
                      src={photoUrl}
                      alt="Citizen upload preview"
                      className="w-full h-full object-cover"
                    />
                    {photoMeta && (
                      <div className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg bg-black/70 text-white text-[10px] font-mono backdrop-blur-sm">
                        {photoMeta.fileName} &bull; {photoMeta.sizeKb} KB
                      </div>
                    )}
                  </>
                ) : (
                  <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-slate-300 hover:bg-slate-900/70 transition-colors">
                    <ImageOff className="w-7 h-7 text-cyan-300" />
                    <span className="text-xs font-bold text-white">No Photo Uploaded Yet</span>
                    <span className="text-[11px] text-slate-400">
                      Click here to upload a real photo from your phone or computer.
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-200">
                  <Upload className="w-3.5 h-3.5 text-cyan-600" />
                  <span>{photoUrl ? 'Change Photo' : 'Choose Photo File'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl('');
                      setPhotoMeta(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 font-semibold text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block mb-1 font-semibold text-slate-700">Detailed Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you see: e.g. Plastic bags and gravel completely covering the grate after rainfall..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                required
              />
            </div>

            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-[11px] text-sky-800 flex items-start gap-2">
              <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>
                All reports are reviewed by Admin, inspected on site by Field Inspectors before repair dispatch, and tracked until completion.
              </span>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-600 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-bold text-xs shadow-lg shadow-sky-600/30 transition-all active:scale-[0.99]"
            >
              <Send className="w-4 h-4" />
              Submit Citizen Report to Admin
            </button>
          </form>
        </div>

        {/* Right Section: My Submitted Reports Tracker (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white/95 rounded-3xl p-6 border border-slate-200/90 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">My Submitted Reports</h2>
                <p className="text-xs text-slate-500">
                  Track verification, inspection, and repair progress for your submissions
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-mono">
                {myReports.length} reports
              </span>
            </div>

            {myReports.length === 0 ? (
              <div className="text-center py-12 px-4 rounded-2xl border-2 border-dashed border-slate-200">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-700">No Reports Submitted Yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Upload a real photo and submit your first report on the left to start tracking its status.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {myReports.map((report) => (
                  <div
                    key={report.id}
                    className="p-4 rounded-2xl bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {report.photoUrl ? (
                        <img
                          src={report.photoUrl}
                          alt="Uploaded evidence"
                          className="w-16 h-16 object-cover rounded-xl border border-slate-200 shrink-0 shadow-xs"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 bg-slate-100 flex items-center justify-center shrink-0">
                          <ImageOff className="w-5 h-5 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-900">{report.id}</span>
                          <span className="text-[11px] text-slate-400">&bull;</span>
                          <span className="text-[11px] font-mono text-slate-500">{report.timestamp || report.submittedAt}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 break-words">{report.issueType}</h4>
                        <div className="flex items-start gap-1.5 text-[11px] text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                          <span className="break-words">{report.address}, {report.district}</span>
                        </div>
                        {report.adminNotes && (
                          <div className="text-[11px] text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md font-medium mt-1">
                            SDA Note: {report.adminNotes}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2 shrink-0 w-full sm:w-auto">
                      {getStatusBadge(report.status)}
                      <button
                        onClick={() => setSelectedReportModal(report)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700 hover:text-cyan-800 hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Lifecycle Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-cyan-50 to-blue-50/60 rounded-3xl p-6 border border-cyan-100 shadow-md space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-cyan-700" />
              <h3 className="text-sm font-bold text-slate-800">DKI Jakarta Citizen Reporting Workflow</h3>
            </div>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
              <li><strong>Step 1:</strong> Submit problem description and an actual well photograph.</li>
              <li><strong>Step 2:</strong> Government Admin reviews your report &amp; assigns a Field Inspector.</li>
              <li><strong>Step 3:</strong> Field Inspector conducts on-site verification and reports back to Admin.</li>
              <li><strong>Step 4:</strong> If verified, Admin dispatches a Technician crew and monitors repair until completed.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ─── Report Lifecycle Detail Modal ─── */}
      {selectedReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Citizen Report Lifecycle</span>
                <h3 className="text-base font-bold text-slate-900">{selectedReportModal.id}</h3>
              </div>
              <button
                onClick={() => setSelectedReportModal(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            {selectedReportModal.photoUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
                <img
                  src={selectedReportModal.photoUrl}
                  alt="Citizen uploaded evidence"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Current Status:</span>
                <div>{getStatusBadge(selectedReportModal.status)}</div>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Issue Type:</span>
                <span className="font-bold text-slate-800">{selectedReportModal.issueType}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Location:</span>
                <span className="font-semibold text-slate-800 text-right">
                  {selectedReportModal.address}, {selectedReportModal.district}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Submitted:</span>
                <span className="font-mono text-slate-700">
                  {selectedReportModal.timestamp || selectedReportModal.submittedAt}
                </span>
              </div>
              <div>
                <span className="block text-slate-500 font-medium mb-1">Description:</span>
                <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                  {selectedReportModal.description}
                </p>
              </div>
              {selectedReportModal.inspectorVerification && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1">
                  <span className="font-bold text-indigo-900 block">
                    Inspector Verification ({selectedReportModal.inspectorVerification.inspectorName}):
                  </span>
                  <p className="text-indigo-950">{selectedReportModal.inspectorVerification.notes}</p>
                </div>
              )}
              {selectedReportModal.technicianAfterPhoto && (
                <div className="space-y-1">
                  <span className="font-bold text-emerald-800 block">Technician After-Repair Photo:</span>
                  <img
                    src={selectedReportModal.technicianAfterPhoto}
                    alt="After repair"
                    className="w-full h-36 object-cover rounded-xl border border-emerald-300"
                  />
                </div>
              )}
              {selectedReportModal.adminNotes && (
                <div>
                  <span className="block text-sky-700 font-semibold mb-1">Administrator Note:</span>
                  <p className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 leading-relaxed">
                    {selectedReportModal.adminNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedReportModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
