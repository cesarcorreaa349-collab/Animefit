import { useState } from 'react';
import { CHARACTERS } from '../data/characters';

interface AuthScreenProps {
  onLogin: (identifier: string, pass: string) => void;
  onRegister: (username: string, email: string, pass: string) => void;
}

export function AuthScreen({ onLogin, onRegister }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPass, setLoginPass] = useState('');

  const [regUser, setRegUser] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');

  return (
    <div className="min-h-screen relative">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(230,33,41,0.09),transparent_40%),radial-gradient(circle_at_85%_80%,rgba(245,158,11,0.06),transparent_40%)]"
      />

      <header className="sticky top-0 z-40 bg-[#05070D]/95 backdrop-blur-xl shadow-[0_8px_28px_rgba(0,0,0,0.62),0_1px_16px_rgba(230,33,41,0.12)] af-safe-top">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="text-lg font-black tracking-tight whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] drop-shadow-[0_0_12px_rgba(230,33,41,0.45)]">
            <span className="text-[#FF3B43]">⚡</span>{' '}
            <span className="text-[#F8FAFC]">ANIME</span>
            <span className="text-[#FACC15]">FIT</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#94A3B8] whitespace-nowrap">
              Ki Workout Tracker
            </span>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#E62129]/85 to-[#FACC15]/75 opacity-95 shadow-[0_0_12px_rgba(230,33,41,0.45)]"
        />
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-4 py-6 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 af-card-hero rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3" aria-hidden="true">
            🔥⚡🥋
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#F8FAFC] text-balance leading-tight">
            Entrena y Evoluciona tu Guerrero Anime
          </h1>
          <p className="text-sm text-[#94A3B8] mt-3 leading-relaxed">
            Al registrarte con tu correo recibirás un guerrero asignado automáticamente entre{' '}
            <strong className="text-[#F8FAFC]">{CHARACTERS.length} personajes</strong>{' '}
            con retrato propio. Sube de nivel con cada serie y récord personal para desbloquear sus transformaciones.
          </p>

          <div className="mt-6 pt-5 border-t border-[#1E2534] grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#0E131D]/90 border border-[#222C40] py-2.5 px-1">
              <div className="text-xl font-black text-[#FACC15] tabular-nums">
                {CHARACTERS.length}
              </div>
              <div className="text-[11px] font-semibold text-[#94A3B8]">Guerreros</div>
            </div>
            <div className="rounded-xl bg-[#0E131D]/90 border border-[#222C40] py-2.5 px-1">
              <div className="text-xl font-black text-[#FF4D54] tabular-nums">
                125+
              </div>
              <div className="text-[11px] font-semibold text-[#94A3B8]">Ejercicios</div>
            </div>
            <div className="rounded-xl bg-[#0E131D]/90 border border-[#222C40] py-2.5 px-1">
              <div className="text-xl font-black text-[#4ADE80] tabular-nums">
                100%
              </div>
              <div className="text-[11px] font-semibold text-[#94A3B8]">Autoguardado</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center gap-2">
            <div className="text-xs text-[#94A3B8]">
              Cuenta demo:{' '}
              <strong className="text-[#F8FAFC]">vegeta_gym</strong> · clave{' '}
              <strong className="text-[#F8FAFC]">123</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setLoginIdentifier('vegeta_gym');
                setLoginPass('123');
              }}
              className="af-gold-btn min-h-[34px] px-3.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap"
            >
              <span>⚡ Usar cuenta demo</span>
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 af-card rounded-2xl p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#080B12] border border-[#1E2534] rounded-2xl mb-5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
            <button
              type="button"
              data-active={mode === 'login' ? 'true' : 'false'}
              onClick={() => setMode('login')}
              className="af-tab-btn min-h-[44px] rounded-xl text-sm font-extrabold whitespace-nowrap"
            >
              <span>Iniciar Sesión</span>
            </button>
            <button
              type="button"
              data-active={mode === 'register' ? 'true' : 'false'}
              onClick={() => setMode('register')}
              className="af-tab-btn min-h-[44px] rounded-xl text-sm font-extrabold whitespace-nowrap"
            >
              <span>Crear Cuenta</span>
            </button>
          </div>

          {mode === 'login' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onLogin(loginIdentifier, loginPass);
              }}
              className="flex flex-col gap-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1.5">
                  Usuario o correo electrónico
                </label>
                <input
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Ej: Saiyajin99 o tu@correo.com"
                  className="af-input w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1.5">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className="af-input w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>
              <button
                type="submit"
                className="af-crimson-btn af-cta-sheen min-h-[50px] w-full rounded-xl font-black text-sm text-white tracking-wide"
              >
                <span>⚡ Entrar al Dojo</span>
              </button>
              <p className="text-xs text-[#94A3B8] text-center">
                Tus rutinas, récords personales y evolución se guardan automáticamente en este dispositivo.
              </p>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRegister(regUser, regEmail, regPass);
              }}
              className="flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#94A3B8] mb-1.5">
                    Nombre de usuario único
                  </label>
                  <input
                    value={regUser}
                    onChange={(e) => setRegUser(e.target.value)}
                    placeholder="Tu alias guerrero"
                    className="af-input w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#94A3B8] mb-1.5">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={regPass}
                    onChange={(e) => setRegPass(e.target.value)}
                    placeholder="Mín. 3 caracteres"
                    className="af-input w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#94A3B8] mb-1.5">
                  Correo electrónico (opcional — puedes agregarlo luego en Mi usuario)
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Opcional: ejemplo@gmail.com"
                  className="af-input w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>

              <div className="rounded-xl bg-[#0D121D] border border-[#E62129]/45 p-4 flex items-center gap-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                <div className="w-12 h-12 rounded-full bg-[#131926] border border-[#FACC15]/55 flex items-center justify-center text-2xl shrink-0 shadow-[0_0_16px_rgba(250,204,21,0.18)]">
                  🎲
                </div>
                <div>
                  <div className="text-sm font-extrabold text-[#F8FAFC]">
                    Asignación Automática de Guerrero
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                    El sistema asignará tu personaje automáticamente al crear la cuenta (Nivel 1 · 0 XP). Los nombres de usuario son únicos y puedes vincular tu correo ahora o después en Mi usuario.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="af-crimson-btn af-cta-sheen min-h-[50px] w-full rounded-xl font-black text-sm text-white tracking-wide"
              >
                <span>🚀 Crear Cuenta y Descubrir Mi Guerrero</span>
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
