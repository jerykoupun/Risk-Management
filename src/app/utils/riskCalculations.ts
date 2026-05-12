import {
  Asset,
  Vulnerability,
  Threat,
  AssetVulnerability,
  VulnerabilityThreat,
  RiskScore,
} from '../types';

/**
 * Hitung Skor Risiko = Kemungkinan × Dampak
 * Level Risiko:
 * - 1-2: Rendah (Hijau)
 * - 3-4: Sedang (Kuning)
 * - 6-9: Tinggi (Merah)
 */
export const calculateRiskScores = (
  assets: Asset[],
  vulnerabilities: Vulnerability[],
  threats: Threat[],
  assetVulnerabilities: AssetVulnerability[],
  vulnerabilityThreats: VulnerabilityThreat[]
): RiskScore[] => {
  const riskScores: RiskScore[] = [];

  // Untuk setiap pemetaan aset-kerentanan
  assetVulnerabilities.forEach((av) => {
    const asset = assets.find((a) => a.id === av.asset_id);
    const vulnerability = vulnerabilities.find((v) => v.id === av.vulnerability_id);

    if (!asset || !vulnerability) return;

    // Cari semua ancaman yang terhubung ke kerentanan ini
    const linkedThreats = vulnerabilityThreats.filter((vt) => vt.vulnerability_id === av.vulnerability_id);

    linkedThreats.forEach((vt) => {
      const threat = threats.find((t) => t.id === vt.threat_id);
      if (!threat) return;

      const riskScore = vt.likelihood_scale * av.impact_scale;
      let riskLevel: 'Low' | 'Medium' | 'High';

      if (riskScore <= 2) {
        riskLevel = 'Low';
      } else if (riskScore <= 4) {
        riskLevel = 'Medium';
      } else {
        riskLevel = 'High';
      }

      riskScores.push({
        asset_id: asset.id,
        asset_name: asset.name,
        vulnerability_id: vulnerability.id,
        threat_id: threat.id,
        likelihood: vt.likelihood_scale,
        impact: av.impact_scale,
        risk_score: riskScore,
        risk_level: riskLevel,
      });
    });
  });

  return riskScores;
};

/**
 * Ambil data matriks risiko (grid 3x3)
 * Mengembalikan jumlah risiko di setiap sel
 */
export const getRiskMatrixData = (riskScores: RiskScore[]) => {
  const matrix = {
    '1-1': 0, '1-2': 0, '1-3': 0,
    '2-1': 0, '2-2': 0, '2-3': 0,
    '3-1': 0, '3-2': 0, '3-3': 0,
  };

  riskScores.forEach((risk) => {
    const key = `${risk.likelihood}-${risk.impact}` as keyof typeof matrix;
    matrix[key]++;
  });

  return matrix;
};

/**
 * Ambil warna untuk sel matriks risiko
 */
export const getRiskMatrixColor = (likelihood: number, impact: number): string => {
  const score = likelihood * impact;
  if (score <= 2) return 'bg-green-500';
  if (score <= 4) return 'bg-yellow-500';
  return 'bg-red-500';
};

/**
 * Ambil aset berisiko tinggi (untuk dashboard Teknisi)
 */
export const getHighRiskAssets = (riskScores: RiskScore[]): { assetId: number; assetName: string; maxRisk: number }[] => {
  const assetRiskMap = new Map<number, { name: string; maxRisk: number }>();

  riskScores.forEach((risk) => {
    const existing = assetRiskMap.get(risk.asset_id);
    if (!existing || risk.risk_score > existing.maxRisk) {
      assetRiskMap.set(risk.asset_id, {
        name: risk.asset_name,
        maxRisk: risk.risk_score,
      });
    }
  });

  return Array.from(assetRiskMap.entries())
    .map(([assetId, data]) => ({
      assetId,
      assetName: data.name,
      maxRisk: data.maxRisk,
    }))
    .filter((item) => item.maxRisk >= 3) // Risiko sedang atau tinggi
    .sort((a, b) => b.maxRisk - a.maxRisk);
};

/**
 * Format mata uang dalam IDR (Rupiah)
 */
export const formatCurrency = (amount: number): string => {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(safeAmount);
};
