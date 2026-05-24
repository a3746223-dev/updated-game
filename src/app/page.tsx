import GardenGame from '@/components/game/GardenGame'
import { Flame } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#051507] p-4 md:p-8 flex flex-col items-center justify-center font-body">
      <div className="max-w-6xl w-full flex flex-col gap-6">
        <header className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center shadow-2xl shadow-primary/40 rotate-3 border-2 border-white/10">
               <Flame className="text-white w-9 h-9" />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter">Dragon Garden</h1>
              <p className="text-primary font-bold uppercase tracking-[0.3em] text-[10px] opacity-80">Apex Predator Simulator</p>
            </div>
          </div>
          <div className="flex gap-8 bg-black/40 backdrop-blur-md px-8 py-4 rounded-3xl border border-white/10">
            <div className="text-center">
              <span className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Mice Strategy</span>
              <span className="text-sm font-bold text-yellow-500">Flee to Rocks</span>
            </div>
            <div className="text-center border-l border-white/10 pl-8">
              <span className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Navigation</span>
              <span className="text-sm font-bold text-primary">Precise Flight</span>
            </div>
          </div>
        </header>

        <section className="aspect-video md:aspect-[21/9] w-full min-h-[550px]">
          <GardenGame />
        </section>

        <footer className="text-center text-zinc-600 text-xs py-6 border-t border-white/5 uppercase tracking-[0.4em]">
          <p>© 2024 Ancient Garden Realms • Forge Your Legend</p>
        </footer>
      </div>
    </main>
  )
}
