'use client';

interface CurrentWeather {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  description: string;
}

interface ForecastItem {
  date: string;
  maxTemp: number;
  minTemp: number;
  description: string;
}

interface WeatherCardProps {
  current?: CurrentWeather;
  forecast?: ForecastItem[];
  state?: 'loading' | 'in-progress' | 'success' | 'error' | string;
  output?: any;
}

function getWeatherTheme(description: string) {
  const d = description.trim();

  if (/晴|晴朗|clear/i.test(d)) {
    return {
      icon: (
        <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="14" fill="url(#sun-gradient)" />
          <g stroke="url(#sun-gradient)" strokeWidth="3" strokeLinecap="round">
            <path d="M32 8V4M32 60V56M8 32H4M60 32H56M15 15L12 12M52 52L49 49M15 49L12 52M52 12L49 15" />
          </g>
          <defs>
            <linearGradient id="sun-gradient" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fbbf24" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
        </svg>
      ),
      bg: 'from-amber-400 to-orange-500',
      cardBg: 'bg-amber-50',
    };
  }

  if (/雨/i.test(d)) {
    return {
      icon: (
        <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
          <path d="M46 40H22c-4.4 0-8-3.6-8-8s3.6-8 8-8c.6 0 1.2.1 1.8.2C25.1 24.8 30.8 20 37.5 20c6.2 0 11.4 4.3 12.8 10.1C54.8 31.2 58 35.2 58 40c0 3.3-2.7 6-6 6z" fill="url(#rain-cloud-gradient)" />
          <g stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round">
            <path d="M24 46v6M32 46v8M40 46v6" />
          </g>
          <defs>
            <linearGradient id="rain-cloud-gradient" x1="14" y1="20" x2="58" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#cbd5e1" />
              <stop offset="1" stopColor="#64748b" />
            </linearGradient>
          </defs>
        </svg>
      ),
      bg: 'from-blue-500 to-cyan-600',
      cardBg: 'bg-blue-50',
    };
  }

  if (/雪/i.test(d)) {
    return {
      icon: (
        <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
          <path d="M46 40H22c-4.4 0-8-3.6-8-8s3.6-8 8-8c.6 0 1.2.1 1.8.2C25.1 24.8 30.8 20 37.5 20c6.2 0 11.4 4.3 12.8 10.1C54.8 31.2 58 35.2 58 40c0 3.3-2.7 6-6 6z" fill="url(#snow-cloud-gradient)" />
          <circle cx="24" cy="48" r="2" fill="#93c5fd" />
          <circle cx="34" cy="52" r="2" fill="#93c5fd" />
          <circle cx="44" cy="48" r="2" fill="#93c5fd" />
          <defs>
            <linearGradient id="snow-cloud-gradient" x1="14" y1="20" x2="58" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#e2e8f0" />
              <stop offset="1" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
        </svg>
      ),
      bg: 'from-sky-400 to-indigo-500',
      cardBg: 'bg-sky-50',
    };
  }

  if (/雷|雹/i.test(d)) {
    return {
      icon: (
        <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
          <path d="M46 38H22c-4.4 0-8-3.6-8-8s3.6-8 8-8c.6 0 1.2.1 1.8.2C25.1 24.8 30.8 20 37.5 20c6.2 0 11.4 4.3 12.8 10.1C54.8 31.2 58 35.2 58 40c0 3.3-2.7 6-6 6z" fill="url(#thunder-cloud-gradient)" />
          <path d="M30 38l-4 10h6l-2 8 10-12h-6l4-6H30z" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1" strokeLinejoin="round" />
          <defs>
            <linearGradient id="thunder-cloud-gradient" x1="14" y1="20" x2="58" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#94a3b8" />
              <stop offset="1" stopColor="#475569" />
            </linearGradient>
          </defs>
        </svg>
      ),
      bg: 'from-indigo-500 to-purple-600',
      cardBg: 'bg-indigo-50',
    };
  }

  if (/雾|霾/i.test(d)) {
    return {
      icon: (
        <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
          <path d="M14 24h36M10 32h44M14 40h36" stroke="url(#fog-gradient)" strokeWidth="4" strokeLinecap="round" />
          <defs>
            <linearGradient id="fog-gradient" x1="10" y1="24" x2="54" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#d1d5db" />
              <stop offset="1" stopColor="#6b7280" />
            </linearGradient>
          </defs>
        </svg>
      ),
      bg: 'from-gray-400 to-gray-500',
      cardBg: 'bg-gray-50',
    };
  }

  return {
    icon: (
      <svg className="w-full h-full" viewBox="0 0 64 64" fill="none">
        <circle cx="24" cy="24" r="10" fill="#fbbf24" />
        <path d="M46 46H22c-4.4 0-8-3.6-8-8s3.6-8 8-8c.6 0 1.2.1 1.8.2C25.1 24.8 30.8 20 37.5 20c6.2 0 11.4 4.3 12.8 10.1C54.8 31.2 58 35.2 58 40c0 3.3-2.7 6-6 6z" fill="url(#cloud-gradient)" />
        <defs>
          <linearGradient id="cloud-gradient" x1="14" y1="20" x2="58" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#e5e7eb" />
            <stop offset="1" stopColor="#9ca3af" />
          </linearGradient>
        </defs>
      </svg>
    ),
    bg: 'from-slate-400 to-slate-500',
    cardBg: 'bg-slate-50',
  };
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return '今天';
  return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' });
}

export default function WeatherCard({ current, forecast, state, output }: WeatherCardProps) {
  const isLoading = state === 'loading' || state === 'in-progress' || (!current && !output?.error);
  const isError = !!output?.error;

  if (isError) {
    return (
      <div className="rounded-2xl p-4 bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {typeof output.error === 'string' ? output.error : '获取天气失败，请稍后重试'}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-white mb-4">
        <div className="h-28 bg-gradient-to-br from-gray-200 to-gray-300 animate-pulse" />
        <div className="p-3 space-y-2">
          <div className="h-3 w-16 bg-gray-200 rounded animate-pulse" />
          <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
          <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
          <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const theme = getWeatherTheme(current!.description);

  return (
    <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 bg-white mb-4">
      {/* 当前天气 */}
      <div className={`bg-gradient-to-br ${theme.bg} p-4 text-white`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/90 text-xs">{current!.description}</p>
            <div className="flex items-baseline gap-0.5 mt-1">
              <span className="text-4xl font-bold tracking-tight">{Math.round(current!.temperature)}°</span>
              <span className="text-sm text-white/80">C</span>
            </div>
          </div>
          <div className="w-10 h-10 drop-shadow">{theme.icon}</div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px]">体感 {Math.round(current!.feelsLike)}°</span>
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px]">湿度 {current!.humidity}%</span>
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px]">风速 {current!.windSpeed}</span>
        </div>
      </div>

      {/* 预报 */}
      <div className="bg-white p-3">
        <h3 className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">未来预报</h3>
        <div className="space-y-2">
          {forecast!.map((day) => {
            const dayTheme = getWeatherTheme(day.description);
            return (
              <div key={day.date} className={`flex items-center justify-between px-2 py-1.5 rounded-xl transition-transform hover:scale-[1.01] ${dayTheme.cardBg}`}>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6">{dayTheme.icon}</div>
                  <div>
                    <p className="text-xs font-medium text-gray-900">{formatDate(day.date)}</p>
                    <p className="text-[10px] text-gray-500">{day.description}</p>
                  </div>
                </div>
                <div className="text-xs">
                  <span className="font-semibold text-gray-900">{Math.round(day.maxTemp)}°</span>
                  <span className="text-gray-300 mx-0.5">/</span>
                  <span className="text-gray-500">{Math.round(day.minTemp)}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
