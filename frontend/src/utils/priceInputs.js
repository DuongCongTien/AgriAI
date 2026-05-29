export const CROP_SUGGESTIONS = [
  'Cà phê',
  'Hồ tiêu',
  'Lúa',
  'Gạo',
  'Sầu riêng',
  'Thanh long',
  'Xoài',
  'Chuối',
  'Cà chua',
  'Rau cải',
  'Ngô',
  'Đậu nành',
  'Điều',
  'Cao su',
];

export const REGION_SUGGESTIONS = [
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bạc Liêu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cần Thơ',
  'Cao Bằng',
  'Đà Nẵng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Nội',
  'Hà Tĩnh',
  'Hải Dương',
  'Hải Phòng',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'TP.HCM',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

const removeVietnameseTone = (value) => {
  const text = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return text.replace(/đ/g, 'd').replace(/Đ/g, 'D');
};

export const normalizePriceInput = (value) => {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\s+/g, ' ');
};

export const buildPriceQuery = ({ cropName, region }) => ({
  crop_name: normalizePriceInput(cropName),
  region: normalizePriceInput(region),
});

export const normalizePriceKey = (value) => removeVietnameseTone(normalizePriceInput(value)).toLowerCase();

export const getSuggestionsByPrefix = (value, suggestions) => {
  const normalized = normalizePriceKey(value);
  if (!normalized) return suggestions;
  return suggestions.filter((item) => normalizePriceKey(item).includes(normalized));
};
