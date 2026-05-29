import api from './api';
import { unwrapApiResponse } from '../utils/apiResponse';
import { buildPriceQuery, normalizePriceInput } from '../utils/priceInputs';

const unwrap = (response) => unwrapApiResponse(response);

const resolveQuery = (input, region, qualityGrade = 'grade_1', forceRefresh = false) => {
  if (typeof input === 'object' && input !== null) {
    return {
      crop_name: normalizePriceInput(input.cropName ?? input.crop_name),
      region: normalizePriceInput(input.region ?? region),
      quality_grade: input.qualityGrade ?? input.quality_grade ?? qualityGrade,
      force_refresh: Boolean(input.forceRefresh ?? input.force_refresh ?? forceRefresh),
    };
  }

  const query = buildPriceQuery({ cropName: input, region });
  return {
    ...query,
    quality_grade: qualityGrade,
    force_refresh: Boolean(forceRefresh),
  };
};

const recommendationByTrend = {
  increasing: 'Gia co xu huong tang, co the theo doi de ban gia tot hon.',
  decreasing: 'Gia co xu huong giam, nen can nhac ban som de giam rui ro.',
  stable: 'Gia dang on dinh, co the ban theo ke hoach.',
};

const mapPredictPayloadToForecast = (predictData, days) => {
  const predictedSeries = Array.isArray(predictData?.predicted_prices) ? predictData.predicted_prices : [];
  const forecastData = predictedSeries.map((item) => {
    const predicted = Number(item.predicted_price ?? item.estimated_price ?? item.forecast_price ?? 0);
    const max = Number(item.max_price ?? item.confidence_upper ?? predicted);
    const min = Number(item.min_price ?? item.confidence_lower ?? predicted);
    return {
      ...item,
      predicted_price: predicted,
      estimated_price: predicted,
      forecast_price: predicted,
      max_price: max,
      min_price: min,
      confidence_upper: max,
      confidence_lower: min,
    };
  });

  return {
    ...predictData,
    days,
    forecast_days: days,
    forecast_data: forecastData,
    recommendation:
      predictData?.recommendation ||
      recommendationByTrend[predictData?.trend || 'stable'] ||
      recommendationByTrend.stable,
  };
};

export const pricingApi = {
  getCurrentPrice: async (cropNameOrQuery, region, qualityGrade = 'grade_1', forceRefresh = false) => {
    const query = resolveQuery(cropNameOrQuery, region, qualityGrade, forceRefresh);
    const response = await api.get('/api/pricing/current', {
      params: query,
    });
    return unwrap(response);
  },

  refreshCurrentPrice: async (cropNameOrQuery, region, qualityGrade = 'grade_1') => {
    const query = resolveQuery(cropNameOrQuery, region, qualityGrade);
    const response = await api.post('/api/pricing/refresh', {
      crop_name: query.crop_name,
      region: query.region,
      quality_grade: query.quality_grade,
    });
    return unwrap(response);
  },

  getPriceForecast: async (cropName, region, days = 7) => {
    const normalizedCrop = normalizePriceInput(cropName);
    const normalizedRegion = normalizePriceInput(region);

    try {
      const aiResponse = await api.post('/api/price-forecast/predict', {
        crop_name: normalizedCrop,
        region: normalizedRegion,
        forecast_days: days,
      });
      return mapPredictPayloadToForecast(unwrap(aiResponse), days);
    } catch (predictError) {
      const fallbackResponse = await api.post('/api/pricing/forecast', {
        crop_name: normalizedCrop,
        region: normalizedRegion,
        days,
      });
      return unwrap(fallbackResponse);
    }
  },

  getPriceHistory: async (cropName, region, days = 30) => {
    const response = await api.get(
      `/api/pricing/history/${encodeURIComponent(normalizePriceInput(cropName))}/${encodeURIComponent(normalizePriceInput(region))}`,
      { params: { days } }
    );
    return unwrap(response);
  },

  compareRegions: async (cropName, region) => {
    const response = await api.get(`/api/pricing/compare-regions/${encodeURIComponent(normalizePriceInput(cropName))}`, {
      params: region ? { region: normalizePriceInput(region) } : undefined,
    });
    return unwrap(response);
  },

  suggestPrice: async (cropName, region, quantity, qualityGrade = 'grade_1') => {
    const response = await api.post('/api/pricing/suggest', {
      crop_name: normalizePriceInput(cropName),
      region: normalizePriceInput(region),
      quantity,
      quality_grade: qualityGrade,
    });
    return unwrap(response);
  },

  getPricingEngine: async (cropName, region, quantity = 1, qualityGrade = 'grade_1', days = 7) => {
    const response = await api.post('/api/pricing/engine', {
      crop_name: normalizePriceInput(cropName),
      region: normalizePriceInput(region),
      quantity,
      quality_grade: qualityGrade,
      days,
    });
    return unwrap(response);
  },

  analyzeMarket: async (cropName, region, quantity, qualityGrade = 'grade_2') => {
    const response = await api.post('/api/market/analyze', {
      crop_name: normalizePriceInput(cropName),
      region: normalizePriceInput(region),
      quantity,
      quality_grade: qualityGrade,
    });
    return unwrap(response);
  },

  predictPrice: async (cropName, region, forecastDays = 7) => {
    const response = await api.post('/api/price-forecast/predict', {
      crop_name: normalizePriceInput(cropName),
      region: normalizePriceInput(region),
      forecast_days: forecastDays,
    });
    return unwrap(response);
  },
};

pricingApi.getCurrentPriceLegacy = pricingApi.getCurrentPrice;
pricingApi.refreshPrice = pricingApi.refreshCurrentPrice;
