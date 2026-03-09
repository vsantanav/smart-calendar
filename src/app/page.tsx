"use client";

import { useState, useEffect } from "react";
import * as chrono from "chrono-node";
import { format } from "date-fns";
import { es as esLocale } from "date-fns/locale";
import { Calendar, Clock, ArrowRight, Sparkles, LogOut, CheckCircle2 } from "lucide-react";
import { signIn, signOut, useSession } from "next-auth/react";

export default function SmartCalendar() {
  const { data: session, status } = useSession();
  const [input, setInput] = useState("");
  const [parsedItems, setParsedItems] = useState<chrono.ParsedResult[]>([]);
  const [loadingEventIndex, setLoadingEventIndex] = useState<number | null>(null);
  const [successEventIndex, setSuccessEventIndex] = useState<number | null>(null);

  useEffect(() => {
    if (input.trim()) {
      const results = chrono.es.parse(input);
      setParsedItems(results);
    } else {
      setParsedItems([]);
    }
  }, [input]);

  const handleAddEvent = async (item: chrono.ParsedResult, idx: number, title: string) => {
    if (!session) {
      // Pedimos login explícitamente y requerimos los scopes de Google Calendar
      signIn("google");
      return;
    }

    setLoadingEventIndex(idx);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          start: item.start.date().toISOString(),
          end: item.end ? item.end.date().toISOString() : null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessEventIndex(idx);
        setTimeout(() => setSuccessEventIndex(null), 3000);
      } else {
        alert("Error al guardar: " + (data.error || "Asegúrate de haber dado los permisos."));
      }
    } catch (e) {
      alert("Hubo un error de conexión.");
    } finally {
      setLoadingEventIndex(null);
    }
  };

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-6 sm:p-24 relative overflow-hidden">
      {/* Background glowing blobs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Auth UI */}
      <div className="absolute top-6 right-6 sm:top-10 sm:right-10 z-20">
        {status === "loading" ? (
          <div className="h-10 w-32 bg-neutral-800 animate-pulse rounded-full"></div>
        ) : session ? (
          <div className="flex items-center gap-3 bg-neutral-900 border border-neutral-800 rounded-full pl-2 pr-4 py-1.5 shadow-xl transition-all">
            <img src={session.user?.image || ""} alt="" className="w-8 h-8 rounded-full border border-neutral-700" />
            <span className="text-sm font-medium hidden sm:block text-neutral-300">
              {session.user?.name}
            </span>
            <button 
              onClick={() => signOut()} 
              title="Cerrar sesión"
              className="text-neutral-500 hover:text-white transition-colors ml-2"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button 
            onClick={() => signIn("google")} 
            className="flex flex-row items-center gap-2 bg-white text-black text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-neutral-200 transition-colors shadow-lg shadow-white/5 active:scale-95"
          >
            <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg" alt="Google Calendar" className="w-4 h-4" />
            Conectar Google
          </button>
        )}
      </div>

      <div className="z-10 w-full max-w-2xl text-center mb-12 mt-16 sm:mt-0">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-400">
          Calendario Inteligente
        </h1>
        <p className="text-neutral-400 text-lg">
          Escribe lo que tienes que hacer como si hablaras con un humano.
        </p>
      </div>

      <div className="z-10 w-full max-w-2xl relative">
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ej: Reunión de proyecto mañana a las 10am"
            className="relative w-full bg-neutral-900 border border-neutral-800 text-white rounded-2xl px-6 py-5 text-lg outline-none focus:ring-2 focus:ring-purple-500/50 shadow-2xl transition-all placeholder:text-neutral-600"
            autoFocus
          />
          <Sparkles className="absolute right-5 top-1/2 -translate-y-1/2 text-purple-400 w-6 h-6 animate-pulse" />
        </div>

        {/* Results area */}
        {parsedItems.length > 0 && (
          <div className="mt-8 space-y-4">
            <p className="text-sm font-medium text-neutral-400 uppercase tracking-widest pl-2">Eventos detectados</p>
            {parsedItems.map((item, idx) => {
              const start = item.start.date();
              const end = item.end ? item.end.date() : null;
              
              const titleMatch = input.replace(item.text, "").trim();
              const title = titleMatch.length > 0 ? titleMatch : "Evento sin título";

              return (
                <div key={idx} className="bg-neutral-900/80 backdrop-blur-md border border-neutral-800 rounded-xl p-6 shadow-xl relative overflow-hidden group hover:border-neutral-700 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex-1 overflow-hidden">
                      <h3 className="text-xl font-semibold text-white mb-3 truncate">
                        {title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                        <div className="flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-lg text-blue-300">
                          <Calendar className="w-4 h-4" />
                          <span className="capitalize">{format(start, "EEEE, d 'de' MMMM", { locale: esLocale })}</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-lg text-purple-300">
                          <Clock className="w-4 h-4" />
                          <span>{format(start, "h:mm a")}</span>
                          {end && (
                            <>
                              <ArrowRight className="w-3 h-3 mx-1 opacity-50" />
                              <span>{format(end, "h:mm a")}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => handleAddEvent(item, idx, title)}
                      disabled={loadingEventIndex === idx || successEventIndex === idx}
                      className={`shrink-0 font-semibold px-5 py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 min-w-[200px] h-12 text-sm sm:text-base
                        ${successEventIndex === idx 
                          ? 'bg-emerald-500 text-white hover:bg-emerald-400' 
                          : 'bg-white hover:bg-neutral-200 text-black shadow-white/5 border border-transparent'}
                      `}
                    >
                      {loadingEventIndex === idx ? (
                        <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                      ) : successEventIndex === idx ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                          Guardado
                        </>
                      ) : (
                        <>
                          <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg" alt="Google" className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                          Añadir a Google
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
