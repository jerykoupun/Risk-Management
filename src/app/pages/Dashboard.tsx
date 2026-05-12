import React, { useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import * as htmlToImage from 'html-to-image';
import jsPDF from 'jspdf';
import {
  calculateRiskScores,
  getRiskMatrixData,
  getRiskMatrixColor,
  getHighRiskAssets,
  formatCurrency,
} from '../utils/riskCalculations';
import { effectiveStatus, formatMaintenanceDate } from '../utils/maintenanceCalendar';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  DollarSign,
  AlertTriangle,
  Shield,
  TrendingUp,
  Download,
  AlertCircle,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { isAdmin, user } = useAuth();
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const {
    assets,
    vulnerabilities,
    threats,
    controls,
    assetVulnerabilities,
    vulnerabilityThreats,
    maintenanceSchedules,
  } = useData();

  // Hitung skor risiko
  const riskScores = useMemo(
    () => calculateRiskScores(assets, vulnerabilities, threats, assetVulnerabilities, vulnerabilityThreats),
    [assets, vulnerabilities, threats, assetVulnerabilities, vulnerabilityThreats]
  );

  const riskMatrixData = useMemo(() => getRiskMatrixData(riskScores), [riskScores]);
  const highRiskAssets = useMemo(() => getHighRiskAssets(riskScores), [riskScores]);

  // Statistik
  const totalAssetValue = assets.reduce((sum, asset) => sum + (Number(asset.total_value) || 0), 0);
  const activeThreats = threats.length;
  const activeControls = controls.filter((c) => c.status === 'Active').length;
  const highRiskCount = riskScores.filter((r) => r.risk_level === 'High').length;

  // Data grafik
  const comparisonData = [
    { name: 'Assets', value: assets.length, fill: '#3b82f6' },
    { name: 'Vulnerabilities', value: vulnerabilities.length, fill: '#f59e0b' },
    { name: 'Threats', value: threats.length, fill: '#ef4444' },
    { name: 'Controls', value: controls.length, fill: '#10b981' },
  ];

  const categoryData = useMemo(() => {
    const categories = assets.reduce((acc, asset) => {
      acc[asset.category] = (acc[asset.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  }, [assets]);

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'];

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    
    try {
      setIsExporting(true);
      const imgData = await htmlToImage.toPng(reportRef.current, {
        quality: 1,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
        filter: (node) => {
          if (node instanceof HTMLElement && node.id === 'export-pdf-button') {
            return false;
          }
          return true;
        }
      });
      
      const imgWidth = 210; // Lebar A4 dalam mm
      const pageHeight = 297; // Tinggi A4 dalam mm
      
      // Hitung tinggi berdasarkan dimensi aktual elemen DOM
      const imgHeight = (reportRef.current.offsetHeight * imgWidth) / reportRef.current.offsetWidth;
      let heightLeft = imgHeight;
      let position = 0;
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft > 0) {
        position = position - pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save('risk-dashboard-report.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isAdmin) {
    // Dashboard Teknisi
    return (
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Technician Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back, {user?.name}</p>
        </div>

        {/* Peringatan Aset Berisiko Tinggi */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-bold text-gray-900">High-Risk Asset Alerts</h2>
          </div>
          <div className="space-y-3">
            {highRiskAssets.length === 0 ? (
              <p className="text-gray-500">No high-risk assets at this time.</p>
            ) : (
              highRiskAssets.map((item) => (
                <div
                  key={item.assetId}
                  className={`p-4 rounded-lg border-l-4 ${
                    item.maxRisk >= 6
                      ? 'bg-red-50 border-red-500'
                      : 'bg-yellow-50 border-yellow-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{item.assetName}</h3>
                      <p className="text-sm text-gray-600">
                        Risk Score: {item.maxRisk} - {item.maxRisk >= 6 ? 'High' : 'Medium'} Risk
                      </p>
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        item.maxRisk >= 6
                          ? 'bg-red-500 text-white'
                          : 'bg-yellow-500 text-white'
                      }`}
                    >
                      {item.maxRisk >= 6 ? 'URGENT' : 'WARNING'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pemeliharaan Mendatang */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Upcoming Maintenance Tasks</h2>
          <div className="space-y-3">
            {maintenanceSchedules
              .filter((ms) => effectiveStatus(ms) !== 'Completed')
              .map((schedule) => {
                const asset = assets.find((a) => a.id === schedule.asset_id);
                const st = effectiveStatus(schedule);
                return (
                  <div key={schedule.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900">{asset?.name}</h3>
                        <p className="text-sm text-gray-600">{schedule.notes}</p>
                        <p className="text-sm text-gray-500 mt-1">Due: {formatMaintenanceDate(schedule.scheduled_date)}</p>
                      </div>
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          st === 'Overdue'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {st}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Admin
  return (
    <div ref={reportRef}>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Risk Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back, {user?.name}</p>
        </div>
        <button 
          id="export-pdf-button"
          onClick={handleExportPDF}
          disabled={isExporting}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {isExporting ? 'Exporting...' : 'Export PDF Report'}
        </button>
      </div>

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Asset Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(totalAssetValue)}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Active Threats</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeThreats}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Active Controls</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeControls}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">High-Risk Items</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{highRiskCount}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Baris Grafik */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Grafik Perbandingan */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Entity Comparison</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={comparisonData} accessibilityLayer={false}>
              <CartesianGrid key="grid" strokeDasharray="3 3" />
              <XAxis key="xaxis" dataKey="name" />
              <YAxis key="yaxis" />
              <Tooltip key="tooltip" />
              <Legend key="legend" />
              <Bar key="bar" dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Rincian Kategori */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Assets by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart accessibilityLayer={false}>
              <Pie
                key="pie"
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                nameKey="name"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip key="tooltip" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Peta Panas Matriks Risiko 3x3 */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <AlertCircle className="w-6 h-6 text-orange-500" />
          <h2 className="text-xl font-bold text-gray-900">Risk Matrix (3×3 Heatmap)</h2>
        </div>

        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            {/* Matriks */}
            <div className="flex items-center">
              {/* Label sumbu Y */}
              <div className="flex flex-col items-center justify-center mr-4">
                <div className="transform -rotate-90 whitespace-nowrap font-semibold text-gray-700">
                  Impact (Asset Vulnerability)
                </div>
              </div>

              {/* Grid matriks */}
              <div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {/* Baris 3 (Dampak Tinggi) */}
                  {[1, 2, 3].map((likelihood) => {
                    const count = riskMatrixData[`${likelihood}-3` as keyof typeof riskMatrixData];
                    const colorClass = getRiskMatrixColor(likelihood, 3);
                    return (
                      <div
                        key={`${likelihood}-3`}
                        className={`w-32 h-32 ${colorClass} rounded-lg flex flex-col items-center justify-center text-white shadow-lg`}
                      >
                        <div className="text-3xl font-bold">{count}</div>
                        <div className="text-xs mt-1">L{likelihood} × I3</div>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {/* Baris 2 (Dampak Sedang) */}
                  {[1, 2, 3].map((likelihood) => {
                    const count = riskMatrixData[`${likelihood}-2` as keyof typeof riskMatrixData];
                    const colorClass = getRiskMatrixColor(likelihood, 2);
                    return (
                      <div
                        key={`${likelihood}-2`}
                        className={`w-32 h-32 ${colorClass} rounded-lg flex flex-col items-center justify-center text-white shadow-lg`}
                      >
                        <div className="text-3xl font-bold">{count}</div>
                        <div className="text-xs mt-1">L{likelihood} × I2</div>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {/* Baris 1 (Dampak Rendah) */}
                  {[1, 2, 3].map((likelihood) => {
                    const count = riskMatrixData[`${likelihood}-1` as keyof typeof riskMatrixData];
                    const colorClass = getRiskMatrixColor(likelihood, 1);
                    return (
                      <div
                        key={`${likelihood}-1`}
                        className={`w-32 h-32 ${colorClass} rounded-lg flex flex-col items-center justify-center text-white shadow-lg`}
                      >
                        <div className="text-3xl font-bold">{count}</div>
                        <div className="text-xs mt-1">L{likelihood} × I1</div>
                      </div>
                    );
                  })}
                </div>

                {/* Label sumbu X */}
                <div className="text-center font-semibold text-gray-700 mt-2">
                  Likelihood (Vulnerability-Threat)
                </div>

                {/* Nilai sumbu X */}
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                  <div className="text-sm text-gray-600">Low (1)</div>
                  <div className="text-sm text-gray-600">Medium (2)</div>
                  <div className="text-sm text-gray-600">High (3)</div>
                </div>
              </div>
            </div>

            {/* Legenda */}
            <div className="mt-6 flex items-center gap-6 justify-center">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-green-500 rounded"></div>
                <span className="text-sm text-gray-700">Low Risk (1-2)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-yellow-500 rounded"></div>
                <span className="text-sm text-gray-700">Medium Risk (3-4)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-red-500 rounded"></div>
                <span className="text-sm text-gray-700">High Risk (6-9)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
