import json
from pathlib import Path
from typing import Any

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Load backend/.env regardless of current working directory.
        env_file=str(_BACKEND_ROOT / ".env"),
        case_sensitive=True,
        extra="ignore",
    )

    DATABASE_URL: str = "sqlite:///./agri_ai.db"
    SQLITE_FALLBACK_ENABLED: bool = True
    REDIS_URL: str = "redis://localhost:6379/0"

    SECRET_KEY: str = "change-this-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    CLAUDE_API_KEY: str = ""
    AI_PROVIDER: str = "claude"
    AI_API_KEY: str = ""
    AI_MODEL_NAME: str = "claude-3-5-sonnet-latest"
    AI_TIMEOUT_SECONDS: float = 45.0
    EXTERNAL_CONNECT_TIMEOUT_SECONDS: float = 3.0
    EXTERNAL_READ_TIMEOUT_SECONDS: float = 8.0
    EXTERNAL_WRITE_TIMEOUT_SECONDS: float = 10.0
    EXTERNAL_POOL_TIMEOUT_SECONDS: float = 5.0
    EXTERNAL_TOTAL_TIMEOUT_SECONDS: float = 12.0
    EXTERNAL_RETRY_COUNT: int = 1
    EXTERNAL_BACKOFF_SECONDS: float = 0.4

    WEATHER_API_KEY: str = ""
    WEATHER_PROVIDER: str = "open-meteo"
    WEATHER_API_BASE_URL: str = ""
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com"
    WEATHER_CACHE_TTL_SECONDS: int = 1800
    WEATHER_TIMEOUT_SECONDS: float = 8.0
    WEATHER_CONNECT_TIMEOUT_SECONDS: float = 3.0
    WEATHER_READ_TIMEOUT_SECONDS: float = 6.0
    WEATHER_RETRY_COUNT: int = 1
    REGION_COORDINATES_JSON: str = json.dumps(
        {
            "Ha Noi": {"latitude": 21.0285, "longitude": 105.8542},
            "TP.HCM": {"latitude": 10.8231, "longitude": 106.6297},
            "Ho Chi Minh": {"latitude": 10.8231, "longitude": 106.6297},
            "Da Nang": {"latitude": 16.0544, "longitude": 108.2022},
            "Can Tho": {"latitude": 10.0452, "longitude": 105.7469},
            "Lam Dong": {"latitude": 11.9404, "longitude": 108.4583},
            "Hai Phong": {"latitude": 20.8449, "longitude": 106.6881},
            "An Giang": {"latitude": 10.3864, "longitude": 105.4352},
            "Ba Ria - Vung Tau": {"latitude": 10.4114, "longitude": 107.1362},
            "Bac Giang": {"latitude": 21.2731, "longitude": 106.1946},
            "Bac Kan": {"latitude": 22.1470, "longitude": 105.8348},
            "Bac Lieu": {"latitude": 9.2940, "longitude": 105.7216},
            "Bac Ninh": {"latitude": 21.1214, "longitude": 106.1111},
            "Ben Tre": {"latitude": 10.2434, "longitude": 106.3756},
            "Binh Dinh": {"latitude": 13.7820, "longitude": 109.2197},
            "Binh Duong": {"latitude": 10.9804, "longitude": 106.6519},
            "Binh Phuoc": {"latitude": 11.5349, "longitude": 106.8835},
            "Binh Thuan": {"latitude": 10.9804, "longitude": 108.2615},
            "Ca Mau": {"latitude": 9.1769, "longitude": 105.1524},
            "Cao Bang": {"latitude": 22.6667, "longitude": 106.2500},
            "Dak Lak": {"latitude": 12.6667, "longitude": 108.0500},
            "Dak Nong": {"latitude": 12.0042, "longitude": 107.6900},
            "Dien Bien": {"latitude": 21.3860, "longitude": 103.0230},
            "Dong Nai": {"latitude": 10.9447, "longitude": 106.8243},
            "Dong Thap": {"latitude": 10.4600, "longitude": 105.6329},
            "Gia Lai": {"latitude": 13.9833, "longitude": 108.0000},
            "Ha Giang": {"latitude": 22.8233, "longitude": 104.9836},
            "Ha Nam": {"latitude": 20.5411, "longitude": 105.9139},
            "Ha Tinh": {"latitude": 18.3559, "longitude": 105.8877},
            "Hai Duong": {"latitude": 20.9373, "longitude": 106.3146},
            "Hau Giang": {"latitude": 9.7579, "longitude": 105.6412},
            "Hoa Binh": {"latitude": 20.8132, "longitude": 105.3383},
            "Hung Yen": {"latitude": 20.8526, "longitude": 106.0169},
            "Khanh Hoa": {"latitude": 12.2388, "longitude": 109.1967},
            "Kien Giang": {"latitude": 10.0125, "longitude": 105.0809},
            "Kon Tum": {"latitude": 14.3497, "longitude": 108.0005},
            "Lai Chau": {"latitude": 22.3862, "longitude": 103.4703},
            "Lang Son": {"latitude": 21.8537, "longitude": 106.7610},
            "Lao Cai": {"latitude": 22.4856, "longitude": 103.9707},
            "Long An": {"latitude": 10.5359, "longitude": 106.4137},
            "Nam Dinh": {"latitude": 20.4388, "longitude": 106.1621},
            "Nghe An": {"latitude": 18.6739, "longitude": 105.6923},
            "Ninh Binh": {"latitude": 20.2506, "longitude": 105.9745},
            "Ninh Thuan": {"latitude": 11.5643, "longitude": 108.9886},
            "Phu Tho": {"latitude": 21.3227, "longitude": 105.4010},
            "Phu Yen": {"latitude": 13.0882, "longitude": 109.0929},
            "Quang Binh": {"latitude": 17.4689, "longitude": 106.6223},
            "Quang Nam": {"latitude": 15.5736, "longitude": 108.4740},
            "Quang Ngai": {"latitude": 15.1205, "longitude": 108.7923},
            "Quang Ninh": {"latitude": 20.9714, "longitude": 107.0448},
            "Quang Tri": {"latitude": 16.8163, "longitude": 107.1003},
            "Soc Trang": {"latitude": 9.6025, "longitude": 105.9739},
            "Son La": {"latitude": 21.3256, "longitude": 103.9188},
            "Tay Ninh": {"latitude": 11.3100, "longitude": 106.0983},
            "Thai Binh": {"latitude": 20.4463, "longitude": 106.3365},
            "Thai Nguyen": {"latitude": 21.5942, "longitude": 105.8482},
            "Thanh Hoa": {"latitude": 19.8075, "longitude": 105.7764},
            "Thua Thien Hue": {"latitude": 16.4637, "longitude": 107.5909},
            "Tien Giang": {"latitude": 10.3600, "longitude": 106.3590},
            "Tra Vinh": {"latitude": 9.9477, "longitude": 106.3420},
            "Tuyen Quang": {"latitude": 21.8236, "longitude": 105.2181},
            "Vinh Long": {"latitude": 10.2397, "longitude": 105.9572},
            "Vinh Phuc": {"latitude": 21.3089, "longitude": 105.6049},
            "Yen Bai": {"latitude": 21.7056, "longitude": 104.8750},
        }
    )

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = ""
    ZALO_OA_TOKEN: str = ""
    ZALO_OA_ID: str = ""
    ZALO_APP_ID: str = ""
    ZALO_APP_SECRET: str = ""
    ZALO_API_BASE_URL: str = "https://openapi.zalo.me"
    ESMS_API_KEY: str = ""
    ESMS_SECRET_KEY: str = ""
    ESMS_BRAND_NAME: str = "AgriAI"
    ESMS_SMS_TYPE: int = 2

    MARKET_NEWS_SOURCE_URLS_JSON: str = json.dumps(
        [
            "https://nongsanviet.nongnghiepmoitruong.vn/",
            "https://baomoi.com/tag/n%C3%B4ng-s%E1%BA%A3n.epi",
            "https://vnexpress.net/tag/nong-san-749102",
        ]
    )
    ENABLE_THITRUONG_NONGSAN_PRICE: bool = False
    ENABLE_THITRUONG_NONGSAN_NEWS: bool = True
    WINMART_ENABLED: bool = True
    WINMART_API_BASE_URL: str = "https://api-crownx.winmart.vn"
    WINMART_ITEM_SEARCH_ENDPOINT: str = "/ss/api/v2/public/winmart/item-search"
    WINMART_STORE_NO: str = "1535"
    WINMART_STORE_GROUP_CODE: str = "1998"
    WINMART_APPLICATION_TYPE: str = "Winmart"
    WINMART_SOURCE_URL: str = "https://winmart.vn/"
    RETAIL_PRICE_SOURCES_JSON: str = json.dumps(
        [
            {"name": "WinMart", "url": "https://winmart.vn/"},
        ]
    )

    PRICE_SOURCE_URLS_JSON: str = json.dumps(
        [
            {"name": "WinMart", "url": "https://winmart.vn/"},
        ]
    )
    ENABLE_STOOQ_PRICE_SOURCE: bool = False
    MARKET_PRICE_API_URL: str = ""
    MARKET_PRICE_API_KEY: str = ""
    THITRUONGNONGSAN_BASE_URL: str = ""
    THITRUONGNONGSAN_ENABLED: bool = True
    APIFARMER_API_BASE_URL: str = ""
    APIFARMER_API_KEY: str = ""
    APIFARMER_ENABLED: bool = False
    APIFARMER_PRICE_ENDPOINT: str = "/prices/current"
    APIFARMER_HISTORY_ENDPOINT: str = ""
    APIFARMER_NEWS_ENDPOINT: str = "/news"
    TWELVEDATA_API_BASE_URL: str = "https://api.twelvedata.com"
    TWELVEDATA_API_KEY: str = ""
    TWELVEDATA_ENABLED: bool = False
    TWELVEDATA_PRICE_ENDPOINT: str = "/price"
    TWELVEDATA_TIME_SERIES_ENDPOINT: str = "/time_series"
    TWELVEDATA_NEWS_ENDPOINT: str = ""
    ENABLE_REALTIME_PRICE: bool = True
    ENABLE_MARKET_NEWS: bool = True
    PRICE_CACHE_TTL_MINUTES: int = 60
    NEWS_CACHE_TTL_MINUTES: int = 120
    ALLOW_MOCK_DATA: bool = True
    ALLOW_SAMPLE_DATA: bool = True
    USE_REALTIME_ONLY: bool = False
    EXCHANGE_RATE_API_URL: str = "https://open.er-api.com/v6/latest/USD"
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com"
    MARKET_API_BASE_URL: str = ""
    # --- Tavily ---
    TAVILY_API_KEY: str = ""
    TAVILY_ENABLED: bool = True
    TAVILY_SEARCH_DEPTH: str = "advanced"
    TAVILY_MAX_RESULTS: int = 10
    TAVILY_NEWS_CACHE_TTL_MINUTES: int = 120

    GOOGLE_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    USD_VND_FALLBACK_RATE: float = 26000.0
    MARKET_NEWS_RSS_URLS_JSON: str = json.dumps([])
    MARKET_NEWS_CACHE_TTL_SECONDS: int = 1800

    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    ENVIRONMENT: str = "development"
    UPLOAD_DIR: str = "storage/uploads"

    YOLO_MODEL_PATH: str = "ai_models/weights/best.pt"
    PRICE_MODEL_PATH: str = "ai_models/price_forecast/saved_models"
    HARVEST_MODEL_PATH: str = "ai_models/harvest_forecast/saved_models"

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        if isinstance(value, list):
            return value
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                return json.loads(stripped)
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def validate_production_secret(self):
        unsafe_keys = {"", "change-this-secret-key", "your-secret-key-change-this-in-production"}
        if self.ENVIRONMENT.lower() == "production" and self.SECRET_KEY in unsafe_keys:
            raise ValueError("SECRET_KEY must be set to a strong value in production")
        return self


settings = Settings()
