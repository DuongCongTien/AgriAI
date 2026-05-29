import { Globe, RefreshCw, Search, ShoppingCart, Store, TrendingUp, AlertTriangle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import DataSourceBadge from '../components/DataSourceBadge';
import { getApiErrorMessage } from '../services/api';
import { marketApi } from '../services/marketApi';
import { marketNewsApi } from '../services/marketNewsApi';
import { pricingApi } from '../services/pricingApi';
import { CROP_SUGGESTIONS, REGION_SUGGESTIONS, normalizePriceInput } from '../utils/priceInputs';
import { translateUiText } from '../utils/vietnameseText';

const fallbackChannels = [
  { id: 'wholesale', name: 'Chợ đầu mối', commission: '5-10%' },
  { id: 'retail', name: 'Chợ bán lẻ', commission: '0%' },
  { id: 'supermarket', name: 'Siêu thị/cửa hàng sạch', commission: '10-15%' },
];

const channelIcons = [ShoppingCart, TrendingUp, Globe];

const initialFormData = {
  cropName: 'Cà phê',
  region: 'Đắk Lắk',
  quantity: 1000,
  qualityGrade: 'grade_1',
};

const formatMoney = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ/kg`;

const MarketPage = () => {
  const [channels, setChannels] = useState([]);
  const [channelSource, setChannelSource] = useState({ is_mock: false, source: 'database' });
  const [formData, setFormData] = useState(initialFormData);
  const [analysis, setAnalysis] = useState(null);
  const [marketPrice, setMarketPrice] = useState(null);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshingPrice, setRefreshingPrice] = useState(false);
  const [error, setError] = useState(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState(null);
  const [storePrices, setStorePrices] = useState(null);
  const [storePricesLoading, setStorePricesLoading] = useState(false);

  const normalizedInputs = useMemo(
    () => ({
      cropName: normalizePriceInput(formData.cropName),
      region: normalizePriceInput(formData.region),
      quantity: Number(formData.quantity || 0),
      qualityGrade: formData.qualityGrade || 'grade_1',
    }),
    [formData]
  );

  const canAnalyze = Boolean(normalizedInputs.cropName && normalizedInputs.region && normalizedInputs.quantity > 0);

  useEffect(() => {
    const loadChannels = async () => {
      try {
        const data = await marketApi.getChannels();
        if (data.channels?.length) {
          setChannels(data.channels);
          setChannelSource(data);
        }
      } catch (err) {
        setChannels([]);
        setChannelSource({
          is_mock: false,
          source: 'realtime_api',
          error: getApiErrorMessage(err, 'Không thể tải kênh bán hàng.'),
        });
      }
    };
    loadChannels();
  }, []);

  const loadMarketSnapshot = async () => {
    if (!canAnalyze) {
      setError('Vui lòng nhập đủ nông sản, khu vực và sản lượng.');
      return;
    }

    setLoading(true);
    setError(null);
    setNewsError(null);

    try {
      // Tải phân tích và giá song song — không bao gồm news để tránh block khi news chậm
      const [analysisResult, priceResult] = await Promise.allSettled([
        marketApi.analyzeMarket({
          cropName: normalizedInputs.cropName,
          region: normalizedInputs.region,
          quantity: normalizedInputs.quantity,
          qualityGrade: normalizedInputs.qualityGrade,
        }),
        pricingApi.getCurrentPrice({
          cropName: normalizedInputs.cropName,
          region: normalizedInputs.region,
          qualityGrade: normalizedInputs.qualityGrade,
        }),
      ]);

      if (analysisResult.status === 'fulfilled') {
        setAnalysis(analysisResult.value);
      } else {
        setError(getApiErrorMessage(analysisResult.reason, 'Không thể phân tích thị trường.'));
      }
      if (priceResult.status === 'fulfilled') {
        setMarketPrice(priceResult.value);
      }

      // Tải news riêng — lỗi ở đây không ảnh hưởng phần phân tích
      setNewsLoading(true);
      marketApi.getMarketNews({
        limit: 7,
        crop: normalizedInputs.cropName,
        region: normalizedInputs.region,
      }).then((newsData) => {
        setNews(newsData?.news || []);
        if (!newsData?.news?.length && newsData?.warning) {
          setNewsError(newsData.warning);
        }
      }).catch((err) => {
        setNewsError(getApiErrorMessage(err, 'Không thể tải tin tức thị trường.'));
      }).finally(() => setNewsLoading(false));

      // Fetch giá chuỗi cửa hàng song song sau khi có dữ liệu phân tích
      setStorePrices(null);
      setStorePricesLoading(true);
      marketApi.getStorePrices({
        cropName: normalizedInputs.cropName,
        region: normalizedInputs.region,
      }).then((d) => setStorePrices(d)).catch(() => setStorePrices({ stores: [], error: 'Không tải được giá chuỗi cửa hàng.' })).finally(() => setStorePricesLoading(false));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể phân tích thị trường.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await loadMarketSnapshot();
  };

  const handleRefreshPrice = async () => {
    if (!canAnalyze) {
      setError('Vui lòng nhập đủ nông sản, khu vực và sản lượng.');
      return;
    }
    setRefreshingPrice(true);
    setError(null);

    try {
      const refreshed = await pricingApi.refreshCurrentPrice({
        cropName: normalizedInputs.cropName,
        region: normalizedInputs.region,
        qualityGrade: normalizedInputs.qualityGrade,
      });
      setMarketPrice(refreshed);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải giá realtime.'));
    } finally {
      setRefreshingPrice(false);
    }
  };

  const currentTrend = analysis?.trend_7d || {};
  const longTrend = analysis?.trend_30d || {};
  const volatility = analysis?.volatility || {};
  const regionalComparison = analysis?.regional_comparison || [];
  const recommendation = analysis?.recommendation || {};
  const dataSources = analysis?.data_sources || [];
  const averageStorePrice = analysis?.average_store_price || null;
  const chainPriceSources = analysis?.store_prices || [];
  const displayStorePrices = storePrices || (chainPriceSources.length > 0 ? { stores: chainPriceSources, source_name: 'Chain store prices', source: 'analysis_cache', confidence: 0.72, fetched_at: new Date().toLocaleDateString('vi-VN'), is_estimated: false } : null);
  const storePriceItems = displayStorePrices?.stores || [];
  const storePriceSourceLabel = displayStorePrices?.source_name || displayStorePrices?.source || 'Chuỗi cửa hàng lớn';
  const averageChainPrice = averageStorePrice || (storePriceItems.length > 0
    ? Math.round(storePriceItems.reduce((sum, item) => sum + Number(item.price || 0), 0) / storePriceItems.length)
    : null);

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-gray-900">Phân tích thị trường</h1>
          <DataSourceBadge data={channelSource} />
        </div>
        <p className="mt-2 text-gray-600">
          Nhập nông sản, khu vực rồi bấm nút để xem giá hiện tại, xu hướng 7 ngày, xu hướng 30 ngày và khuyến nghị.
        </p>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {newsError && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{newsError}</div>}

      <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSubmit} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px_180px]">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Nông sản</label>
            <input
              value={formData.cropName}
              onChange={(event) => setFormData({ ...formData, cropName: event.target.value })}
              placeholder="Nhập tên nông sản, ví dụ: Cà phê"
              list="market-crop-suggestions"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
            <datalist id="market-crop-suggestions">
              {CROP_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Khu vực</label>
            <input
              value={formData.region}
              onChange={(event) => setFormData({ ...formData, region: event.target.value })}
              placeholder="Nhập khu vực, ví dụ: Đắk Lắk"
              list="market-region-suggestions"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
            <datalist id="market-region-suggestions">
              {REGION_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Số lượng (kg)</label>
            <input
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(event) => setFormData({ ...formData, quantity: event.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Chất lượng</label>
            <select
              value={formData.qualityGrade}
              onChange={(event) => setFormData({ ...formData, qualityGrade: event.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            >
              <option value="grade_1">Loại 1</option>
              <option value="grade_2">Loại 2</option>
              <option value="grade_3">Loại 3</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading || !canAnalyze}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search className="h-5 w-5" />
              {loading ? 'Đang phân tích...' : 'Phân tích thị trường'}
            </button>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleRefreshPrice}
              disabled={refreshingPrice || !canAnalyze}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-2.5 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className="h-5 w-5" />
              {refreshingPrice ? 'Đang làm mới...' : 'Làm mới giá'}
            </button>
          </div>
        </form>
      </section>

      {(loading || newsLoading) && <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">Đang tải dữ liệu thị trường...</div>}

      {analysis && (
        <section className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Giá hiện tại</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{formatMoney(analysis.current_price)}</p>
            <p className="mt-2 text-xs text-gray-500">{analysis.region}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Xu hướng 7 ngày</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{currentTrend.direction === 'up' ? 'Tăng' : currentTrend.direction === 'down' ? 'Giảm' : 'Ổn định'}</p>
            <p className="mt-2 text-sm text-gray-600">{currentTrend.summary}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Xu hướng 30 ngày</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{longTrend.direction === 'up' ? 'Tăng' : longTrend.direction === 'down' ? 'Giảm' : 'Ổn định'}</p>
            <p className="mt-2 text-sm text-gray-600">{longTrend.summary}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Độ tin cậy</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{((analysis.confidence_score || 0) * 100).toFixed(0)}%</p>
            <p className="mt-2 text-sm text-gray-600">{volatility.summary}</p>
          </div>
        </section>
      )}

      {analysis && (
        <section className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-1">
          <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">Giá nội địa</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {formatMoney(analysis.local_price?.price ?? analysis.current_price)}
            </p>
            <p className="mt-1 text-xs text-gray-500">{analysis.local_price?.source_name || analysis.source_name || 'MarketPrices DB'}</p>
          </div>
        </section>
      )}


      {analysis && (
        <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Khuyến nghị phân tích</h2>
              <p className="text-sm text-gray-500">Kết quả dựa trên giá hiện tại, xu hướng và biến động thị trường.</p>
            </div>
            {dataSources[0] && <DataSourceBadge data={dataSources[0]} />}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-green-50 p-4">
              <p className="text-sm text-green-700">{analysis.recommendation?.title || 'Khuyến nghị'}</p>
              <p className="mt-2 text-base font-semibold text-green-900">{translateUiText(analysis.recommendation?.reason || 'Đang tổng hợp khuyến nghị.')}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-700">Rủi ro thị trường</p>
              <p className="mt-2 text-base font-semibold text-slate-900">{translateUiText(analysis.volatility?.summary || 'Chưa đủ dữ liệu rủi ro')}</p>
            </div>
          </div>

          {analysis.history_notice && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {analysis.history_notice}
            </div>
          )}

          {analysis.history_notice_7d && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              {analysis.history_notice_7d}
            </div>
          )}

          {regionalComparison.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-gray-900">So sánh vùng miền</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {regionalComparison.map((item) => (
                  <div key={item.region} className="rounded-lg border border-gray-200 p-4">
                    <div className="font-semibold text-gray-900">{item.region}</div>
                    <div className="mt-2 text-lg font-bold text-gray-900">{Number(item.price || 0).toLocaleString('vi-VN')} đ/kg</div>
                    <div className="mt-1 text-sm text-gray-600">{item.difference_percent > 0 ? '+' : ''}{Number(item.difference_percent || 0).toFixed(2)}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-3">
        {channels.map((channel, index) => {
          const Icon = channelIcons[index % channelIcons.length];
          const channelId = channel.id || channel.channel_code;
          const channelName = channel.name || channel.channel_name;
          const commission =
            channel.commission ||
            (Number.isFinite(channel.commission_rate) ? `${Math.round(channel.commission_rate * 100)}%` : 'N/A');
          return (
            <div key={channelId || channelName} className="rounded-lg bg-white p-6 shadow transition-shadow hover:shadow-lg">
              <div className="mb-4 flex items-center">
                <div className="rounded-lg bg-primary-100 p-3">
                  <Icon className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-semibold text-gray-900">{channelName}</h3>
                  <p className="text-sm text-gray-600">{channelId}</p>
                </div>
              </div>

              <div>
                <span className="text-sm font-medium text-gray-700">Phí hoa hồng:</span>
                <span className="ml-2 text-sm text-gray-900">{commission}</span>
              </div>
            </div>
          );
        })}
      </div>

      {(storePricesLoading || displayStorePrices) && (
        <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-6 shadow">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Store className="h-5 w-5 text-green-700" />
                Giá các chuỗi cửa hàng lớn trên toàn quốc
              </div>
              <p className="mt-1 text-sm text-gray-500">So sánh giá sỉ, giá siêu thị và cửa hàng trong cùng khu vực.</p>
            </div>
            {!storePricesLoading && displayStorePrices && (
              <DataSourceBadge
                data={{
                  source: displayStorePrices.source || displayStorePrices.source_name || 'chain_prices',
                  source_name: displayStorePrices.source_name || displayStorePrices.source || 'Giá chuỗi lớn',
                  confidence: displayStorePrices.confidence ?? 0.72,
                }}
              />
            )}
          </div>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
            <div className="max-w-full overflow-x-auto rounded-2xl border border-gray-100 bg-slate-50 p-4">
              {storePricesLoading ? (
                <div className="flex min-h-[220px] items-center justify-center text-sm text-gray-500">
                  Đang tải giá chuỗi cửa hàng...
                </div>
              ) : displayStorePrices?.stores?.length > 0 ? (
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                      <th className="pb-3 pr-4">Chuỗi cửa hàng</th>
                      <th className="pb-3 pr-4">Loại hình</th>
                      <th className="pb-3 pr-4 text-right">Giá (đ/kg)</th>
                      <th className="pb-3 text-right">So với sỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis?.current_price > 0 && (
                      <tr className="border-b border-gray-100 bg-white">
                        <td className="py-3 pr-4 font-semibold text-gray-700">Chợ đầu mối / thương lái</td>
                        <td className="py-3 pr-4 text-gray-500">Sỉ</td>
                        <td className="py-3 pr-4 text-right font-semibold text-gray-900">{Number(analysis.current_price).toLocaleString('vi-VN')}</td>
                        <td className="py-3 text-right text-xs text-gray-400">—</td>
                      </tr>
                    )}
                    {displayStorePrices.stores.map((store) => {
                      const diffPct = analysis?.current_price > 0
                        ? (((store.price - analysis.current_price) / analysis.current_price) * 100).toFixed(0)
                        : null;
                      return (
                        <tr key={store.id} className="border-b border-gray-100 bg-white hover:bg-gray-50">
                          <td className="py-3 pr-4 font-semibold text-gray-900">
                            {store.name}
                            {store.is_estimated && (
                              <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-amber-700">Ước tính</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-gray-500">{store.type}</td>
                          <td className="py-3 pr-4 text-right font-semibold text-gray-900">{Number(store.price).toLocaleString('vi-VN')}</td>
                          <td className={
                            `py-3 text-right text-xs font-semibold ${Number(diffPct) > 0 ? 'text-emerald-600' : 'text-red-500'}`
                          }>
                            {diffPct !== null ? `${Number(diffPct) > 0 ? '+' : ''}${diffPct}%` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="min-h-[220px] flex items-center justify-center text-sm text-gray-500">
                  Chưa có dữ liệu giá chuỗi cửa hàng cho {normalizedInputs.cropName} tại {normalizedInputs.region}.
                </div>
              )}
            </div>

            <div className="grid gap-4">
              <div className="rounded-2xl border border-gray-100 bg-white p-5">
                <p className="text-sm text-gray-600">Giá trung bình chuỗi lớn</p>
                <p className="mt-4 text-3xl font-semibold text-gray-900">
                  {averageChainPrice ? formatMoney(averageChainPrice) : 'Chưa có dữ liệu'}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  {storePriceItems.length > 0 ? `${storePriceItems.length} chuỗi so sánh` : 'Đang đợi dữ liệu chuỗi lớn'}
                </p>
              </div>
              <div className="rounded-2xl border border-gray-100 bg-white p-5">
                <p className="text-sm text-gray-600">Nguồn dữ liệu chuỗi</p>
                <p className="mt-4 text-base font-semibold text-gray-900">{storePriceSourceLabel}</p>
                <p className="mt-2 text-sm text-gray-500">{displayStorePrices?.fetched_at || 'Chưa có dữ liệu'}</p>
              </div>
            </div>
          </div>

          {displayStorePrices?.warning && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <AlertTriangle className="h-4 w-4 inline-block" />
              <span className="ml-2">{displayStorePrices.warning}</span>
            </div>
          )}

          {!storePricesLoading && displayStorePrices?.stores?.length > 0 && (
            <p className="mt-4 text-xs text-gray-400">
              {displayStorePrices.is_estimated
                ? `* Một số giá là ước tính dựa trên giá sỉ và mức markup tiêu chuẩn — ${displayStorePrices.fetched_at}.`
                : `* Giá thu thập trực tuyến từ các chuỗi lớn; có thể dao động theo chi nhánh và thời điểm — ${displayStorePrices.fetched_at}.`}
            </p>
          )}
        </section>
      )}

      
    </div>
  );
};

export default MarketPage;
