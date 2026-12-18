'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import DownloadImageButton from '@/components/ui/DownloadImageButton';
import {
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Loader2,
  Cpu,
  CheckCircle2,
  BarChart2,
  ArrowRight,
  Boxes,
  GitBranch,
  SlidersHorizontal,
  Link2,
  AlertTriangle,
} from 'lucide-react';
import {
  detectEmailWithKnn,
  getKnnModelInfo,
  getKnnEvaluation,
  KnnDetectionResult,
  KnnModelInfo,
  KnnEvaluationData,
} from '@/lib/api';
import { showErrorAlert } from '@/lib/alerts';

interface SampleEmailPreset {
  id: string;
  label: string;
  category: 'Phishing' | 'Safe';
  sender: string;
  subject: string;
  body: string;
}

const SAMPLE_EMAILS: SampleEmailPreset[] = [
  {
    id: '1',
    label: '1. bKash Account Suspended Alert (Phishing)',
    category: 'Phishing',
    sender: 'support@bkash-verify-bd.com',
    subject: 'Urgent: Your bKash account has been suspended!',
    body: 'Dear customer, unauthorized login was detected on your bKash wallet account in Dhaka. Please click http://bkash-security-verify.com immediately to confirm your password and PIN or your account will remain suspended!',
  },
  {
    id: '2',
    label: '2. Grameenphone Lottery Winner (Phishing)',
    category: 'Phishing',
    sender: 'rewards@gp-winner-bd.com',
    subject: 'CONGRATULATIONS WINNER!! Claim FREE 50,000 BDT Cash Prize',
    body: 'You won a FREE Grameenphone lottery prize offer of 50,000 BDT! Click www.gp-free-winner-offer.com immediately to confirm your bank account and receive your prize money!',
  },
  {
    id: '3',
    label: '3. Dutch-Bangla Bank (DBBL) Login Alert (Phishing)',
    category: 'Phishing',
    sender: 'alert@dbbl-ibanking-verify.com',
    subject: 'Immediate Action Required: Verify DBBL Bank Login',
    body: 'Your Dutch-Bangla Nexus bank account login is temporarily locked due to unauthorized access. Verify your password and confirm your bank account at http://dbbl-login-confirm.com immediately!',
  },
  {
    id: '4',
    label: '4. Nagad Eid Cash Bonus Offer (Phishing)',
    category: 'Phishing',
    sender: 'promo@nagad-bonus-bd.net',
    subject: 'CONGRATULATIONS! Free Nagad Eid Cash Offer!!',
    body: 'You won a FREE 5,000 BDT Nagad Eid prize offer! Click www.nagad-free-bonus-bd.com immediately to confirm your bank account and receive your prize money!',
  },
  {
    id: '5',
    label: '5. BRAC Bank Card Security Confirm (Phishing)',
    category: 'Phishing',
    sender: 'security@bracbank-card-alert.org',
    subject: 'Warning: Unauthorized Card Access Detected!',
    body: 'Someone tried to login to your BRAC Bank account from an unknown device! Verify your identity and password immediately by clicking http://brac-account-confirm.com or your account will be suspended!',
  },
  {
    id: '6',
    label: '6. Dhaka Office Weekly Project Meeting (Safe)',
    category: 'Safe',
    sender: 'tanvir.ahmed@datasoft-bd.com',
    subject: 'Re: Weekly project meeting slides and notes',
    body: 'Hi Rafiq, thanks for sending the slides from our Banani office session. Let us review the updated schedule and project report tomorrow morning in Room 302. Regards, Tanvir',
  },
  {
    id: '7',
    label: '7. Engineering Team Schedule Update (Safe)',
    category: 'Safe',
    sender: 'nusrat.jahan@brainstation-bd.com',
    subject: 'Project schedule and attached quarterly report',
    body: 'Hello team, thanks for the feedback. Attached is the weekly software project report and tomorrow Dhaka office schedule. Please review the notes before our meeting. Regards, Nusrat',
  },
  {
    id: '8',
    label: '8. UI Design Notes Follow-up (Safe)',
    category: 'Safe',
    sender: 'farhana.yasmin@pathao-team.io',
    subject: 'Re: Notes from design meeting',
    body: 'Hello Arif, thanks for sharing the design notes from yesterday! I wrote a short summary for the team and attached the report. Talk tomorrow during the project meeting. Regards, Farhana',
  },
  {
    id: '9',
    label: '9. University Lab Report Reminder (Safe)',
    category: 'Safe',
    sender: 'dr.mahmud@buet-cse.edu.bd',
    subject: 'Tomorrow lab project schedule and notes',
    body: 'Hello class, thanks for submitting the draft. Please bring your attached lab report and notes to tomorrow morning meeting with your project team in the CSE building. Regards, Dr. Mahmud',
  },
  {
    id: '10',
    label: '10. Dhaka HR Onboarding Schedule (Safe)',
    category: 'Safe',
    sender: 'hr-desk@grameen-enterprise.com.bd',
    subject: 'Welcome to the team: onboarding schedule attached',
    body: 'Hello Tasnim, thanks for joining our Dhaka team. Attached please find your week one schedule and meeting notes. Feel free to reach out if you have questions tomorrow. Regards, HR Team',
  },
];

export default function DetectorPage() {
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [kValue, setKValue] = useState(5);
  const [kmeansK, setKmeansK] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<KnnDetectionResult | null>(null);
  const [modelInfo, setModelInfo] = useState<KnnModelInfo | null>(null);
  const [evalSummary, setEvalSummary] = useState<KnnEvaluationData | null>(null);

  const fullResultRef = useRef<HTMLDivElement>(null);
  const verdictCardRef = useRef<HTMLDivElement>(null);
  const knnCardRef = useRef<HTMLDivElement>(null);
  const kmeansCardRef = useRef<HTMLDivElement>(null);
  const featuresCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      getKnnModelInfo().catch(() => null),
      getKnnEvaluation().catch(() => null),
    ]).then(([info, evalData]) => {
      if (info) setModelInfo(info);
      if (evalData) setEvalSummary(evalData);
    });
  }, []);

  const handleDetect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() && !body.trim()) {
      showErrorAlert('Missing Input', 'Please enter an email subject or body to analyze.');
      return;
    }

    setLoading(true);
    try {
      const data = await detectEmailWithKnn({
        sender: sender.trim(),
        subject: subject.trim(),
        body: body.trim(),
        k: kValue,
        kmeans_k: kmeansK,
      });
      setResult(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Detection failed';
      showErrorAlert('Detection Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSampleChange = (sampleId: string) => {
    setSelectedSampleId(sampleId);
    setResult(null);
    const chosen = SAMPLE_EMAILS.find((item) => item.id === sampleId);
    if (!chosen) return;
    setSender(chosen.sender);
    setSubject(chosen.subject);
    setBody(chosen.body);
  };

  const handleClear = () => {
    setSelectedSampleId('');
    setSender('');
    setSubject('');
    setBody('');
    setResult(null);
  };

  return (
    <DashboardLayout pageTitle="Phishing Email Detector">
      <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto w-full">
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-900 flex items-center justify-center text-white shadow-md shadow-indigo-900/20 shrink-0">
                <ScanSearch className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                    ML Phishing Email Detector
                  </h1>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    KNN + K-Means
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    Euclidean Distance
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Detect phishing emails using supervised K-Nearest Neighbors classification and unsupervised K-Means cluster profiling.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
              {modelInfo && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-700 font-medium">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{modelInfo.train_samples.toLocaleString()} emails • {modelInfo.feature_count} features</span>
                </span>
              )}
              {evalSummary?.ready && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>10-Fold Acc: {evalSummary.kfold.confusion_matrix.accuracy}%</span>
                </span>
              )}
              <Link
                href="/analytics"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-semibold transition-colors"
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>Model Analysis</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          <form
            onSubmit={handleDetect}
            className="lg:col-span-5 bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="pb-3 border-b border-gray-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-gray-900">Email Input &amp; Parameters</h2>
                <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                  10 Sample Presets
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Quick Load Sample Email for Analysis
                </label>
                <select
                  value={selectedSampleId}
                  onChange={(e) => handleSampleChange(e.target.value)}
                  aria-label="Select Sample Email"
                  className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800"
                >
                  <option value="">-- Choose one of 10 test emails (5 Phishing / 5 Safe) --</option>
                  <optgroup label="Phishing Emails (Expected: PHISHING)">
                    {SAMPLE_EMAILS.filter((s) => s.category === 'Phishing').map((sample) => (
                      <option key={sample.id} value={sample.id}>
                        {sample.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Safe Emails (Expected: SAFE)">
                    {SAMPLE_EMAILS.filter((s) => s.category === 'Safe').map((sample) => (
                      <option key={sample.id} value={sample.id}>
                        {sample.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Sender Email (Optional)
              </label>
              <input
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="e.g. alert@verify-bank.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email Body
              </label>
              <textarea
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Paste the full email body content here..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                <span>Algorithm Settings</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-1">
                    KNN Neighbors (K)
                  </label>
                  <select
                    value={kValue}
                    onChange={(e) => setKValue(Number(e.target.value))}
                    aria-label="KNN Neighbors"
                    className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={3}>K = 3</option>
                    <option value={5}>K = 5 (Default)</option>
                    <option value={7}>K = 7</option>
                    <option value={9}>K = 9</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-1">
                    K-Means Clusters
                  </label>
                  <select
                    value={kmeansK}
                    onChange={(e) => setKmeansK(Number(e.target.value))}
                    aria-label="K-Means Clusters"
                    className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={2}>K = 2 Clusters</option>
                    <option value={3}>K = 3 Clusters</option>
                    <option value={4}>K = 4 Clusters</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-indigo-700 to-indigo-900 hover:from-indigo-800 hover:to-indigo-950 shadow-md shadow-indigo-900/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running Algorithms...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Detect Phishing Email</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {!result ? (
              <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-8 sm:p-10 shadow-sm text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                  <ScanSearch className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-base font-bold text-gray-900">Ready to Analyze Email</h2>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Submit an email on the left or pick a preset sample. Our pipeline extracts 36 normalized features and evaluates the message with both implemented ML algorithms:
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto pt-2">
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                      <GitBranch className="w-4 h-4 text-indigo-600" />
                      <span>1. Supervised KNN</span>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      Computes Euclidean distance against {modelInfo ? modelInfo.train_samples.toLocaleString() : '2,490'} labeled emails and classifies via majority vote.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                      <Boxes className="w-4 h-4 text-indigo-600" />
                      <span>2. Unsupervised K-Means</span>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      Matches the email to its nearest learned cluster centroid to reveal its risk group and behavioral profile.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 px-4 py-2.5 shadow-sm">
                  <span className="text-xs font-semibold text-gray-700">
                    Detection Report ({result.verdict} • {result.confidence}% Confidence)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-gray-400">Export Full Result</span>
                    <DownloadImageButton
                      targetRef={fullResultRef}
                      fileName={`detection-report-${result.verdict.toLowerCase()}`}
                      label="Download Full Detection Report"
                      backgroundColor="#f8fafc"
                    />
                  </div>
                </div>

                <div ref={fullResultRef} className="space-y-4 bg-slate-50 rounded-2xl p-2 sm:p-3">

                <div
                  ref={verdictCardRef}
                  className={`rounded-xl sm:rounded-2xl p-4 sm:p-5 border shadow-sm space-y-3 ${
                    result.verdict === 'PHISHING'
                      ? 'bg-red-50/80 border-red-200'
                      : 'bg-emerald-50/80 border-emerald-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                          result.verdict === 'PHISHING'
                            ? 'bg-red-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {result.verdict === 'PHISHING' ? (
                          <ShieldAlert className="w-6 h-6" />
                        ) : (
                          <ShieldCheck className="w-6 h-6" />
                        )}
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                          Final Classification Verdict
                        </p>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2
                            className={`text-2xl font-bold tracking-tight ${
                              result.verdict === 'PHISHING' ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {result.verdict}
                          </h2>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                              result.verdict === 'PHISHING'
                                ? 'bg-white text-red-700 border-red-200'
                                : 'bg-white text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {result.confidence}% Confidence
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {result.verdict === 'PHISHING'
                            ? `${result.phishing_votes} of ${result.k} nearest labeled neighbors voted Phishing`
                            : `${result.safe_votes} of ${result.k} nearest labeled neighbors voted Safe`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="bg-white/80 rounded-xl px-4 py-2.5 border border-gray-200/70 text-center">
                        <span className="text-[10px] font-semibold uppercase text-gray-500 block">
                          Phishing Risk Score
                        </span>
                        <span
                          className={`text-xl font-bold ${
                            result.score >= 50 ? 'text-red-600' : 'text-emerald-600'
                          }`}
                        >
                          {result.score}%
                        </span>
                      </div>
                      <DownloadImageButton
                        targetRef={verdictCardRef}
                        fileName={`detection-verdict-${result.verdict.toLowerCase()}`}
                        label="Download Verdict Card"
                      />
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-white/80 overflow-hidden border border-gray-200/60">
                    <div
                      className={`h-full transition-all duration-500 ${
                        result.verdict === 'PHISHING' ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(4, result.score)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div
                    ref={knnCardRef}
                    className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <GitBranch className="w-4 h-4 text-indigo-600" />
                        <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                          KNN Classification ({result.k}-NN)
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                          Supervised
                        </span>
                        <DownloadImageButton
                          targetRef={knnCardRef}
                          fileName="knn-classification-result"
                          label="Download KNN Result Card"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-lg bg-red-50/70 border border-red-100">
                        <span className="text-[10px] font-medium text-gray-500 block">Phishing</span>
                        <span className="text-base font-bold text-red-600">
                          {result.phishing_votes}/{result.k}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
                        <span className="text-[10px] font-medium text-gray-500 block">Safe</span>
                        <span className="text-base font-bold text-emerald-600">
                          {result.safe_votes}/{result.k}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] font-medium text-gray-500 block">Avg Dist</span>
                        <span className="text-base font-bold text-gray-900">
                          {result.avg_distance}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-gray-500">
                        Nearest {result.k} Euclidean Distances
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {result.nearest_distances.map((dist, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 rounded-md bg-indigo-50/70 border border-indigo-100 text-[11px] font-mono text-indigo-800"
                          >
                            #{idx + 1}: {dist}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {result.kmeans && (
                    <div
                      ref={kmeansCardRef}
                      className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm space-y-3.5"
                    >
                      <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-indigo-600" />
                          <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                            K-Means Cluster (K={result.kmeans.k})
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100">
                            Unsupervised
                          </span>
                          <DownloadImageButton
                            targetRef={kmeansCardRef}
                            fileName={`kmeans-cluster-k${result.kmeans.k}`}
                            label="Download K-Means Cluster Card"
                          />
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-900">
                            Matched: {result.kmeans.assigned_cluster}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-indigo-700">
                            Dist: {result.kmeans.distance_to_centroid}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-indigo-600">
                          {result.kmeans.profile} ({result.kmeans.phishing_percentage}% phishing / {result.kmeans.safe_percentage}% safe)
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-gray-500">
                          Distance to Each Centroid
                        </p>
                        <div className="space-y-1">
                          {result.kmeans.cluster_distances.map((cd) => {
                            const isAssigned = cd.cluster_id === result.kmeans?.assigned_cluster_id;
                            return (
                              <div
                                key={cd.cluster_id}
                                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                  isAssigned
                                    ? 'bg-indigo-50/80 border-indigo-200 font-semibold text-indigo-900'
                                    : 'bg-white border-gray-100 text-gray-600'
                                }`}
                              >
                                <span className="truncate">
                                  {cd.name} ({cd.phishing_percentage}% Phish)
                                </span>
                                <span className="font-mono shrink-0 ml-2">{cd.distance}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {result.extracted_features && (
                  <div
                    ref={featuresCardRef}
                    className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
                      <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                        Extracted Feature Breakdown (36-Feature Vector Input)
                      </h3>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-gray-500 font-medium">
                          Normalized into [0, 1] for Euclidean Distance
                        </span>
                        <DownloadImageButton
                          targetRef={featuresCardRef}
                          fileName="extracted-features-breakdown"
                          label="Download Feature Breakdown"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium flex items-center gap-1">
                          <Link2 className="w-3 h-3 text-indigo-500" /> URLs
                        </span>
                        <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                          {result.extracted_features.url_count}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-red-500" /> Keywords
                        </span>
                        <span className="text-sm font-bold text-red-600 mt-0.5 block">
                          {result.extracted_features.keyword_count}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium block">
                          Uppercase
                        </span>
                        <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                          {result.extracted_features.uppercase_pct}%
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium block">
                          Body Len
                        </span>
                        <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                          {result.extracted_features.body_length} ch
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium block">
                          Subject Len
                        </span>
                        <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                          {result.extracted_features.subject_length} ch
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 border border-gray-100">
                        <span className="text-[10px] text-gray-500 uppercase font-medium block">
                          Exclamations
                        </span>
                        <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                          {result.extracted_features.exclamation_count}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-red-50/40 border border-red-100 space-y-1.5">
                        <span className="text-[11px] font-semibold text-red-800 block">
                          Matched Suspicious Words ({result.extracted_features.matched_phishing_words.length})
                        </span>
                        {result.extracted_features.matched_phishing_words.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {result.extracted_features.matched_phishing_words.map((w) => (
                              <span
                                key={w}
                                className="px-2 py-0.5 rounded bg-white border border-red-200 font-mono text-[11px] text-red-700"
                              >
                                {w}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-gray-400">None detected</p>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-100 space-y-1.5">
                        <span className="text-[11px] font-semibold text-emerald-800 block">
                          Matched Workplace / Safe Words ({result.extracted_features.matched_safe_words.length})
                        </span>
                        {result.extracted_features.matched_safe_words.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {result.extracted_features.matched_safe_words.map((w) => (
                              <span
                                key={w}
                                className="px-2 py-0.5 rounded bg-white border border-emerald-200 font-mono text-[11px] text-emerald-700"
                              >
                                {w}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-gray-400">None detected</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
