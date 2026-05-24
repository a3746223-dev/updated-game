"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull, Flame, User } from "lucide-react"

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
const PERSPECTIVE = 800
const CAMERA_HEIGHT = 250
const GROUND_Y = 0

// Difficulty and Smoothness constants
const DRAGON_SPEED = 0.12 // Faster response for better feel
const HUMAN_BASE_SPEED = 0.8 // Slower for "Easy" mode
const HUMAN_FLEE_SPEED = 2.2 // Slower for "Easy" mode
const FLEE_DISTANCE = 150 // Shorter flee trigger for "Easy" mode
const SEGMENT_DISTANCE = 14
const SNAKE_LENGTH_START = 12
const ROCK_COUNT = 8 // Fewer rocks for "Easy" mode
const HUMAN_COUNT = 3 // More humans to ensure they are always visible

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

  // Map 3D coordinates to 2D screen coordinates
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
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 20 + Math.random() * 30,
        color: ['#334155', '#1e293b', '#0f172a'][Math.floor(Math.random() * 3)]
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
  }, [])

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth
        canvasRef.current.height = containerRef.current.clientHeight
        initGame()
      }
    }
    window.addEventListener('resize', handleResize)
    handleResize()
    return () => window.removeEventListener('resize', handleResize)
  }, [initGame])

  const drawChineseDragon = (ctx: CanvasRenderingContext2D, snake: Point[], width: number, height: number) => {
    // Draw body segments from tail to head for proper depth
    for (let i = snake.length - 1; i >= 0; i--) {
      const segment = snake[i]
      const { x, y, scale } = project(segment.x, segment.y, segment.z, width, height)
      const size = (35 - i * 1.2) * scale
      if (size < 2) continue

      ctx.save()
      ctx.translate(x, y)

      // Segment Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.beginPath()
      ctx.ellipse(0, 10 * scale, size, size * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Dragon Scale Body
      const hue = 142 + Math.sin(i * 0.4 + Date.now() * 0.005) * 15
      ctx.fillStyle = `hsl(${hue}, 80%, ${45 - i}%)`
      ctx.shadowBlur = 10 * scale
      ctx.shadowColor = `hsla(${hue}, 80%, 50%, 0.4)`
      
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      ctx.fill()

      // Gold Mane / Spikes (More professional detail)
      if (i % 2 === 0) {
        ctx.strokeStyle = '#eab308'
        ctx.lineWidth = 3 * scale
        ctx.beginPath()
        ctx.moveTo(-size, 0)
        ctx.lineTo(-size * 1.4, -size * 0.6)
        ctx.moveTo(size, 0)
        ctx.lineTo(size * 1.4, -size * 0.6)
        ctx.stroke()
      }

      ctx.restore()

      // Head Details
      if (i === 0) {
        const next = snake[1]
        const p1 = project(segment.x, segment.y, segment.z, width, height)
        const p2 = project(next.x, next.y, next.z, width, height)
        const angle = Math.atan2(p1.y - p2.y, p1.x - p2.x)

        ctx.save()
        ctx.translate(p1.x, p1.y)
        ctx.rotate(angle)

        // Snout
        ctx.fillStyle = '#064e3b'
        ctx.beginPath()
        ctx.ellipse(18 * scale, 0, 30 * scale, 22 * scale, 0, 0, Math.PI * 2)
        ctx.fill()

        // Gold Horns
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 4 * scale
        ctx.beginPath()
        ctx.moveTo(0, -10 * scale)
        ctx.quadraticCurveTo(-20 * scale, -30 * scale, -40 * scale, -25 * scale)
        ctx.moveTo(0, 10 * scale)
        ctx.quadraticCurveTo(-20 * scale, 30 * scale, -40 * scale, 25 * scale)
        ctx.stroke()

        // Whiskers
        ctx.strokeStyle = '#fde047'
        ctx.lineWidth = 2 * scale
        ctx.beginPath()
        ctx.moveTo(15 * scale, -12 * scale)
        ctx.bezierCurveTo(50 * scale, -40 * scale, 70 * scale, -20 * scale, 90 * scale, -50 * scale)
        ctx.moveTo(15 * scale, 12 * scale)
        ctx.bezierCurveTo(50 * scale, 40 * scale, 70 * scale, 20 * scale, 90 * scale, 50 * scale)
        ctx.stroke()

        // Glowing Eyes
        ctx.shadowBlur = 25 * scale
        ctx.shadowColor = '#fbbf24'
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(15 * scale, -10 * scale, 6 * scale, 0, Math.PI * 2)
        ctx.arc(15 * scale, 10 * scale, 6 * scale, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }
    }
  }

  const drawHuman = (ctx: CanvasRenderingContext2D, human: HumanState, width: number, height: number) => {
    const { x, y, scale } = project(human.x, human.y, human.z, width, height)
    const s = 18 * scale
    
    ctx.save()
    ctx.translate(x, y)
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.beginPath()
    ctx.ellipse(0, s * 0.8, s * 0.8, s * 0.4, 0, 0, Math.PI * 2)
    ctx.fill()

    // Animation values
    const legSwing = Math.sin(human.animationFrame * 0.15) * s * 0.5
    const armSwing = Math.sin(human.animationFrame * 0.15 + Math.PI) * s * 0.4

    // Rotation based on angle
    ctx.rotate(human.angle + Math.PI / 2)

    // Clothes (Shirt)
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.9, s * 0.6, 0, 0, Math.PI * 2)
    ctx.fill()

    // Arms
    ctx.fillStyle = '#fecaca'
    ctx.fillRect(-s * 0.8, armSwing - s * 0.1, s * 0.3, s * 0.6)
    ctx.fillRect(s * 0.5, -armSwing - s * 0.1, s * 0.3, s * 0.6)

    // Head
    ctx.fillStyle = '#fecaca'
    ctx.beginPath()
    ctx.arc(0, -s * 0.2, s * 0.5, 0, Math.PI * 2)
    ctx.fill()

    // Hair
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(0, -s * 0.3, s * 0.45, Math.PI, 0)
    ctx.fill()

    // Indicator if fleeing
    if (human.isFleeing) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'
        ctx.lineWidth = 2
        ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.arc(0, 0, s * 2.5, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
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
      ctx.ellipse(x, y + r * 0.5, r * 1.2, r * 0.6, 0, 0, Math.PI * 2)
      ctx.fill()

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
    if (gameState.isGameOver) return
    const deltaTime = time - lastTimeRef.current
    lastTimeRef.current = time

    setGameState(prev => {
      const newSnake = [...prev.snake]
      const head = newSnake[0]
      const target = mousePosRef.current

      // 1. Smooth Dragon Movement
      const dx = target.x - head.x
      const dy = target.y - head.y
      const dist = Math.hypot(dx, dy)
      
      if (dist > 2) {
        head.x += dx * DRAGON_SPEED
        head.y += dy * DRAGON_SPEED
      }

      // 2. Snake Segments (Follow with heavy interpolation)
      for (let i = 1; i < newSnake.length; i++) {
        const cur = newSnake[i]
        const parent = newSnake[i - 1]
        const dxi = parent.x - cur.x
        const dyi = parent.y - cur.y
        const dzi = parent.z - cur.z
        const disti = Math.hypot(dxi, dyi, dzi)
        
        if (disti > SEGMENT_DISTANCE) {
          const ratio = SEGMENT_DISTANCE / disti
          cur.x = parent.x - dxi * ratio
          cur.y = parent.y - dyi * ratio
          cur.z = parent.z - dzi * ratio
        }
      }

      // 3. Human AI (Always visible targets)
      const newHumans = prev.humans.map(h => {
        const dh = { ...h }
        const distToDragon = Math.hypot(head.x - h.x, head.y - h.y)
        
        dh.animationFrame += 1

        if (distToDragon < FLEE_DISTANCE) {
          dh.isFleeing = true
          const fdx = h.x - head.x
          const fdy = h.y - head.y
          dh.angle = Math.atan2(fdy, fdx)
          dh.x += Math.cos(dh.angle) * HUMAN_FLEE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_FLEE_SPEED
        } else {
          dh.isFleeing = false
          // Wander logic
          if (!dh.targetX || Math.hypot(dh.x - dh.targetX, dh.y - dh.targetY!) < 20) {
            dh.targetX = Math.random() * canvasRef.current!.width
            dh.targetY = Math.random() * canvasRef.current!.height
          }
          const wangle = Math.atan2(dh.targetY! - dh.y, dh.targetX - dh.x)
          // Smoothly rotate towards movement
          dh.angle += (wangle - dh.angle) * 0.1
          dh.x += Math.cos(dh.angle) * HUMAN_BASE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_BASE_SPEED
        }
        
        // Soft Boundaries
        if (dh.x < 0) dh.x = canvasRef.current!.width
        if (dh.x > canvasRef.current!.width) dh.x = 0
        if (dh.y < 0) dh.y = canvasRef.current!.height
        if (dh.y > canvasRef.current!.height) dh.y = 0
        
        return dh
      })

      // 4. Collision
      const headX = head.x
      const headY = head.y
      
      // Eat Humans (Generous hitbox for "Easy" mode)
      const aliveHumans = newHumans.filter(h => {
        const d = Math.hypot(headX - h.x, headY - h.y)
        if (d < 50) {
            prev.score += 1
            const last = newSnake[newSnake.length-1]
            newSnake.push({...last, z: last.z + SEGMENT_DISTANCE})
            return false
        }
        return true
      })

      while (aliveHumans.length < HUMAN_COUNT) {
        aliveHumans.push(spawnHuman(canvasRef.current!.width, canvasRef.current!.height))
      }

      // Hit Rocks (Generous hitboxes)
      for (const rock of prev.rocks) {
        if (Math.hypot(headX - rock.x, headY - rock.y) < rock.radius * 0.7) {
          return { ...prev, isGameOver: true }
        }
      }

      return { ...prev, snake: newSnake, humans: aliveHumans }
    })

    requestAnimationFrame(update)
  }, [gameState.isGameOver])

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
    ctx.fillStyle = '#051205'
    ctx.fillRect(0, 0, w, h)

    // Garden Floor (3D Gradient)
    const grad = ctx.createLinearGradient(0, h/2, 0, h)
    grad.addColorStop(0, '#064e3b')
    grad.addColorStop(1, '#022c22')
    ctx.fillStyle = grad
    ctx.fillRect(0, h/3, w, h)

    // Perspective Lines
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    for (let i = -10; i < 30; i++) {
        const x = (i / 20) * w
        const p1 = project(x, 0, 0, w, h)
        const p2 = project(x, h, 2000, w, h)
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
    }

    drawRocks(ctx, gameState.rocks, w, h)
    gameState.humans.forEach(human => drawHuman(ctx, human, w, h))
    drawChineseDragon(ctx, gameState.snake, w, h)
  }, [gameState])

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-black rounded-xl shadow-2xl border-4 border-yellow-600/50 group">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-6 bg-black/80 backdrop-blur-md px-8 py-3 rounded-2xl border border-yellow-600/30 shadow-2xl transition-all group-hover:scale-105">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-400 animate-pulse" />
          <span className="text-2xl font-black text-white tracking-wider">HARVEST: {gameState.score}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="game-canvas w-full h-full block cursor-none"
      />

      <div className="absolute bottom-4 left-4 text-white/40 text-[10px] uppercase font-bold tracking-widest pointer-events-none">
        Move mouse to guide the ancient Long
      </div>

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/95 backdrop-blur-xl animate-in fade-in duration-700">
          <div className="bg-zinc-950 border-2 border-yellow-600/40 p-12 rounded-[3rem] text-center max-w-sm w-full mx-4 shadow-[0_0_120px_rgba(234,179,8,0.15)]">
            <div className="w-28 h-28 bg-red-950/30 rounded-full flex items-center justify-center mx-auto mb-10 border-2 border-red-600/20">
              <Skull className="w-14 h-14 text-red-500" />
            </div>
            <h2 className="text-5xl font-black text-white mb-4 tracking-tighter uppercase italic">Legend Fallen</h2>
            <p className="text-zinc-500 mb-10 font-medium leading-relaxed">The celestial spirit returns to the stars.</p>
            
            <div className="bg-black/60 p-8 rounded-3xl mb-12 flex justify-between items-center border border-white/5">
              <span className="text-xs font-black uppercase tracking-[0.3em] text-zinc-600">Harvest</span>
              <span className="text-5xl font-black text-yellow-500">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              size="lg" 
              className="w-full h-20 rounded-2xl text-2xl font-black gap-4 bg-yellow-600 hover:bg-yellow-500 text-black shadow-xl shadow-yellow-600/20 active:scale-95 transition-all"
            >
              <RefreshCcw className="w-7 h-7" />
              REBORN
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
