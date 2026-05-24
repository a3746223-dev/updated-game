import GardenGame from '@/components/game/GardenGame'
import { Flame } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#020402] flex flex-col items-center justify-center font-body overflow-hidden">
      <div className="w-full h-full max-w-[1600px] flex flex-col p-2 md:p-6 gap-2 md:gap-4">
        <header className="flex flex-row items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-yellow-600 rounded-xl flex items-center justify-center shadow-lg shadow-yellow-600/20 -rotate-3 border border-white/10 shrink-0">
               <Flame className="text-black w-6 h-6 md:w-8 md:h-8" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl md:text-3xl font-black text-white tracking-tight leading-none uppercase">Ancient Long</h1>
              <p className="text-yellow-500 font-bold uppercase tracking-[0.2em] text-[8px] md:text-[10px] opacity-70">Celestial Guardian</p>
            </div>
          </div>
          
          <div className="hidden sm:flex gap-4 bg-black/40 backdrop-blur-sm px-4 py-2 rounded-2xl border border-yellow-600/10 items-center">
            <div className="text-right border-r border-white/5 pr-4">
              <span className="block text-[8px] font-black uppercase tracking-widest text-zinc-500">Human Realm</span>
              <span className="text-[10px] font-bold text-red-500 whitespace-nowrap">Easy Path</span>
            </div>
            <div className="text-left">
              <span className="block text-[8px] font-black uppercase tracking-widest text-zinc-500">Perspective</span>
              <span className="text-[10px] font-bold text-yellow-600 whitespace-nowrap">3D Depth</span>
            </div>
          </div>
        </header>

        <section className="flex-1 min-h-0 relative rounded-2xl md:rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/5">
          <GardenGame />
        </section>

        <footer className="flex flex-row justify-between items-center text-zinc-600 text-[8px] py-1 px-2 uppercase tracking-[0.3em] gap-2">
          <p className="truncate opacity-50">© 2024 Forbidden Garden • Legend Awakes</p>
          <div className="flex gap-4 shrink-0">
            <span className="text-yellow-900/50">Guiding the Spirit</span>
          </div>
        </footer>
      </div>
    </main>
  )
}
