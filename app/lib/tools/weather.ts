import { z } from 'zod';

// 地理编码：将城市名转换为经纬度
async function getCoordinates(city: string): Promise<{ lat: number; lon: number; name: string } | null> {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`
    );
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      return null;
    }
    
    const result = data.results[0];
    return {
      lat: result.latitude,
      lon: result.longitude,
      name: result.name,
    };
  } catch (error) {
    console.error('地理编码失败:', error);
    return null;
  }
}

// 获取天气数据
async function getWeatherData(lat: number, lon: number) {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&language=zh`
    );
    return await response.json();
  } catch (error) {
    console.error('获取天气失败:', error);
    throw error;
  }
}

// WMO 天气代码映射
function getWeatherDescription(code: number): string {
  const weatherCodes: Record<number, string> = {
    0: '晴朗',
    1: 'mainly clear', 2: '多云', 3: '阴天',
    45: '雾', 48: '雾凇',
    51: '毛毛雨', 53: '中度毛毛雨', 55: '密集毛毛雨',
    56: '冻毛毛雨', 57: '密集冻毛毛雨',
    61: '小雨', 63: '中雨', 65: '大雨',
    66: '冻雨', 67: '大冻雨',
    71: '小雪', 73: '中雪', 75: '大雪',
    77: '雪粒',
    80: '小阵雨', 81: '中阵雨', 82: '强阵雨',
    85: '小阵雪', 86: '大阵雪',
    95: '雷雨', 96: '雷雨伴小冰雹', 99: '雷雨伴大冰雹',
  };
  return weatherCodes[code] || '未知天气';
}

// 天气工具定义
export const weatherTool = {
  description: '获取指定城市的当前天气和预报信息',
  inputSchema: z.object({
    city: z.string().describe('城市名称，如"北京"、"上海"、"纽约"等'),
  }),
  execute: async (args: { city: string }) => {
    const coords = await getCoordinates(args.city);
    
    if (!coords) {
      return {
        error: `未找到城市"${args.city}"，请检查城市名称是否正确。`,
      };
    }
    
    const weather = await getWeatherData(coords.lat, coords.lon);
    const current = weather.current;
    const daily = weather.daily;
    
    return {
      location: coords.name,
      current: {
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        windSpeed: current.wind_speed_10m,
        description: getWeatherDescription(current.weather_code),
      },
      forecast: daily.time.slice(0, 3).map((date: string, i: number) => ({
        date,
        maxTemp: daily.temperature_2m_max[i],
        minTemp: daily.temperature_2m_min[i],
        description: getWeatherDescription(daily.weather_code[i]),
      })),
    };
  },
};
