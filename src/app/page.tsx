import GardenGame from '@/components/game/GardenGame'
import { Flame } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#050a05] p-4 md:p-8 flex flex-col items-center justify-center font-body">
      <div className="max-w-7xl w-full flex flex-col gap-6">
        <header className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-yellow-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-yellow-600/40 -rotate-6 border-2 border-white/10">
               <Flame className="text-black w-9 h-9" />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter">ANCIENT LONG</h1>
              <p className="text-yellow-500 font-bold uppercase tracking-[0.4em] text-[10px] opacity-80">Dynastic Guardian Simulator</p>
            </div>
          </div>
          <div className="flex gap-8 bg-black/60 backdrop-blur-md px-8 py-4 rounded-3xl border border-yellow-600/20 shadow-xl">
            <div className="text-center">
              <span className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">Human Strategy</span>
              <span className="text-sm font-bold text-red-500">Fearful Retreat</span>
            </div>
            <div className="text-center border-l border-white/10 pl-8">
              <span className="block text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">3D Realm</span>
              <span className="text-sm font-bold text-yellow-600">Depth Perception</span>
            </div>
          </div>
        </header>

        <section className="aspect-video md:aspect-[21/9] w-full min-h-[600px] shadow-[0_0_100px_rgba(0,0,0,1)]">
          <GardenGame />
        </section>

        <footer className="flex flex-col md:flex-row justify-between items-center text-zinc-600 text-[9px] py-8 border-t border-white/5 uppercase tracking-[0.5em] gap-4">
          <p>© 2024 Forbidden Garden Realms • The Dragon Awakes</p>
          <div className="flex gap-4">
            <span className="text-yellow-900">Avoid the Stone Sentinels</span>
            <span className="text-yellow-900">Harvest the Mortal Essence</span>
          </div>
        </footer>
      </div>
    </main>
  )
}
