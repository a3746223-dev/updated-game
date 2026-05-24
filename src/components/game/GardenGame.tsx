"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull, Flame, Target } from "lucide-react"

interface Point {
  x: number
  y: number
  z: number 
}

interface Rock {
  x: number
  y: number
  radius: number
  color: string
}

interface HumanState extends Point {
  targetX?: number
  targetY?: number
  isFleeing: boolean
  animationFrame: number
  angle: number
}

interface GameState {
  snake: Point[]
  humans: HumanState[]
  rocks: Rock[]
  score: number
  isGameOver: boolean
}

// 3D Perspective constants
const PERSPECTIVE = 600
const CAMERA_HEIGHT = 150

// Difficulty and Smoothness constants
const DRAGON_HEAD_SMOOTHING = 0.25 // Faster response
const SEGMENT_SMOOTHING = 0.4 // Smoother trailing
const HUMAN_BASE_SPEED = 0.5
const HUMAN_FLEE_SPEED = 1.5
const FLEE_DISTANCE = 250
const SEGMENT_DISTANCE = 12
const SNAKE_LENGTH_START = 15
const ROCK_COUNT = 6 // Fewer rocks for easier navigation
const HUMAN_COUNT = 6

export default function GardenGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [gameState, setGameState] = useState<GameState>({
    snake: [],
    humans: [],
    rocks: [],
    score: 0,
    isGameOver: false,
  })
  const mousePosRef = useRef<{ x: number, y: number }>({ x: 0, y: 0 })
  const lastTimeRef = useRef<number>(0)
  const [hasStarted, setHasStarted] = useState(false)

  const project = (x: number, y: number, z: number, width: number, height: number) => {
    const scale = PERSPECTIVE / (PERSPECTIVE + z)
    return {
      x: width / 2 + (x - width / 2) * scale,
      y: height / 2 + (y - CAMERA_HEIGHT) * scale + (CAMERA_HEIGHT),
      scale
    }
  }

  const spawnRocks = (width: number, height: number): Rock[] => {
    const newRocks: Rock[] = []
    for (let i = 0; i < ROCK_COUNT; i++) {
      newRocks.push({
        x: 100 + Math.random() * (width - 200),
        y: 100 + Math.random() * (height - 200),
        radius: 40 + Math.random() * 40,
        color: ['#1e293b', '#0f172a', '#1a2e35'][Math.floor(Math.random() * 3)]
      })
    }
    return newRocks
  }

  const spawnHuman = (width: number, height: number): HumanState => {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      z: 0,
      isFleeing: false,
      animationFrame: Math.random() * 100,
      angle: Math.random() * Math.PI * 2
    }
  }

  const initGame = useCallback(() => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const w = canvas.width
    const h = canvas.height
    
    const initialHead = { x: w / 2, y: h / 2, z: 0 }
    const initialSnake: Point[] = []
    for (let i = 0; i < SNAKE_LENGTH_START; i++) {
      initialSnake.push({ ...initialHead, z: i * SEGMENT_DISTANCE })
    }
    
    const rocks = spawnRocks(w, h)
    const initialHumans = []
    for (let i = 0; i < HUMAN_COUNT; i++) {
      initialHumans.push(spawnHuman(w, h))
    }

    setGameState({
      snake: initialSnake,
      humans: initialHumans,
      rocks,
      score: 0,
      isGameOver: false,
    })
    
    mousePosRef.current = { x: w / 2, y: h / 2 }
    setHasStarted(true)
  }, [])

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        const { clientWidth, clientHeight } = containerRef.current
        canvasRef.current.width = clientWidth
        canvasRef.current.height = clientHeight
        initGame()
      }
    }
    const observer = new ResizeObserver(handleResize)
    if (containerRef.current) observer.observe(containerRef.current)
    handleResize()
    return () => observer.disconnect()
  }, [initGame])

  const drawChineseDragon = (ctx: CanvasRenderingContext2D, snake: Point[], width: number, height: number) => {
    if (snake.length === 0) return

    // Draw Body Segments (Back to Front)
    for (let i = snake.length - 1; i >= 0; i--) {
      const segment = snake[i]
      const { x, y, scale } = project(segment.x, segment.y, segment.z, width, height)
      const size = (38 - i * 1.5) * scale
      if (size < 1) continue

      ctx.save()
      ctx.translate(x, y)

      // Segment Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.beginPath()
      ctx.ellipse(0, 10 * scale, size * 1.2, size * 0.4, 0, 0, Math.PI * 2)
      ctx.fill()

      // Dragon Body with Emerald Gradients
      const hue = 145 + Math.sin(i * 0.4 + Date.now() * 0.005) * 15
      const grad = ctx.createRadialGradient(-size * 0.2, -size * 0.2, 0, 0, 0, size)
      grad.addColorStop(0, `hsl(${hue}, 85%, 60%)`)
      grad.addColorStop(0.7, `hsl(${hue}, 90%, 35%)`)
      grad.addColorStop(1, `hsl(${hue}, 100%, 15%)`)
      
      ctx.fillStyle = grad
      ctx.shadowBlur = 10 * scale
      ctx.shadowColor = `hsla(${hue}, 100%, 50%, 0.3)`
      
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      ctx.fill()

      // Mane Spikes
      if (i % 2 === 0) {
        ctx.fillStyle = '#facc15'
        ctx.beginPath()
        ctx.moveTo(-size, 0)
        ctx.lineTo(-size * 1.5, -size * 0.5)
        ctx.lineTo(-size, -size * 0.2)
        ctx.fill()
      }

      ctx.restore()

      // Draw Head on top of segment 0
      if (i === 0) {
        const next = snake[1] || segment
        const angle = Math.atan2(segment.y - next.y, segment.x - next.x)

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle)

        // Head Shape
        ctx.fillStyle = '#064e3b'
        ctx.beginPath()
        ctx.ellipse(20 * scale, 0, 36 * scale, 28 * scale, 0, 0, Math.PI * 2)
        ctx.fill()

        // Gold Horns
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 5 * scale
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, -12 * scale)
        ctx.quadraticCurveTo(-25 * scale, -35 * scale, -50 * scale, -30 * scale)
        ctx.moveTo(0, 12 * scale)
        ctx.quadraticCurveTo(-25 * scale, 35 * scale, -50 * scale, 30 * scale)
        ctx.stroke()

        // Whiskers
        ctx.strokeStyle = '#fde047'
        ctx.lineWidth = 2 * scale
        ctx.beginPath()
        ctx.moveTo(18 * scale, -12 * scale)
        ctx.bezierCurveTo(50 * scale, -45 * scale, 70 * scale, -25 * scale, 100 * scale, -60 * scale)
        ctx.moveTo(18 * scale, 12 * scale)
        ctx.bezierCurveTo(50 * scale, 45 * scale, 70 * scale, 25 * scale, 100 * scale, 60 * scale)
        ctx.stroke()

        // Glowing Eyes
        ctx.shadowBlur = 20 * scale
        ctx.shadowColor = '#fbbf24'
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(18 * scale, -12 * scale, 7 * scale, 0, Math.PI * 2)
        ctx.arc(18 * scale, 12 * scale, 7 * scale, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }
    }
  }

  const drawHuman = (ctx: CanvasRenderingContext2D, human: HumanState, width: number, height: number) => {
    const { x, y, scale } = project(human.x, human.y, human.z, width, height)
    const s = 24 * scale
    
    ctx.save()
    ctx.translate(x, y)
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.beginPath()
    ctx.ellipse(0, s * 0.8, s * 1.2, s * 0.4, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.rotate(human.angle + Math.PI / 2)

    // Body (Shirt)
    ctx.fillStyle = '#475569'
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 1.1, s * 0.7, 0, 0, Math.PI * 2)
    ctx.fill()

    // Head
    ctx.fillStyle = '#fecaca'
    ctx.beginPath()
    ctx.arc(0, -s * 0.4, s * 0.6, 0, Math.PI * 2)
    ctx.fill()

    // Indicator if Fleeing
    if (human.isFleeing) {
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2 * scale
      ctx.beginPath()
      ctx.arc(0, 0, s * 2.5, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.restore()
  }

  const drawRocks = (ctx: CanvasRenderingContext2D, rocks: Rock[], width: number, height: number) => {
    rocks.forEach(rock => {
      const { x, y, scale } = project(rock.x, rock.y, 0, width, height)
      const r = rock.radius * scale
      if (r < 1) return

      // Rock Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.5, r * 1.3, r * 0.7, 0, 0, Math.PI * 2)
      ctx.fill()

      // Rock Body
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r)
      grad.addColorStop(0, rock.color)
      grad.addColorStop(1, '#020617')

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const update = useCallback((time: number) => {
    if (gameState.isGameOver || !hasStarted) return
    
    const deltaTime = time - lastTimeRef.current
    lastTimeRef.current = time

    setGameState(prev => {
      const newSnake = [...prev.snake]
      const head = { ...newSnake[0] }
      const target = mousePosRef.current

      // Smoother head movement
      head.x += (target.x - head.x) * DRAGON_HEAD_SMOOTHING
      head.y += (target.y - head.y) * DRAGON_HEAD_SMOOTHING
      newSnake[0] = head

      // Smoother segment trailing
      for (let i = 1; i < newSnake.length; i++) {
        const cur = { ...newSnake[i] }
        const parent = newSnake[i - 1]
        const dx = parent.x - cur.x
        const dy = parent.y - cur.y
        const dz = parent.z - cur.z
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        
        if (dist > SEGMENT_DISTANCE) {
          const t = (dist - SEGMENT_DISTANCE) / dist * SEGMENT_SMOOTHING
          cur.x += dx * t
          cur.y += dy * t
          cur.z += dz * t
          newSnake[i] = cur
        }
      }

      const canvasWidth = canvasRef.current?.width || 800
      const canvasHeight = canvasRef.current?.height || 600

      // Update Humans
      const newHumans = prev.humans.map(h => {
        const dh = { ...h }
        const distToDragon = Math.hypot(head.x - h.x, head.y - h.y)
        
        dh.animationFrame += 1

        if (distToDragon < FLEE_DISTANCE) {
          dh.isFleeing = true
          const targetAngle = Math.atan2(h.y - head.y, h.x - head.x)
          // Interpolate angle for smoothness
          const da = targetAngle - dh.angle
          dh.angle += Math.atan2(Math.sin(da), Math.cos(da)) * 0.1
          dh.x += Math.cos(dh.angle) * HUMAN_FLEE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_FLEE_SPEED
        } else {
          dh.isFleeing = false
          if (!dh.targetX || Math.hypot(dh.x - dh.targetX, dh.y - dh.targetY!) < 40) {
            dh.targetX = 50 + Math.random() * (canvasWidth - 100)
            dh.targetY = 50 + Math.random() * (canvasHeight - 100)
          }
          const wangle = Math.atan2(dh.targetY! - dh.y, dh.targetX - dh.x)
          const da = wangle - dh.angle
          dh.angle += Math.atan2(Math.sin(da), Math.cos(da)) * 0.03
          dh.x += Math.cos(dh.angle) * HUMAN_BASE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_BASE_SPEED
        }
        
        // Soft bounds clamping
        if (dh.x < 0) dh.x = 0
        if (dh.x > canvasWidth) dh.x = canvasWidth
        if (dh.y < 0) dh.y = 0
        if (dh.y > canvasHeight) dh.y = canvasHeight
        
        return dh
      })

      // Collision Check
      let newScore = prev.score
      const aliveHumans = newHumans.filter(h => {
        const d = Math.hypot(head.x - h.x, head.y - h.y)
        if (d < 60) {
            newScore += 1
            const last = newSnake[newSnake.length-1]
            newSnake.push({...last, z: last.z + SEGMENT_DISTANCE})
            return false
        }
        return true
      })

      // Ensure consistent count
      while (aliveHumans.length < HUMAN_COUNT) {
        aliveHumans.push(spawnHuman(canvasWidth, canvasHeight))
      }

      // Rock Collision (Game Over)
      for (const rock of prev.rocks) {
        const d = Math.hypot(head.x - rock.x, head.y - rock.y)
        if (d < rock.radius * 0.75) {
          return { ...prev, isGameOver: true }
        }
      }

      return { ...prev, score: newScore, snake: newSnake, humans: aliveHumans }
    })

    requestAnimationFrame(update)
  }, [gameState.isGameOver, hasStarted])

  useEffect(() => {
    if (!gameState.isGameOver) {
      const animId = requestAnimationFrame(update)
      return () => cancelAnimationFrame(animId)
    }
  }, [gameState.isGameOver, update])

  const onMouseMove = (e: React.MouseEvent) => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      mousePosRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      }
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height

    ctx.clearRect(0, 0, w, h)
    
    // Background
    const floorGrad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h))
    floorGrad.addColorStop(0, '#0a3a2e')
    floorGrad.addColorStop(1, '#010c08')
    ctx.fillStyle = floorGrad
    ctx.fillRect(0, 0, w, h)

    // Grid Perspective
    ctx.strokeStyle = 'rgba(255,255,255,0.02)'
    ctx.lineWidth = 1
    const gridSize = 80
    for (let i = -w; i < w * 2; i += gridSize) {
        const p1 = project(i, -h, 1500, w, h)
        const p2 = project(i, h * 2, -500, w, h)
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke()
    }
    for (let j = -h; j < h * 2; j += gridSize) {
        const p1 = project(-w, j, 1500, w, h)
        const p2 = project(w * 2, j, -500, w, h)
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke()
    }

    drawRocks(ctx, gameState.rocks, w, h)
    gameState.humans.forEach(human => drawHuman(ctx, human, w, h))
    drawChineseDragon(ctx, gameState.snake, w, h)

    // Custom Glowing Cursor
    const m = mousePosRef.current
    ctx.save()
    ctx.shadowBlur = 15
    ctx.shadowColor = 'rgba(234, 179, 8, 0.5)'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(m.x, m.y, 10, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

  }, [gameState])

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#020604] group overflow-hidden">
      {/* Score HUD */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-4 bg-black/60 backdrop-blur-xl px-6 py-2.5 rounded-2xl border border-yellow-600/30 shadow-2xl transition-all hover:scale-105 select-none">
        <Trophy className="w-5 h-5 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]" />
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-yellow-600/70 uppercase tracking-widest leading-none">Harvested Spirits</span>
          <span className="text-2xl font-black text-white tracking-tighter tabular-nums">{gameState.score}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="w-full h-full block cursor-none touch-none"
      />

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/20 text-[9px] uppercase font-black tracking-[0.4em] pointer-events-none whitespace-nowrap">
        Glide the Cursor to Command the Ancient One
      </div>

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/90 backdrop-blur-lg animate-in fade-in zoom-in duration-300 p-6">
          <div className="bg-zinc-950 border-2 border-yellow-600/40 p-10 md:p-14 rounded-[2.5rem] text-center max-w-sm w-full shadow-[0_0_100px_rgba(133,77,14,0.3)]">
            <div className="w-24 h-24 bg-red-950/20 rounded-full flex items-center justify-center mx-auto mb-10 border border-red-600/20 animate-pulse">
              <Skull className="w-12 h-12 text-red-500" />
            </div>
            <h2 className="text-5xl font-black text-white mb-3 tracking-tighter uppercase italic">Legend Ends</h2>
            <p className="text-zinc-500 mb-10 font-bold text-xs uppercase tracking-widest">The Celestial Spirit is Shattered</p>
            
            <div className="bg-black/60 p-8 rounded-3xl mb-12 flex flex-col items-center border border-white/5">
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-2">Final Harvest</span>
              <span className="text-6xl font-black text-yellow-500 drop-shadow-lg tabular-nums">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              className="w-full h-20 rounded-2xl text-2xl font-black gap-4 bg-yellow-600 hover:bg-yellow-500 text-black shadow-[0_10px_40px_rgba(202,138,4,0.3)] active:scale-95 transition-all uppercase tracking-tighter"
            >
              <RefreshCcw className="w-7 h-7" />
              Reawaken
            </Button>
          </div>
        </div>
      )}

      {/* Intro Overlay */}
      {!hasStarted && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none">
          <div className="flex flex-col items-center gap-4 animate-bounce">
            <Flame className="w-12 h-12 text-yellow-500 opacity-50" />
            <p className="text-white/40 font-black uppercase tracking-[0.5em] text-xs">Ready the Dragon</p>
          </div>
        </div>
      )}
    </div>
  )
}
