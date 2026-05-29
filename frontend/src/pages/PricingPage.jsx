import { Minus, RefreshCw, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import DataSourceBadge from '../components/DataSourceBadge';
import PriceAnalysisTabs from '../components/Pricing/PriceAnalysisTabs';
import { EmptyState, InlineLoading, PageError } from '../components/StatusState';
import { getApiErrorMessage } from '../services/api';
import { pricingApi } from '../services/pricingApi';
import { CROP_SUGGESTIONS, REGION_SUGGESTIONS, buildPriceQuery, normalizePriceInput } from '../utils/priceInputs';
import { sourceNameLabel, translateUiText } from '../utils/vietnameseText';

const trendMeta = {
  up: {
    label: 'Tăng',
    icon: <TrendingUp className="h-5 w-5 text-green-600" />,
  },
  down: {
    label: 'Giảm',
    icon: <TrendingDown className="h-5 w-5 text-red-600" />,
  },
  increasing: {
    label: 'Tăng',
    icon: <TrendingUp className="h-5 w-5 text-green-600" />,
  },
  decreasing: {
    label: 'Giảm',
    icon: <TrendingDown className="h-5 w-5 text-red-600" />,
  },
  stable: {
    label: 'Ổn định',
    icon: <Minus className="h-5 w-5 text-gray-600" />,
  },
};

const QUALITY_LABELS = {
  grade_1: 'Loại 1',
  grade_2: 'Loại 2',
  grade_3: 'Loại 3',
  'Loại 1': 'Loại 1',
  'Loại 2': 'Loại 2',
  'Loại 3': 'Loại 3',
};

const formatCurrency = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ/kg`;

const initialSearch = {
  cropName: 'Cà phê',
  region: 'Đắk Lắk',
  days: 7,
  qualityGrade: 'grade_1',
};

const PricingPage = () => {
  const [search, setSearch] = useState(initialSearch);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(null);
  const [history, setHistory] = useState(null);
  const [engine, setEngine] = useState(null);
  const [error, setError] = useState(null);
  const [activeQuery, setActiveQuery] = useState(() => ({
    crop_name: normalizePriceInput(initialSearch.cropName),
    region: normalizePriceInput(initialSearch.region),
    quality_grade: initialSearch.qualityGrade,
    days: initialSearch.days,
  }));

  const normalizedSearch = useMemo(
    () => ({
      crop_name: normalizePriceInput(search.cropName),
      region: normalizePriceInput(search.region),
      quality_grade: search.qualityGrade,
      days: search.days,
    }),
    [search]
  );

  const canSearch = Boolean(normalizedSearch.crop_name && normalizedSearch.region);

  const loadPriceData = async ({ forceRefresh = false } = {}) => {
    if (!canSearch) {
      setError('Vui lòng nhập đủ nông sản và khu vực.');
      return;
    }

    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const results = await Promise.allSettled([
        forceRefresh
          ? pricingApi.refreshCurrentPrice(
              buildPriceQuery({
                cropName: normalizedSearch.crop_name,
                region: normalizedSearch.region,
              })
            )
          : pricingApi.getCurrentPrice({
              cropName: normalizedSearch.crop_name,
              region: normalizedSearch.region,
              qualityGrade: normalizedSearch.quality_grade,
            }),
        pricingApi.getPriceHistory(normalizedSearch.crop_name, normalizedSearch.region, 30),
        pricingApi.getPricingEngine(
          normalizedSearch.crop_name,
          normalizedSearch.region,
          100,
          normalizedSearch.quality_grade,
          normalizedSearch.days
        ),
      ]);

      if (results[0].status === 'rejected') {
        throw results[0].reason;
      }

      setCurrentPrice(results[0].value);
      setHistory(results[1].status === 'fulfilled' ? results[1].value : null);
      setEngine(results[2].status === 'fulfilled' ? results[2].value : null);
      setActiveQuery({ ...normalizedSearch });
    } catch (err) {
      setCurrentPrice(null);
      setHistory(null);
      setEngine(null);
      setError(getApiErrorMessage(err, 'Không thể tải giá realtime.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await loadPriceData({ forceRefresh: false });
  };

  const handleRefresh = async () => {
    await loadPriceData({ forceRefresh: true });
  };

  const trend = trendMeta[currentPrice?.trend || currentPrice?.price_trend] || trendMeta.stable;
  const sourceNotice = currentPrice?.is_mock
    ? 'Không thể tải dữ liệu thực tế hiện tại. Vui lòng thử lại sau.'
    : 'Dữ liệu giá lấy từ nguồn thực tế hoặc cơ sở dữ liệu nội bộ.';

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-green-700">Dữ liệu giá</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Định giá nông sản</h1>
        <p className="mt-2 text-gray-600">Nhập nông sản, khu vực và xem phân tích giá bằng AI.</p>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1fr_180px]"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Nông sản</label>
            <input
              value={search.cropName}
              onChange={(event) => setSearch((current) => ({ ...current, cropName: event.target.value }))}
              placeholder="Ví dụ: Cà phê"
              list="crop-suggestions"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
            <datalist id="crop-suggestions">
              {CROP_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Khu vực</label>
            <input
              value={search.region}
              onChange={(event) => setSearch((current) => ({ ...current, region: event.target.value }))}
              placeholder="Ví dụ: Đắk Lắk"
              list="region-suggestions"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
            <datalist id="region-suggestions">
              {REGION_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={loading || refreshing || !canSearch}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search className="h-5 w-5" />
              {loading ? 'Đang tải...' : 'Xem giá'}
            </button>
          </div>

          <div className="md:col-span-2 xl:col-span-4">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing || !canSearch}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" />
              {refreshing ? 'Đang làm mới...' : 'Làm mới từ nguồn thực tế'}
            </button>
          </div>
        </form>
      </section>

      {error && <PageError message={error} onRetry={handleSubmit} />}
      {(loading || refreshing) && <InlineLoading text="Đang tải dữ liệu giá..." />}

      {!loading && !refreshing && !currentPrice && !error && (
        <EmptyState
          title="Chưa có dữ liệu giá"
          description="Nhập nông sản, khu vực rồi bấm Xem giá để lấy dữ liệu."
        />
      )}

      {currentPrice && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700 shadow-sm">
          <DataSourceBadge data={currentPrice} />
          <span>Nguồn dữ liệu: {sourceNameLabel(currentPrice.source_name)}</span>
          <span>Loại nguồn: {currentPrice.source_type || currentPrice.source || 'database'}</span>
          {currentPrice.last_updated && (
            <span>Cập nhật: {new Date(currentPrice.last_updated).toLocaleString('vi-VN')}</span>
          )}
          <span>
            Độ tin cậy: {Math.round(Number(currentPrice.confidence_score ?? currentPrice.confidence ?? 0) * 100)}%
          </span>
          {currentPrice.is_mock && <span className="font-medium text-amber-700">{sourceNotice}</span>}
        </div>
      )}

      {currentPrice && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Giá hiện tại</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{formatCurrency(currentPrice.current_price)}</p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Xu hướng</p>
            <div className="mt-2 flex items-center gap-2">
              {trend.icon}
              <span className="text-2xl font-bold text-gray-900">{trend.label}</span>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Phân loại</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {QUALITY_LABELS[currentPrice.quality_grade] || currentPrice.quality_grade}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Tham chiếu quốc tế</p>
            {currentPrice.global_reference ? (
              <>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {Number(currentPrice.global_reference.price || 0).toLocaleString('vi-VN')}{' '}
                  {currentPrice.global_reference.unit || 'USD/ton'}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {currentPrice.global_reference.source_name || 'Nguồn tham chiếu quốc tế'}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-gray-500">Chưa có tham chiếu quốc tế cho nông sản này.</p>
            )}
          </div>
        </div>
      )}

      {engine && (
        <section className="rounded-lg border border-violet-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Bộ phân tích giá AI</h2>
              <p className="text-sm text-gray-500">Kết hợp giá thị trường, dự báo, chất lượng và thời tiết.</p>
            </div>
            <DataSourceBadge data={engine} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-violet-50 p-4">
              <p className="text-sm text-violet-700">Giá AI đề xuất</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {formatCurrency(engine.suggested_price || engine.current_price)}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Dự báo 7 ngày</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{formatCurrency(engine.forecast_price_7d)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-700">Độ tin cậy</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{((engine.confidence || 0) * 100).toFixed(0)}%</p>
            </div>
          </div>
          {engine.reasons?.length > 0 && (
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {engine.reasons.map((reason) => (
                <div key={reason} className="rounded-lg border border-violet-100 bg-violet-50/60 p-3 text-sm text-violet-900">
                  {translateUiText(reason)}
                </div>
              ))}
            </div>
          )}
          {engine.recommendation && (
            <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
              {translateUiText(engine.recommendation)}
            </div>
          )}
        </section>
      )}

      {currentPrice && activeQuery?.crop_name && activeQuery?.region && (
        <section className="space-y-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Biểu đồ AI 7/14/30 ngày</h2>
            <p className="text-sm text-gray-600">
              Hệ thống tự động phân tích và dự báo giá theo 3 mốc thời gian 7, 14, 30 ngày.
            </p>
          </div>
          <PriceAnalysisTabs
            cropName={activeQuery.crop_name}
            region={activeQuery.region}
            currentPrice={Number(currentPrice.current_price || 0)}
          />
        </section>
      )}

      {history?.history?.length > 0 && (
        <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Lịch sử giá gần đây</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {history.history.slice(-6).map((item) => (
              <div key={item.date} className="rounded-lg border border-gray-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-gray-500">{new Date(item.date).toLocaleDateString('vi-VN')}</p>
                  <DataSourceBadge data={item} compact />
                </div>
                <p className="mt-1 text-lg font-bold text-gray-900">{formatCurrency(item.avg_price)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default PricingPage;
