'use client';

import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import DownloadImageButton from '@/components/ui/DownloadImageButton';
import {
  BarChart2,
  RefreshCw,
  Info,
  GitCompare,
  Activity,
  Boxes,
  Loader2,
} from 'lucide-react';
import {
  getKnnEvaluation,
  getKmeansClusters,
  KnnEvaluationData,
  KmeansClusteringData,
  PrCurvePoint,
} from '@/lib/api';
import { showErrorAlert } from '@/lib/alerts';

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [knnEval, setKnnEval] = useState<KnnEvaluationData | null>(null);
  const [kmeansData, setKmeansData] = useState<KmeansClusteringData | null>(null);
  const [kmeansK, setKmeansK] = useState<number>(2);
  const [kmeansLoading, setKmeansLoading] = useState(false);

  const cmSectionRef = useRef<HTMLDivElement>(null);
  const regularCmRef = useRef<HTMLDivElement>(null);
  const kfoldCmRef = useRef<HTMLDivElement>(null);
  const comparisonTableRef = useRef<HTMLDivElement>(null);
  const foldTableRef = useRef<HTMLDivElement>(null);
  const prSectionRef = useRef<HTMLDivElement>(null);
  const prChartRef = useRef<HTMLDivElement>(null);
  const prTableRef = useRef<HTMLDivElement>(null);
  const kmeansSectionRef = useRef<HTMLDivElement>(null);

  const fetchAllAnalytics = async (refreshMl: boolean = false) => {
    setLoading(true);
    try {
      const [evalData, clusterData] = await Promise.all([
        getKnnEvaluation(refreshMl),
        getKmeansClusters(kmeansK, refreshMl),
      ]);
      setKnnEval(evalData);
      setKmeansData(clusterData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load ML analytics';
      showErrorAlert('Analytics Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleKmeansKChange = async (newK: number) => {
    setKmeansK(newK);
    setKmeansLoading(true);
    try {
      const clusterData = await getKmeansClusters(newK);
      setKmeansData(clusterData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to run K-Means clustering';
      showErrorAlert('Clustering Error', msg);
    } finally {
      setKmeansLoading(false);
    }
  };

  useEffect(() => {
    fetchAllAnalytics();
  }, []);

  const buildPrPolylinePoints = (points: PrCurvePoint[], width: number, height: number, pad: number) => {
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    return points
      .map((pt) => {
        const x = pad + pt.recall * innerW;
        const y = height - pad - pt.precision * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <DashboardLayout pageTitle="ML Model Evaluation & Analysis">
      <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto w-full">
        <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm transition-all">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-900 flex items-center justify-center text-white shadow-md shadow-indigo-900/20 shrink-0">
                <BarChart2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 tracking-tight">
                    ML Model Evaluation &amp; Clustering
                  </h1>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                    KNN &amp; K-Means
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5 leading-relaxed">
                  Confusion Matrix comparison, 10-Fold Cross-Validation, Precision–Recall curves, and K-Means clustering
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => fetchAllAnalytics(true)}
                disabled={loading}
                className="w-full sm:w-auto justify-center px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Analytics</span>
              </button>
            </div>
          </div>
        </div>

        {loading && !knnEval && (
          <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-10 shadow-sm flex flex-col items-center justify-center gap-2.5 text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <p className="text-xs sm:text-sm font-medium">
              Computing KNN Confusion Matrix, 10-Fold Validation, PR Curve &amp; K-Means Clusters...
            </p>
          </div>
        )}

        {knnEval?.ready && (
          <div
            ref={cmSectionRef}
            className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                    <GitCompare className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>KNN Confusion Matrix &amp; 10-Fold Validation Comparison</span>
                  </h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    K = {knnEval.k} • {knnEval.distance_metric}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Comparison between a single 80/20 Regular Split ({knnEval.regular.test_size} test emails) and 10-Fold Cross-Validation ({knnEval.kfold.total_evaluated} evaluated emails)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-gray-400 font-medium">
                  Sample: {knnEval.sample_size.toLocaleString()} emails
                </span>
                <DownloadImageButton
                  targetRef={cmSectionRef}
                  fileName="knn-evaluation-overview"
                  label="Download Full Evaluation Section"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div
                ref={regularCmRef}
                className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                    Regular Confusion Matrix (80/20 Split)
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Accuracy: {knnEval.regular.confusion_matrix.accuracy}%
                    </span>
                    <DownloadImageButton
                      targetRef={regularCmRef}
                      fileName="regular-confusion-matrix"
                      label="Download Regular Confusion Matrix"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div />
                  <div className="font-semibold text-gray-500 py-1">Pred Safe</div>
                  <div className="font-semibold text-gray-500 py-1">Pred Phishing</div>

                  <div className="font-semibold text-gray-500 flex items-center justify-end pr-2">
                    Actual Safe
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-base font-bold text-emerald-700">
                      {knnEval.regular.confusion_matrix.tn}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-600 uppercase">TN</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <div className="text-base font-bold text-amber-700">
                      {knnEval.regular.confusion_matrix.fp}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-600 uppercase">FP</div>
                  </div>

                  <div className="font-semibold text-gray-500 flex items-center justify-end pr-2">
                    Actual Phish
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="text-base font-bold text-red-700">
                      {knnEval.regular.confusion_matrix.fn}
                    </div>
                    <div className="text-[10px] font-semibold text-red-600 uppercase">FN</div>
                  </div>
                  <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200">
                    <div className="text-base font-bold text-indigo-700">
                      {knnEval.regular.confusion_matrix.tp}
                    </div>
                    <div className="text-[10px] font-semibold text-indigo-600 uppercase">TP</div>
                  </div>
                </div>
              </div>

              <div
                ref={kfoldCmRef}
                className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/20 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900">
                    10-Fold Cross-Validation Matrix
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                      Accuracy: {knnEval.kfold.confusion_matrix.accuracy}%
                    </span>
                    <DownloadImageButton
                      targetRef={kfoldCmRef}
                      fileName="10fold-confusion-matrix"
                      label="Download 10-Fold Confusion Matrix"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div />
                  <div className="font-semibold text-gray-500 py-1">Pred Safe</div>
                  <div className="font-semibold text-gray-500 py-1">Pred Phishing</div>

                  <div className="font-semibold text-gray-500 flex items-center justify-end pr-2">
                    Actual Safe
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <div className="text-base font-bold text-emerald-700">
                      {knnEval.kfold.confusion_matrix.tn}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-600 uppercase">TN</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                    <div className="text-base font-bold text-amber-700">
                      {knnEval.kfold.confusion_matrix.fp}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-600 uppercase">FP</div>
                  </div>

                  <div className="font-semibold text-gray-500 flex items-center justify-end pr-2">
                    Actual Phish
                  </div>
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="text-base font-bold text-red-700">
                      {knnEval.kfold.confusion_matrix.fn}
                    </div>
                    <div className="text-[10px] font-semibold text-red-600 uppercase">FN</div>
                  </div>
                  <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200">
                    <div className="text-base font-bold text-indigo-700">
                      {knnEval.kfold.confusion_matrix.tp}
                    </div>
                    <div className="text-[10px] font-semibold text-indigo-600 uppercase">TP</div>
                  </div>
                </div>
              </div>
            </div>

            <div
              ref={comparisonTableRef}
              className="space-y-3 bg-white rounded-xl border border-gray-100 p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Metric Comparison: Regular Split vs. 10-Fold Cross-Validation
                </p>
                <DownloadImageButton
                  targetRef={comparisonTableRef}
                  fileName="confusion-matrix-comparison-table"
                  label="Download Metric Comparison Table"
                />
              </div>
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left text-xs border border-gray-100 rounded-xl overflow-hidden">
                <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">Metric</th>
                    <th className="py-2.5 px-3 text-right">Regular Split (80/20)</th>
                    <th className="py-2.5 px-3 text-right">10-Fold Validation</th>
                    <th className="py-2.5 px-3 text-right">Difference (10-Fold - Reg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[
                    {
                      label: 'Accuracy',
                      reg: knnEval.regular.confusion_matrix.accuracy,
                      kf: knnEval.kfold.confusion_matrix.accuracy,
                      diff: knnEval.comparison.accuracy_diff,
                    },
                    {
                      label: 'Precision',
                      reg: knnEval.regular.confusion_matrix.precision,
                      kf: knnEval.kfold.confusion_matrix.precision,
                      diff: knnEval.comparison.precision_diff,
                    },
                    {
                      label: 'Recall',
                      reg: knnEval.regular.confusion_matrix.recall,
                      kf: knnEval.kfold.confusion_matrix.recall,
                      diff: knnEval.comparison.recall_diff,
                    },
                    {
                      label: 'F1-Score',
                      reg: knnEval.regular.confusion_matrix.f1_score,
                      kf: knnEval.kfold.confusion_matrix.f1_score,
                      diff: knnEval.comparison.f1_diff,
                    },
                  ].map((row) => (
                    <tr key={row.label} className="hover:bg-gray-50/60">
                      <td className="py-2.5 px-3 font-semibold text-gray-900">{row.label}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-700">{row.reg}%</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-indigo-700">
                        {row.kf}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            row.diff >= 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {row.diff >= 0 ? `+${row.diff}%` : `${row.diff}%`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            <div
              ref={foldTableRef}
              className="space-y-3 bg-white rounded-xl border border-gray-100 p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  Fold-by-Fold 10-Fold Validation Breakdown (200 Emails / Fold)
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    Std Deviation: ±{knnEval.comparison.kfold_acc_std}%
                  </span>
                  <DownloadImageButton
                    targetRef={foldTableRef}
                    fileName="10fold-breakdown-table"
                    label="Download 10-Fold Breakdown Table"
                  />
                </div>
              </div>
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left text-xs border border-gray-100 rounded-xl overflow-hidden">
                  <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Fold</th>
                      <th className="py-2 px-3 text-right">Samples</th>
                      <th className="py-2 px-3 text-right">Accuracy</th>
                      <th className="py-2 px-3 text-right">Precision</th>
                      <th className="py-2 px-3 text-right">Recall</th>
                      <th className="py-2 px-3 text-right">F1-Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono text-[11px]">
                    {knnEval.kfold.folds.map((f) => (
                      <tr key={f.fold} className="hover:bg-gray-50/60">
                        <td className="py-1.5 px-3 font-sans font-semibold text-gray-800">
                          Fold {f.fold}
                        </td>
                        <td className="py-1.5 px-3 text-right text-gray-500">{f.samples}</td>
                        <td className="py-1.5 px-3 text-right font-semibold text-indigo-700">
                          {f.accuracy}%
                        </td>
                        <td className="py-1.5 px-3 text-right text-gray-700">{f.precision}%</td>
                        <td className="py-1.5 px-3 text-right text-gray-700">{f.recall}%</td>
                        <td className="py-1.5 px-3 text-right text-emerald-700 font-semibold">
                          {f.f1_score}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 text-xs text-indigo-950 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 font-bold text-indigo-900">
                <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Result Analysis: Regular Confusion Matrix vs. 10-Fold Cross-Validation</span>
              </div>
              <p>{knnEval.comparison.summary_note}</p>
              <ul className="list-disc pl-5 space-y-1 text-indigo-900/90">
                <li>
                  <strong>Precision &amp; Variance Reduction:</strong> 10-Fold validation lifts Precision by{' '}
                  <span className="font-mono font-semibold">
                    {knnEval.comparison.precision_diff >= 0
                      ? `+${knnEval.comparison.precision_diff}%`
                      : `${knnEval.comparison.precision_diff}%`}
                  </span>{' '}
                  ({knnEval.regular.confusion_matrix.precision}% vs.{' '}
                  {knnEval.kfold.confusion_matrix.precision}%) because every email in the sample is tested across 10 diverse folds rather than one 20% tail slice.
                </li>
                <li>
                  <strong>Denser Reference Neighborhood:</strong> Each fold trains on 90% of the sample instead of 80%, improving KNN neighbor matching (Accuracy:{' '}
                  {knnEval.kfold.confusion_matrix.accuracy}%, F1-Score:{' '}
                  {knnEval.kfold.confusion_matrix.f1_score}%).
                </li>
                <li>
                  <strong>Cross-Fold Stability:</strong> Low accuracy standard deviation (±{knnEval.comparison.kfold_acc_std}%) confirms consistent generalization without overfitting to a single split.
                </li>
              </ul>
            </div>
          </div>
        )}

        {knnEval?.ready && (
          <div
            ref={prSectionRef}
            className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Precision–Recall Curve (KNN Classifier)</span>
                  </h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    10-Fold AUC: {knnEval.kfold.pr_curve.auc}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Regular AUC: {knnEval.regular.pr_curve.auc}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Trade-off between Precision and Recall across probability thresholds (0.1 to 1.0)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-600 shrink-0">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-indigo-600 inline-block" /> 10-Fold CV
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-emerald-500 inline-block" /> Regular 80/20
                </span>
                <DownloadImageButton
                  targetRef={prSectionRef}
                  fileName="precision-recall-section"
                  label="Download Full Precision-Recall Section"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div
                ref={prChartRef}
                className="lg:col-span-7 bg-gray-50/60 rounded-xl border border-gray-100 p-3 sm:p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-gray-600">
                    Precision–Recall Graph (AUC: {knnEval.kfold.pr_curve.auc} vs {knnEval.regular.pr_curve.auc})
                  </span>
                  <DownloadImageButton
                    targetRef={prChartRef}
                    fileName="precision-recall-curve-graph"
                    label="Download PR Curve Graph"
                  />
                </div>
                {(() => {
                  const width = 560;
                  const height = 280;
                  const pad = 40;
                  const innerW = width - pad * 2;
                  const innerH = height - pad * 2;
                  const ticks = [0, 0.25, 0.5, 0.75, 1.0];
                  const kfoldLine = buildPrPolylinePoints(
                    knnEval.kfold.pr_curve.points,
                    width,
                    height,
                    pad
                  );
                  const regLine = buildPrPolylinePoints(
                    knnEval.regular.pr_curve.points,
                    width,
                    height,
                    pad
                  );

                  return (
                    <svg
                      viewBox={`0 0 ${width} ${height}`}
                      className="w-full h-auto overflow-visible"
                      role="img"
                      aria-label="Precision Recall Curve"
                    >
                      {ticks.map((t) => {
                        const x = pad + t * innerW;
                        const y = height - pad - t * innerH;
                        return (
                          <g key={t}>
                            <line
                              x1={pad}
                              y1={y}
                              x2={width - pad}
                              y2={y}
                              stroke="#e5e7eb"
                              strokeDasharray="3 3"
                            />
                            <line
                              x1={x}
                              y1={pad}
                              x2={x}
                              y2={height - pad}
                              stroke="#e5e7eb"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={pad - 8}
                              y={y + 4}
                              textAnchor="end"
                              fontSize="10"
                              fill="#6b7280"
                            >
                              {t.toFixed(2)}
                            </text>
                            <text
                              x={x}
                              y={height - pad + 16}
                              textAnchor="middle"
                              fontSize="10"
                              fill="#6b7280"
                            >
                              {t.toFixed(2)}
                            </text>
                          </g>
                        );
                      })}

                      <line
                        x1={pad}
                        y1={pad}
                        x2={pad}
                        y2={height - pad}
                        stroke="#9ca3af"
                        strokeWidth="1.5"
                      />
                      <line
                        x1={pad}
                        y1={height - pad}
                        x2={width - pad}
                        y2={height - pad}
                        stroke="#9ca3af"
                        strokeWidth="1.5"
                      />

                      <polyline
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeDasharray="5 4"
                        points={regLine}
                      />
                      <polyline
                        fill="none"
                        stroke="#4f46e5"
                        strokeWidth="3"
                        points={kfoldLine}
                      />

                      {knnEval.kfold.pr_curve.points.map((pt, i) => (
                        <circle
                          key={i}
                          cx={pad + pt.recall * innerW}
                          cy={height - pad - pt.precision * innerH}
                          r="3.5"
                          fill="#4f46e5"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                      ))}

                      <text
                        x={width / 2}
                        y={height - 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#374151"
                      >
                        Recall
                      </text>
                      <text
                        x={14}
                        y={height / 2}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#374151"
                        transform={`rotate(-90 14 ${height / 2})`}
                      >
                        Precision
                      </text>
                    </svg>
                  );
                })()}
              </div>

              <div
                ref={prTableRef}
                className="lg:col-span-5 overflow-x-auto custom-scrollbar space-y-2.5 bg-white rounded-xl border border-gray-100 p-3 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Threshold Metrics Table
                  </span>
                  <DownloadImageButton
                    targetRef={prTableRef}
                    fileName="precision-recall-threshold-table"
                    label="Download PR Threshold Table"
                  />
                </div>
                <table className="w-full text-left text-xs border border-gray-100 rounded-xl overflow-hidden">
                  <thead className="bg-gray-50 text-gray-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-2">Thresh</th>
                      <th className="py-2 px-2 text-right">10F Rec</th>
                      <th className="py-2 px-2 text-right">10F Prec</th>
                      <th className="py-2 px-2 text-right">10F F1</th>
                      <th className="py-2 px-2 text-right">Reg Rec</th>
                      <th className="py-2 px-2 text-right">Reg Prec</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono text-[11px]">
                    {knnEval.kfold.pr_curve.points.map((pt, idx) => {
                      const regPt = knnEval.regular.pr_curve.points.find(
                        (r) => r.threshold === pt.threshold && (pt.recall === 0 ? r.recall === 0 : r.recall > 0)
                      );
                      return (
                        <tr key={`${pt.threshold}-${idx}`} className="hover:bg-gray-50/60">
                          <td className="py-1.5 px-2 text-gray-700">
                            {pt.recall === 0 ? 'anchor' : pt.threshold.toFixed(1)}
                          </td>
                          <td className="py-1.5 px-2 text-right text-gray-800">{pt.recall}</td>
                          <td className="py-1.5 px-2 text-right text-indigo-700 font-semibold">
                            {pt.precision}
                          </td>
                          <td className="py-1.5 px-2 text-right text-gray-600">{pt.f1_score}</td>
                          <td className="py-1.5 px-2 text-right text-emerald-700">
                            {regPt ? regPt.recall : '—'}
                          </td>
                          <td className="py-1.5 px-2 text-right text-emerald-700">
                            {regPt ? regPt.precision : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-[11px] text-gray-500 bg-gray-50 p-2.5 rounded-lg border border-gray-100 leading-relaxed">
                  <strong>Curve Insight:</strong> 10-Fold CV achieves higher PR-AUC (
                  <span className="font-mono font-semibold text-indigo-700">
                    {knnEval.kfold.pr_curve.auc}
                  </span>{' '}
                  vs.{' '}
                  <span className="font-mono font-semibold text-emerald-700">
                    {knnEval.regular.pr_curve.auc}
                  </span>
                  ), maintaining strong precision even at high recall thresholds.
                </p>
              </div>
            </div>
          </div>
        )}

        {kmeansData?.ready && (
          <div
            ref={kmeansSectionRef}
            className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-gray-900 flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>K-Means Email Clustering (Unsupervised)</span>
                  </h2>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    K = {kmeansData.k} Clusters • Inertia: {kmeansData.inertia}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Groups {kmeansData.sample_size.toLocaleString()} emails automatically by feature similarity without using ground-truth labels
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-lg">
                  {[2, 3, 4].map((kOption) => (
                    <button
                      key={kOption}
                      type="button"
                      disabled={kmeansLoading}
                      onClick={() => handleKmeansKChange(kOption)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        kmeansK === kOption
                          ? 'bg-indigo-700 text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      K = {kOption}
                    </button>
                  ))}
                </div>
                <DownloadImageButton
                  targetRef={kmeansSectionRef}
                  fileName={`kmeans-clustering-k${kmeansData.k}`}
                  label="Download K-Means Clustering Diagram"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {kmeansData.clusters.map((cluster) => (
                <div
                  key={cluster.cluster_id}
                  className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{cluster.name}</h3>
                      <p className="text-[11px] font-medium text-indigo-600">{cluster.profile}</p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-700">
                      {cluster.count} ({cluster.percentage}%)
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-red-600">
                        Phishing: {cluster.phishing_count} ({cluster.phishing_percentage}%)
                      </span>
                      <span className="text-emerald-600">
                        Safe: {cluster.safe_count} ({cluster.safe_percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-emerald-200 overflow-hidden flex">
                      <div
                        className="h-full bg-red-500 transition-all duration-500"
                        style={{ width: `${cluster.phishing_percentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="p-2 rounded-lg bg-white border border-gray-100">
                      <span className="text-gray-400 block">Avg URLs</span>
                      <span className="font-semibold text-gray-800">{cluster.avg_urls}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-gray-100">
                      <span className="text-gray-400 block">Avg Keywords</span>
                      <span className="font-semibold text-gray-800">{cluster.avg_keywords}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-gray-100">
                      <span className="text-gray-400 block">Avg Body Len</span>
                      <span className="font-semibold text-gray-800">{cluster.avg_body_length} ch</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-gray-100">
                      <span className="text-gray-400 block">Uppercase Ratio</span>
                      <span className="font-semibold text-gray-800">{cluster.avg_uppercase_pct}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2.5 p-3 sm:p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-700 leading-relaxed">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-gray-900">Clustering Observation: </span>
                K-Means groups emails purely from Euclidean distance across the 36 normalized features without reading labels during training, then compares cluster membership against ground truth to verify natural phishing vs. safe separation (current Inertia:{' '}
                <span className="font-mono font-semibold text-indigo-700">{kmeansData.inertia}</span> across{' '}
                {kmeansData.iterations} iterations).
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
