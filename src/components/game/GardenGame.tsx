"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull, Flame, User } from "lucide-react"

interface Point {
  x: number
  y: number
  z: number // Simulated depth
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
const CAMERA_HEIGHT = 300
const GROUND_Y = 0

const DRAGON_SPEED = 0.08
const HUMAN_BASE_SPEED = 1.5
const HUMAN_FLEE_SPEED = 4
const FLEE_DISTANCE = 200
const SEGMENT_DISTANCE = 18
const SNAKE_LENGTH_START = 15
const ROCK_COUNT = 12
const HUMAN_COUNT = 1 // One human at a time for focus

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
        radius: 30 + Math.random() * 40,
        color: ['#4b5563', '#374151', '#1f2937'][Math.floor(Math.random() * 3)]
      })
    }
    return newRocks
  }

  const spawnHuman = (width: number, height: number, rocks: Rock[]): HumanState => {
    const sourceRock = rocks[Math.floor(Math.random() * rocks.length)]
    return {
      x: sourceRock.x + (Math.random() - 0.5) * 40,
      y: sourceRock.y + (Math.random() - 0.5) * 40,
      z: 0,
      isFleeing: false,
      animationFrame: 0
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
    setGameState({
      snake: initialSnake,
      humans: [spawnHuman(w, h, rocks)],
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
      const size = (30 - i * 0.8) * scale
      if (size < 2) continue

      ctx.save()
      ctx.translate(x, y)

      // Dragon Scale Body
      const hue = 142 + Math.sin(i * 0.5) * 20
      ctx.fillStyle = `hsl(${hue}, 80%, ${40 - i}%)`
      ctx.shadowBlur = 15 * scale
      ctx.shadowColor = `hsla(${hue}, 80%, 50%, 0.5)`
      
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      ctx.fill()

      // Mane / Hair (Red/Gold)
      if (i < 8) {
        ctx.fillStyle = '#b91c1c'
        for (let a = 0; a < 8; a++) {
            const angle = (a / 8) * Math.PI * 2
            ctx.beginPath()
            ctx.moveTo(Math.cos(angle) * size, Math.sin(angle) * size)
            ctx.lineTo(Math.cos(angle) * size * 1.5, Math.sin(angle) * size * 1.5)
            ctx.stroke()
        }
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
        ctx.ellipse(15 * scale, 0, 25 * scale, 18 * scale, 0, 0, Math.PI * 2)
        ctx.fill()

        // Whiskers
        ctx.strokeStyle = '#fde047'
        ctx.lineWidth = 2 * scale
        ctx.beginPath()
        ctx.moveTo(10 * scale, -10 * scale)
        ctx.bezierCurveTo(40 * scale, -30 * scale, 60 * scale, -10 * scale, 80 * scale, -40 * scale)
        ctx.moveTo(10 * scale, 10 * scale)
        ctx.bezierCurveTo(40 * scale, 30 * scale, 60 * scale, 10 * scale, 80 * scale, 40 * scale)
        ctx.stroke()

        // Glowing Eyes
        ctx.shadowBlur = 20 * scale
        ctx.shadowColor = '#f59e0b'
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(12 * scale, -8 * scale, 5 * scale, 0, Math.PI * 2)
        ctx.arc(12 * scale, 8 * scale, 5 * scale, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }
    }
  }

  const drawHuman = (ctx: CanvasRenderingContext2D, human: HumanState, width: number, height: number) => {
    const { x, y, scale } = project(human.x, human.y, human.z, width, height)
    const s = 15 * scale
    
    ctx.save()
    ctx.translate(x, y)
    
    // Simple top-down human model
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.beginPath()
    ctx.ellipse(0, s, s, s/2, 0, 0, Math.PI * 2)
    ctx.fill()

    // Arms/Legs movement based on animationFrame
    const swing = Math.sin(human.animationFrame * 0.2) * (human.isFleeing ? 15 : 5) * scale

    // Clothes
    ctx.fillStyle = '#3b82f6' // Blue shirt
    ctx.beginPath()
    ctx.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2)
    ctx.fill()

    // Head
    ctx.fillStyle = '#fecaca' // Skin tone
    ctx.beginPath()
    ctx.arc(0, -s * 0.2, s * 0.5, 0, Math.PI * 2)
    ctx.fill()

    // Hair
    ctx.fillStyle = '#451a03'
    ctx.beginPath()
    ctx.arc(0, -s * 0.3, s * 0.45, Math.PI, 0)
    ctx.fill()

    // Fleeing indicator
    if (human.isFleeing) {
        ctx.strokeStyle = '#ef4444'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 0, s * 2, 0, Math.PI * 2)
        ctx.stroke()
    }

    ctx.restore()
  }

  const drawRocks = (ctx: CanvasRenderingContext2D, rocks: Rock[], width: number, height: number) => {
    rocks.forEach(rock => {
      const { x, y, scale } = project(rock.x, rock.y, 0, width, height)
      const r = rock.radius * scale
      if (r < 1) return

      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r)
      grad.addColorStop(0, rock.color)
      grad.addColorStop(1, '#111827')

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

      // 1. Dragon Movement
      const dx = target.x - head.x
      const dy = target.y - head.y
      const dist = Math.hypot(dx, dy)
      
      if (dist > 5) {
        head.x += dx * DRAGON_SPEED
        head.y += dy * DRAGON_SPEED
      }

      // 2. Snake Segments (Follow)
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

      // 3. Human AI
      const newHumans = prev.humans.map(h => {
        const dh = { ...h }
        const distToDragon = Math.hypot(head.x - h.x, head.y - h.y)
        
        dh.animationFrame++

        if (distToDragon < FLEE_DISTANCE) {
          dh.isFleeing = true
          const fdx = h.x - head.x
          const fdy = h.y - head.y
          const fangle = Math.atan2(fdy, fdx)
          dh.x += Math.cos(fangle) * HUMAN_FLEE_SPEED
          dh.y += Math.sin(fangle) * HUMAN_FLEE_SPEED
        } else {
          dh.isFleeing = false
          if (!dh.targetX || Math.hypot(dh.x - dh.targetX, dh.y - dh.targetY!) < 10) {
            dh.targetX = Math.random() * canvasRef.current!.width
            dh.targetY = Math.random() * canvasRef.current!.height
          }
          const wangle = Math.atan2(dh.targetY! - dh.y, dh.targetX - dh.x)
          dh.x += Math.cos(wangle) * HUMAN_BASE_SPEED
          dh.y += Math.sin(wangle) * HUMAN_BASE_SPEED
        }
        
        // Boundaries
        dh.x = Math.max(0, Math.min(canvasRef.current!.width, dh.x))
        dh.y = Math.max(0, Math.min(canvasRef.current!.height, dh.y))
        return dh
      })

      // 4. Collision
      const headX = head.x
      const headY = head.y
      
      // Eat Humans
      const aliveHumans = newHumans.filter(h => {
        const d = Math.hypot(headX - h.x, headY - h.y)
        if (d < 40) {
            prev.score += 1
            // Grow
            const last = newSnake[newSnake.length-1]
            newSnake.push({...last, z: last.z + SEGMENT_DISTANCE})
            return false
        }
        return true
      })

      if (aliveHumans.length < HUMAN_COUNT) {
        aliveHumans.push(spawnHuman(canvasRef.current!.width, canvasRef.current!.height, prev.rocks))
      }

      // Hit Rocks
      for (const rock of prev.rocks) {
        if (Math.hypot(headX - rock.x, headY - rock.y) < rock.radius + 10) {
          return { ...prev, isGameOver: true }
        }
      }

      // Walls
      if (headX < -50 || headX > canvasRef.current!.width + 50 || headY < -50 || headY > canvasRef.current!.height + 50) {
         return { ...prev, isGameOver: true }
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
    
    // 3D Ground
    const grad = ctx.createLinearGradient(0, h/2, 0, h)
    grad.addColorStop(0, '#064e3b')
    grad.addColorStop(1, '#022c22')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Grid lines for perspective
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 1
    for (let i = 0; i < 20; i++) {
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
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-black rounded-xl shadow-2xl border-4 border-yellow-600/50">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-6 bg-black/80 backdrop-blur-md px-8 py-3 rounded-2xl border border-yellow-600/30 shadow-2xl">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <span className="text-2xl font-black text-white tracking-wider">HARVEST: {gameState.score}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="game-canvas w-full h-full block cursor-none"
      />

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-500">
          <div className="bg-zinc-900 border-2 border-yellow-600/50 p-10 rounded-[2.5rem] text-center max-w-sm w-full mx-4 shadow-[0_0_100px_rgba(234,179,8,0.2)]">
            <div className="w-24 h-24 bg-red-900/40 rounded-full flex items-center justify-center mx-auto mb-8 border border-red-500/30">
              <Skull className="w-12 h-12 text-red-500" />
            </div>
            <h2 className="text-4xl font-black text-white mb-3 tracking-tighter uppercase italic">Legend Fallen</h2>
            <p className="text-zinc-400 mb-8 font-medium">The mortal realm reclaimed its territory.</p>
            
            <div className="bg-black/40 p-6 rounded-3xl mb-10 flex justify-between items-center border border-white/5">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Souls Collected</span>
              <span className="text-4xl font-black text-yellow-500">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              size="lg" 
              className="w-full h-16 rounded-2xl text-xl font-bold gap-3 bg-yellow-600 hover:bg-yellow-500 text-black transition-all"
            >
              <RefreshCcw className="w-6 h-6" />
              REINCARNATE
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
