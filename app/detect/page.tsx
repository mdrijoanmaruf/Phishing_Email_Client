'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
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
} from 'lucide-react';
import {
  detectEmailWithKnn,
  getKnnModelInfo,
  KnnDetectionResult,
  KnnModelInfo,
} from '@/lib/api';
import { showErrorAlert } from '@/lib/alerts';

export default function DetectorPage() {
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [kValue, setKValue] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<KnnDetectionResult | null>(null);
  const [modelInfo, setModelInfo] = useState<KnnModelInfo | null>(null);

  useEffect(() => {
    getKnnModelInfo()
      .then((info) => setModelInfo(info))
      .catch(() => null);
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
      });
      setResult(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'KNN detection failed';
      showErrorAlert('Detection Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const fillSamplePhishing = () => {
    setSender('security-alert@verify-paypal-account.com');
    setSubject('Urgent: Your account has been suspended!');
    setBody(
      'Dear user, we detected unauthorized login attempts on your banking account. Please click http://verify-login-security.com immediately to confirm your password and restore access!'
    );
    setResult(null);
  };

  const fillSampleSafe = () => {
    setSender('sarah.jenkins@company.org');
    setSubject('Re: Weekly project meeting slides and notes');
    setBody(
      'Hi John, thanks for sending the slides from yesterday. Let us review the updated schedule tomorrow morning at 10am in Room 302. Regards, Sarah'
    );
    setResult(null);
  };

  const handleClear = () => {
    setSender('');
    setSubject('');
    setBody('');
    setResult(null);
  };

  return (
    <DashboardLayout pageTitle="Phishing Email Detector">
      <div className="space-y-4 sm:space-y-6 max-w-6xl mx-auto w-full">
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-900 flex items-center justify-center text-white shadow-md shadow-indigo-900/20 shrink-0">
                <ScanSearch className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                    KNN Phishing Email Detector
                  </h1>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Euclidean Distance
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Check whether an email is Phishing or Safe using K-Nearest Neighbors classification.
                </p>
              </div>
            </div>

            {modelInfo && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-700 font-medium">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{modelInfo.train_samples.toLocaleString()} indexed emails</span>
                </span>
                {modelInfo.validation_accuracy > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{modelInfo.validation_accuracy}% accuracy</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          <form
            onSubmit={handleDetect}
            className="lg:col-span-7 bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <h2 className="text-sm font-bold text-gray-900">Email Content Input</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={fillSamplePhishing}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                >
                  Sample Phishing
                </button>
                <button
                  type="button"
                  onClick={fillSampleSafe}
                  className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
                >
                  Sample Safe
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Sender Email (Optional)
                </label>
                <input
                  type="text"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="e.g. alert@bank-verify.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  K Neighbors
                </label>
                <select
                  value={kValue}
                  onChange={(e) => setKValue(Number(e.target.value))}
                  aria-label="K Neighbors"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value={3}>K = 3</option>
                  <option value={5}>K = 5 (Default)</option>
                  <option value={7}>K = 7</option>
                  <option value={9}>K = 9</option>
                </select>
              </div>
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-indigo-700 to-indigo-900 hover:from-indigo-800 hover:to-indigo-950 shadow-md shadow-indigo-900/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running KNN...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Detect Phishing (KNN)</span>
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

          <div className="lg:col-span-5 bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900">Detection Result</h2>
              <span className="text-[11px] font-medium text-gray-500">Basic KNN</span>
            </div>

            {!result ? (
              <div className="py-12 px-4 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                  <ScanSearch className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-gray-800">No Email Analyzed Yet</p>
                <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                  Enter an email or choose a sample on the left, then click Detect Phishing (KNN).
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  className={`rounded-xl p-4 sm:p-5 border flex items-center gap-4 ${
                    result.verdict === 'PHISHING'
                      ? 'bg-red-50/80 border-red-200'
                      : 'bg-emerald-50/80 border-emerald-200'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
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
                      KNN Prediction
                    </p>
                    <h3
                      className={`text-2xl font-bold tracking-tight ${
                        result.verdict === 'PHISHING' ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {result.verdict}
                    </h3>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {result.verdict === 'PHISHING'
                        ? `${result.phishing_votes} of ${result.k} nearest emails are Phishing`
                        : `${result.safe_votes} of ${result.k} nearest emails are Safe`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-[11px] font-medium text-gray-500 uppercase">Confidence</p>
                    <p className="text-lg font-semibold text-gray-900 mt-0.5">
                      {result.confidence}%
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-[11px] font-medium text-gray-500 uppercase">Avg Distance</p>
                    <p className="text-lg font-semibold text-gray-900 mt-0.5">
                      {result.avg_distance}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-[11px] font-medium text-gray-500 uppercase">Phishing Votes</p>
                    <p className="text-lg font-semibold text-red-600 mt-0.5">
                      {result.phishing_votes} / {result.k}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <p className="text-[11px] font-medium text-gray-500 uppercase">Safe Votes</p>
                    <p className="text-lg font-semibold text-emerald-600 mt-0.5">
                      {result.safe_votes} / {result.k}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-900">
                      Top {result.k} Euclidean Distances
                    </span>
                    <span className="text-indigo-700 font-medium">{result.metric}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.nearest_distances.map((dist, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-xs font-mono text-indigo-800"
                      >
                        #{idx + 1}: {dist}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {modelInfo && (
          <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-bold text-gray-900">
                  KNN Model Architecture ({modelInfo.feature_count} Normalized Features)
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Pure Python + NumPy Euclidean Distance over {modelInfo.structural_features.length}{' '}
                  structural features and {modelInfo.vocab_size} keyword flags
                </p>
              </div>
              <Link
                href="/analytics"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors shrink-0 self-start sm:self-center"
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>Confusion Matrix, PR Curve &amp; K-Means</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {modelInfo.structural_features.map((feat) => (
                <span
                  key={feat}
                  className="text-xs font-mono px-2.5 py-1 rounded-md bg-gray-50 border border-gray-200 text-gray-700"
                >
                  {feat}
                </span>
              ))}
              <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700">
                + {modelInfo.vocab_size} word indicators (0 / 1)
              </span>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
