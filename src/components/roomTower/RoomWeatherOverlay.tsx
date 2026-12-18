export type RoomWeatherKind = 'clear' | 'breeze' | 'rain' | 'sunset' | 'storm';

export interface RoomWeatherMeta {
  kind: RoomWeatherKind;
  label: string;
  icon: string;
  accent: string;
}

export const ROOM_WEATHER_META: Record<RoomWeatherKind, RoomWeatherMeta> = {
  clear: {
    kind: 'clear',
    label: 'Cielo Despejado',
    icon: '✨',
    accent: '#7DD3FC',
  },
  breeze: {
    kind: 'breeze',
    label: 'Brisa Ágil',
    icon: '🍃',
    accent: '#5EEAD4',
  },
  rain: {
    kind: 'rain',
    label: 'Lluvia Ligera',
    icon: '🌧️',
    accent: '#38BDF8',
  },
  sunset: {
    kind: 'sunset',
    label: 'Ocaso Carmesí',
    icon: '🌇',
    accent: '#FB923C',
  },
  storm: {
    kind: 'storm',
    label: 'Tormenta Eléctrica',
    icon: '⚡',
    accent: '#FACC15',
  },
};

export function rollRoomWeather(
  room: number,
  forcedBias?: 'rain' | 'storm' | 'breeze' | 'sunset',
  rng: () => number = Math.random
): RoomWeatherKind {
  if (forcedBias && room % 2 === 1) return forcedBias;
  if (room === 1) return 'clear';
  if (room % 10 === 0) return 'storm';
  const r = rng();
  if (r < 0.28) return 'clear';
  if (r < 0.52) return 'breeze';
  if (r < 0.72) return 'rain';
  if (r < 0.88) return 'sunset';
  return 'storm';
}

const STREAK_LINES = [12, 26, 44, 62, 78, 91];

/**
 * Compositor-only subtle weather overlay (opacity/translate3d only, zero backdrop-filter)
 */
export function RoomWeatherOverlay({ weather }: { weather: RoomWeatherKind }) {
  if (weather === 'clear') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
    >
      {weather === 'sunset' && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background:
              'linear-gradient(180deg, rgba(251,146,60,0.35) 0%, rgba(225,29,72,0.12) 45%, transparent 100%)',
          }}
        />
      )}

      {weather === 'storm' && (
        <div
          className="absolute inset-0 opacity-20 animate-pulse"
          style={{
            background:
              'radial-gradient(circle at 50% 15%, rgba(250,204,21,0.22), transparent 62%)',
          }}
        />
      )}

      {(weather === 'rain' || weather === 'storm') && (
        <div className="absolute inset-0 opacity-30">
          {STREAK_LINES.map((leftPct, i) => (
            <span
              key={`rain_${i}`}
              className="absolute top-[-10%] w-[1.5px] h-[90px] bg-gradient-to-b from-transparent via-sky-200/75 to-transparent animate-pulse"
              style={{
                left: `${leftPct}%`,
                transform: 'rotate(14deg)',
                animationDelay: `${i * 0.22}s`,
                animationDuration: weather === 'storm' ? '0.75s' : '1.2s',
              }}
            />
          ))}
        </div>
      )}

      {weather === 'breeze' && (
        <div className="absolute inset-0 opacity-25">
          {[18, 38, 64, 82].map((topPct, i) => (
            <span
              key={`breeze_${i}`}
              className="absolute h-[1.5px] w-24 rounded-full bg-gradient-to-r from-transparent via-teal-200/75 to-transparent animate-pulse"
              style={{
                top: `${topPct}%`,
                left: `${(i * 23) % 75}%`,
                animationDelay: `${i * 0.3}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
