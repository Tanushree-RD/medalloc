/**
 * Demand & Shortage Forecasting Service
 *
 * Computes deterministic burn-rate & days-to-stockout metrics across the network,
 * and enriches forecasts with Groq AI recommendations when GROQ_API_KEY is configured.
 */

let lastGroqSummary = null;
let lastGroqTs = 0;
const GROQ_CACHE_MS = 2 * 60 * 1000;

function computeDeterministicForecast({ hospitals, inventory, requests }) {
  // Estimate demand velocity per category from active & recent requests
  const categoryDemand = requests.reduce((acc, r) => {
    const type = r.resourceType || 'Other';
    acc[type] = (acc[type] || 0) + (Number(r.quantity) || 1);
    return acc;
  }, {});

  const itemForecasts = inventory
    .map((item) => {
      const dailyBurn =
        item.category === 'Blood'
          ? Math.max(2, (categoryDemand['Blood Products'] || 2) * 0.6)
          : item.category === 'ICU Beds'
          ? Math.max(1, (categoryDemand['ICU Bed'] || 1) * 0.5)
          : item.category === 'Medicine'
          ? Math.max(12, (categoryDemand['Pharmaceuticals'] || 4) * 3)
          : item.category === 'Oxygen'
          ? Math.max(4, (categoryDemand['Medical Oxygen'] || 1) * 2)
          : 2;

      const hoursRemaining = Math.max(2, Math.round((item.stock / dailyBurn) * 24));
      const daysRemaining = Math.round((hoursRemaining / 24) * 10) / 10;
      const riskLevel =
        item.stock <= Math.floor(item.minThreshold / 2) || hoursRemaining <= 24
          ? 'Critical'
          : item.stock <= item.minThreshold || hoursRemaining <= 72
          ? 'Elevated'
          : 'Stable';

      return {
        id: item.id,
        hospitalId: item.hospitalId,
        hospitalName: item.hospitalName,
        category: item.category,
        resourceName: item.name,
        currentStock: item.stock,
        minThreshold: item.minThreshold,
        unit: item.unit,
        projectedDailyBurn: Math.round(dailyBurn * 10) / 10,
        hoursToThreshold: hoursRemaining,
        daysRemaining,
        riskLevel
      };
    })
    .sort((a, b) => a.hoursToThreshold - b.hoursToThreshold);

  // Build 7-day projected demand vs reserve curve for charts
  const totalBlood = hospitals.reduce(
    (sum, h) => sum + Object.values(h.bloodAvailability || {}).reduce((a, b) => a + b, 0),
    0
  );
  const totalIcuFree = hospitals.reduce((sum, h) => sum + (h.icuBeds?.available || 0), 0);
  const dailyBloodBurn = Math.max(18, (categoryDemand['Blood Products'] || 4) * 6);

  const horizonDays = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
  const projectedSeries = horizonDays.map((day, idx) => {
    const surgeFactor = idx >= 4 ? 1.15 : 1.0;
    const projectedDemand = Math.round(dailyBloodBurn * (idx + 1) * surgeFactor * 0.25);
    const projectedBloodReserve = Math.max(0, Math.round(totalBlood - dailyBloodBurn * idx * 0.32));
    const projectedIcuFree = Math.max(0, Math.round(totalIcuFree - idx * 2.1));
    return {
      day,
      projectedDemand,
      projectedBloodReserve,
      projectedIcuFree
    };
  });

  // Identify rebalancing opportunities (surplus -> low stock)
  const surplusBloodHosp = [...hospitals].sort(
    (a, b) => (b.bloodAvailability['O-'] || 0) - (a.bloodAvailability['O-'] || 0)
  )[0];
  const deficitBloodHosp = [...hospitals].sort(
    (a, b) => (a.bloodAvailability['O-'] || 0) - (b.bloodAvailability['O-'] || 0)
  )[0];

  const recommendations = [];
  if (surplusBloodHosp && deficitBloodHosp && surplusBloodHosp.id !== deficitBloodHosp.id) {
    recommendations.push(
      `Rebalance 4 units of O- Blood from ${surplusBloodHosp.shortName} (${surplusBloodHosp.bloodAvailability['O-']} units) to ${deficitBloodHosp.shortName} (${deficitBloodHosp.bloodAvailability['O-']} units).`
    );
  }
  const lowIcuHosp = hospitals.find((h) => h.icuBeds.available <= 6);
  if (lowIcuHosp) {
    recommendations.push(
      `Activate overflow diversion from ${lowIcuHosp.shortName} (${lowIcuHosp.icuBeds.available} ICU beds free) to Indiana Hospital / KMC Hospital.`
    );
  }

  return {
    atRiskItems: itemForecasts.slice(0, 8),
    projectedSeries,
    recommendations,
    summary: `${itemForecasts.filter((i) => i.riskLevel !== 'Stable').length} inventory lines face elevated stockout risk over the next 72 hours across ${hospitals.length} Mangaluru facilities.`
  };
}

async function generateGroqInsights(snapshot, forceRefresh = false) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey || !groqKey.trim()) {
    return null;
  }

  if (!forceRefresh && lastGroqSummary && Date.now() - lastGroqTs < GROQ_CACHE_MS) {
    return lastGroqSummary;
  }

  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const compactContext = {
    summary: snapshot.summary,
    topRisks: snapshot.atRiskItems.slice(0, 5).map((r) => ({
      hospital: r.hospitalName,
      resource: r.resourceName,
      stock: r.currentStock,
      minThreshold: r.minThreshold,
      hoursToThreshold: r.hoursToThreshold
    }))
  };

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey.trim()}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 320,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are an emergency medical supply chain forecaster for Mangaluru hospitals. Reply strictly as JSON with keys: "executiveSummary" (string, max 45 words) and "recommendations" (array of 3 concise actionable strings).'
          },
          {
            role: 'user',
            content: `Analyze this live hospital reserve risk snapshot and provide 72-hour shortage mitigation actions: ${JSON.stringify(compactContext)}`
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Groq HTTP ${response.status}`);
    }

    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content);
    lastGroqSummary = {
      provider: `Groq (${model})`,
      executiveSummary: parsed.executiveSummary || snapshot.summary,
      recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length
        ? parsed.recommendations
        : snapshot.recommendations,
      generatedAt: new Date().toISOString()
    };
    lastGroqTs = Date.now();
    return lastGroqSummary;
  } catch (err) {
    console.warn('[ForecastingService] Groq fallback triggered:', err.message);
    return null;
  }
}

async function generateForecasts(data, forceRefresh = false) {
  const deterministic = computeDeterministicForecast(data);
  const aiInsights = await generateGroqInsights(deterministic, forceRefresh);

  return {
    provider: aiInsights ? aiInsights.provider : 'Statistical Burn-Rate Model',
    groqConfigured: Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim()),
    executiveSummary: aiInsights ? aiInsights.executiveSummary : deterministic.summary,
    recommendations: aiInsights ? aiInsights.recommendations : deterministic.recommendations,
    atRiskItems: deterministic.atRiskItems,
    projectedSeries: deterministic.projectedSeries,
    generatedAt: aiInsights?.generatedAt || new Date().toISOString()
  };
}

function getForecastingStatus() {
  const hasGroqKey = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim());
  return {
    groqConfigured: hasGroqKey,
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    provider: hasGroqKey ? 'Groq AI + Burn-Rate Forecaster' : 'Deterministic Burn-Rate Forecaster'
  };
}

module.exports = {
  generateForecasts,
  getForecastingStatus
};
