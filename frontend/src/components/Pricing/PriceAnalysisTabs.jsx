import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { ArrowDown, ArrowUp, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { getApiErrorMessage } from '../../services/api';
import { pricingApi } from '../../services/pricingApi';
import { InlineLoading, PageError } from '../StatusState';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const FORECAST_PERIODS = [
  {
    days: 7,
    label: '7 ngay',
    color: 'rgb(59, 130, 246)',
    bgColor: 'rgba(59, 130, 246, 0.08)',
    boundColor: 'rgba(59, 130, 246, 0.35)',
  },
  {
    days: 14,
    label: '14 ngay',
    color: 'rgb(34, 197, 94)',
    bgColor: 'rgba(34, 197, 94, 0.08)',
    boundColor: 'rgba(34, 197, 94, 0.35)',
  },
  {
    days: 30,
    label: '30 ngay',
    color: 'rgb(168, 85, 247)',
    bgColor: 'rgba(168, 85, 247, 0.08)',
    boundColor: 'rgba(168, 85, 247, 0.35)',
  },
];

const TREND_RECOMMENDATIONS = {
  increasing: 'Gia co xu huong tang, co the theo doi them de chon diem ban tot.',
  decreasing: 'Gia co xu huong giam, nen can nhac ban som de han che rui ro.',
  stable: 'Gia dang on dinh, co the ban theo ke hoach hien tai.',
};

const formatCurrency = (value) => {
  if (!Number.isFinite(value)) return 'N/A';
  return `${Number(value).toLocaleString('vi-VN')} d/kg`;
};

const formatPercent = (value) => {
  if (!Number.isFinite(value)) return '0%';
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
};

const normalizeForecast = (forecast) => {
  if (!forecast) return null;
  const rawSeries = Array.isArray(forecast.forecast_data)
    ? forecast.forecast_data
    : Array.isArray(forecast.predicted_prices)
      ? forecast.predicted_prices
      : [];

  if (!rawSeries.length) return null;

  const forecastData = rawSeries.map((point) => {
    const predicted = Number(point.predicted_price ?? point.estimated_price ?? point.forecast_price ?? 0);
    const max = Number(point.max_price ?? point.confidence_upper ?? predicted);
    const min = Number(point.min_price ?? point.confidence_lower ?? predicted);
    return {
      ...point,
      predicted_price: predicted,
      max_price: max,
      min_price: min,
    };
  });

  const trend = forecast.trend || 'stable';
  return {
    ...forecast,
    trend,
    forecast_data: forecastData,
    recommendation: forecast.recommendation || TREND_RECOMMENDATIONS[trend] || TREND_RECOMMENDATIONS.stable,
  };
};

const calculateTrend = (forecast) => {
  if (!forecast?.forecast_data?.length) return null;
  const data = forecast.forecast_data;
  const first = Number(data[0].predicted_price || 0);
  const last = Number(data[data.length - 1].predicted_price || 0);
  const change = last - first;
  const changePct = first === 0 ? 0 : (change / first) * 100;
  return {
    value: last,
    change,
    changePct,
    trend: change > 5 ? 'up' : change < -5 ? 'down' : 'stable',
  };
};

const calculateStats = (forecast) => {
  if (!forecast?.forecast_data?.length) {
    return { min: 0, max: 0, avg: 0, volatility: 0 };
  }

  const prices = forecast.forecast_data.map((item) => Number(item.predicted_price || 0));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const avg = prices.reduce((sum, value) => sum + value, 0) / prices.length;
  const variance = prices.reduce((sum, value) => sum + Math.pow(value - avg, 2), 0) / prices.length;
  const volatility = Math.sqrt(variance);
  return { min, max, avg, volatility };
};

const TrendIcon = ({ trend }) => {
  if (trend === 'up') return <TrendingUp className="h-5 w-5 text-green-600" />;
  if (trend === 'down') return <TrendingDown className="h-5 w-5 text-red-600" />;
  return <Minus className="h-5 w-5 text-gray-600" />;
};

const buildChartData = (forecast, period) => {
  if (!forecast?.forecast_data?.length) return null;

  return {
    labels: forecast.forecast_data.map((item) =>
      new Date(item.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    ),
    datasets: [
      {
        label: 'Gia du bao',
        data: forecast.forecast_data.map((item) => item.predicted_price),
        borderColor: period.color,
        backgroundColor: period.bgColor,
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: period.color,
      },
      {
        label: 'Can tren',
        data: forecast.forecast_data.map((item) => item.max_price),
        borderColor: period.boundColor,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.35,
      },
      {
        label: 'Can duoi',
        data: forecast.forecast_data.map((item) => item.min_price),
        borderColor: period.boundColor,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.35,
      },
    ],
  };
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top', labels: { usePointStyle: true } },
    title: { display: false },
  },
  scales: {
    y: {
      beginAtZero: false,
      ticks: {
        callback: (value) => `${Number(value).toLocaleString('vi-VN')} d`,
      },
      grid: { color: 'rgba(0, 0, 0, 0.05)' },
    },
    x: {
      grid: { display: false },
      ticks: { maxTicksLimit: 6 },
    },
  },
  interaction: { mode: 'nearest', axis: 'x', intersect: false },
};

const ForecastCard = ({ period, forecast, isActive, onClick }) => {
  const trend = calculateTrend(forecast);
  const stats = calculateStats(forecast);
  const hasData = Boolean(forecast?.forecast_data?.length && trend);

  if (!hasData) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full cursor-pointer rounded-lg border-2 p-4 text-left transition-all ${
          isActive ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
        }`}
      >
        <div className="mb-2 font-semibold text-gray-900">{period.label}</div>
        <div className="text-sm text-gray-500">Chua co du lieu du bao</div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full cursor-pointer rounded-lg border-2 p-4 text-left transition-all ${
        isActive ? 'border-blue-500 bg-blue-50 shadow-lg' : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{period.label}</h3>
        <TrendIcon trend={trend.trend} />
      </div>

      <div className="space-y-2">
        <div>
          <p className="text-xs text-gray-500">Gia du bao ket thuc</p>
          <p className="text-lg font-bold text-gray-900">{formatCurrency(trend.value)}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`text-sm font-semibold ${trend.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatPercent(trend.changePct)}
          </span>
          <span className="text-xs text-gray-500">so voi gia dau ky</span>
        </div>

        <div className="pt-2 text-xs text-gray-600">
          <p>Cao: {formatCurrency(stats.max)}</p>
          <p>Thap: {formatCurrency(stats.min)}</p>
        </div>
      </div>
    </button>
  );
};

const InsightCard = ({ title, value, description, icon, color }) => {
  const colorMap = {
    green: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    red: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    gray: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
  };

  const colorClasses = colorMap[color] || colorMap.gray;

  return (
    <div className={`rounded-lg border ${colorClasses.border} ${colorClasses.bg} p-3`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-600">{title}</p>
          <p className={`mt-1 text-lg font-bold ${colorClasses.text}`}>{value}</p>
          {description && <p className="mt-0.5 text-xs text-gray-600">{description}</p>}
        </div>
        {icon && <div className={`flex-shrink-0 ${colorClasses.text}`}>{icon}</div>}
      </div>
    </div>
  );
};

const PriceAnalysisTabs = ({ cropName, region, currentPrice }) => {
  const [forecasts, setForecasts] = useState({ 7: null, 14: null, 30: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(7);

  const loadForecasts = async () => {
    setLoading(true);
    setError(null);

    try {
      const periods = [7, 14, 30];
      const results = await Promise.allSettled(
        periods.map((days) => pricingApi.getPriceForecast(cropName, region, days))
      );

      const nextForecasts = { 7: null, 14: null, 30: null };
      const fallbackErrors = [];
      let hasAnyData = false;

      periods.forEach((days, idx) => {
        const result = results[idx];
        if (result.status === 'fulfilled') {
          const normalized = normalizeForecast(result.value);
          nextForecasts[days] = normalized;
          if (normalized?.forecast_data?.length) {
            hasAnyData = true;
          }
          return;
        }
        fallbackErrors.push(getApiErrorMessage(result.reason));
      });

      setForecasts(nextForecasts);
      setActiveTab((prev) => {
        if (nextForecasts[prev]?.forecast_data?.length) return prev;
        const firstAvailable = periods.find((days) => nextForecasts[days]?.forecast_data?.length);
        return firstAvailable || 7;
      });

      if (!hasAnyData) {
        throw new Error(
          fallbackErrors[0] || 'Khong co du lieu thuc de du bao gia 7/14/30 ngay cho nong san nay.'
        );
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Khong the tai du lieu du bao gia. Vui long thu lai sau.'));
      console.error('Forecast error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!cropName || !region) {
      setForecasts({ 7: null, 14: null, 30: null });
      return;
    }
    loadForecasts();
  }, [cropName, region]);

  const activePeriod = FORECAST_PERIODS.find((period) => period.days === activeTab) || FORECAST_PERIODS[0];
  const activeForecast = forecasts[activePeriod.days];
  const activeTrend = calculateTrend(activeForecast);
  const activeStats = calculateStats(activeForecast);
  const chartData = activeForecast ? buildChartData(activeForecast, activePeriod) : null;

  if (loading) return <InlineLoading text="Dang tai du bao gia AI..." />;
  if (error) return <PageError message={error} onRetry={loadForecasts} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {FORECAST_PERIODS.map((period) => (
          <ForecastCard
            key={period.days}
            period={period}
            forecast={forecasts[period.days]}
            isActive={activeTab === period.days}
            onClick={() => setActiveTab(period.days)}
          />
        ))}
      </div>

      {chartData && activeTrend ? (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Phan tich gia {activePeriod.label} (AI EMA)</h3>
            <p className="text-sm text-gray-600">
              Du bao su dung thuat toan Exponential Moving Average (EMA) tren du lieu gia lich su.
            </p>
          </div>

          <div className="h-80">
            <Line data={chartData} options={chartOptions} />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
            <InsightCard
              title="Xu huong"
              value={activeTrend.trend === 'up' ? 'Tang gia' : activeTrend.trend === 'down' ? 'Giam gia' : 'On dinh'}
              icon={
                activeTrend.trend === 'up' ? (
                  <ArrowUp className="h-5 w-5" />
                ) : activeTrend.trend === 'down' ? (
                  <ArrowDown className="h-5 w-5" />
                ) : (
                  <Minus className="h-5 w-5" />
                )
              }
              color={activeTrend.trend === 'up' ? 'green' : activeTrend.trend === 'down' ? 'red' : 'gray'}
            />
            <InsightCard
              title="Bien dong du kien"
              value={`${activeStats.volatility.toFixed(0)} d/kg`}
              description="Do bien dong gia"
              color="blue"
            />
            <InsightCard
              title="Gia du bao trung binh"
              value={formatCurrency(activeStats.avg)}
              description={`Ky vong: ${formatPercent(((activeStats.avg - (currentPrice || 0)) / (currentPrice || 1)) * 100)}`}
              color="purple"
            />
          </div>

          {activeForecast?.recommendation && (
            <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
              {activeForecast.recommendation}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Chua du du lieu thuc de ve bieu do AI 7/14/30 ngay.
        </div>
      )}
    </div>
  );
};

export default PriceAnalysisTabs;
