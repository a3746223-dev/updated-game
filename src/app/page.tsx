import GardenGame from '@/components/game/GardenGame'
import { Bird } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#ECF7EE] p-4 md:p-8 flex flex-col items-center justify-center font-body">
      <div className="max-w-6xl w-full flex flex-col gap-6">
        <header className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
               <Bird className="text-white w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-black text-primary tracking-tight">Winged Snake Escape</h1>
              <p className="text-muted-foreground font-medium">Glide through the garden and hunt for mice</p>
            </div>
          </div>
          <div className="flex gap-8 bg-white/50 px-6 py-3 rounded-2xl border border-primary/10">
            <div className="text-center">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Controls</span>
              <span className="text-sm font-bold text-primary">Mouse Position</span>
            </div>
            <div className="text-center border-l border-primary/10 pl-8">
              <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Avoid</span>
              <span className="text-sm font-bold text-destructive">Rocks & Walls</span>
            </div>
          </div>
        </header>

        <section className="aspect-video md:aspect-[21/9] w-full min-h-[500px]">
          <GardenGame />
        </section>

        <footer className="text-center text-muted-foreground/60 text-sm py-4 border-t border-primary/5">
          <p>© 2024 Winged Snake Escape • Built for Adventure</p>
        </footer>
      </div>
    </main>
  )
}
