"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull, Flame } from "lucide-react"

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
const DRAGON_SPEED = 0.15 
const HUMAN_BASE_SPEED = 0.6
const HUMAN_FLEE_SPEED = 1.8
const FLEE_DISTANCE = 220
const SEGMENT_DISTANCE = 15
const SNAKE_LENGTH_START = 15
const ROCK_COUNT = 8
const HUMAN_COUNT = 5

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
        radius: 30 + Math.random() * 50,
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
    for (let i = snake.length - 1; i >= 0; i--) {
      const segment = snake[i]
      const { x, y, scale } = project(segment.x, segment.y, segment.z, width, height)
      const size = (40 - i * 1.6) * scale
      if (size < 1) continue

      ctx.save()
      ctx.translate(x, y)

      // Segment Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)'
      ctx.beginPath()
      ctx.ellipse(0, 15 * scale, size * 1.2, size * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Dragon Body
      const hue = 140 + Math.sin(i * 0.3 + Date.now() * 0.003) * 20
      const grad = ctx.createRadialGradient(-size*0.3, -size*0.3, 0, 0, 0, size)
      grad.addColorStop(0, `hsl(${hue}, 80%, 55%)`)
      grad.addColorStop(1, `hsl(${hue}, 90%, 30%)`)
      
      ctx.fillStyle = grad
      ctx.shadowBlur = 15 * scale
      ctx.shadowColor = `hsla(${hue}, 80%, 50%, 0.4)`
      
      ctx.beginPath()
      ctx.arc(0, 0, size, 0, Math.PI * 2)
      ctx.fill()

      // Mane / Spikes
      if (i % 2 === 0) {
        ctx.fillStyle = '#facc15'
        ctx.beginPath()
        ctx.moveTo(-size, 0)
        ctx.lineTo(-size * 1.4, -size * 0.4)
        ctx.lineTo(-size, -size * 0.2)
        ctx.fill()
      }

      ctx.restore()

      if (i === 0) {
        const next = snake[1] || segment
        const angle = Math.atan2(segment.y - next.y, segment.x - next.x)

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle)

        // Dragon Head
        ctx.fillStyle = '#064e3b'
        ctx.beginPath()
        ctx.ellipse(22 * scale, 0, 35 * scale, 26 * scale, 0, 0, Math.PI * 2)
        ctx.fill()

        // Gold Horns
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 6 * scale
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, -14 * scale)
        ctx.quadraticCurveTo(-30 * scale, -40 * scale, -55 * scale, -35 * scale)
        ctx.moveTo(0, 14 * scale)
        ctx.quadraticCurveTo(-30 * scale, 40 * scale, -55 * scale, 35 * scale)
        ctx.stroke()

        // Whiskers
        ctx.strokeStyle = '#fde047'
        ctx.lineWidth = 2 * scale
        ctx.beginPath()
        ctx.moveTo(20 * scale, -15 * scale)
        ctx.bezierCurveTo(60 * scale, -50 * scale, 80 * scale, -30 * scale, 110 * scale, -70 * scale)
        ctx.moveTo(20 * scale, 15 * scale)
        ctx.bezierCurveTo(60 * scale, 50 * scale, 80 * scale, 30 * scale, 110 * scale, 70 * scale)
        ctx.stroke()

        // Glowing Eyes
        ctx.shadowBlur = 35 * scale
        ctx.shadowColor = '#fbbf24'
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(20 * scale, -14 * scale, 8 * scale, 0, Math.PI * 2)
        ctx.arc(20 * scale, 14 * scale, 8 * scale, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }
    }
  }

  const drawHuman = (ctx: CanvasRenderingContext2D, human: HumanState, width: number, height: number) => {
    const { x, y, scale } = project(human.x, human.y, human.z, width, height)
    const s = 22 * scale
    
    ctx.save()
    ctx.translate(x, y)
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.beginPath()
    ctx.ellipse(0, s * 0.9, s * 1.1, s * 0.5, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.rotate(human.angle + Math.PI / 2)

    // Body (Shirt)
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 1.2, s * 0.8, 0, 0, Math.PI * 2)
    ctx.fill()

    // Head (Skin)
    ctx.fillStyle = '#fecaca'
    ctx.beginPath()
    ctx.arc(0, -s * 0.4, s * 0.65, 0, Math.PI * 2)
    ctx.fill()

    // Hair
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.arc(0, -s * 0.5, s * 0.6, Math.PI, 0)
    ctx.fill()

    if (human.isFleeing) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'
        ctx.lineWidth = 3 * scale
        ctx.setLineDash([6 * scale, 6 * scale])
        ctx.beginPath()
        ctx.arc(0, 0, s * 3.5, 0, Math.PI * 2)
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

      ctx.fillStyle = 'rgba(0,0,0,0.5)'
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.6, r * 1.4, r * 0.8, 0, 0, Math.PI * 2)
      ctx.fill()

      const grad = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r)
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
      const head = { ...newSnake[0] }
      const target = mousePosRef.current

      const dx = target.x - head.x
      const dy = target.y - head.y
      const dist = Math.hypot(dx, dy)
      
      if (dist > 1) {
        head.x += dx * DRAGON_SPEED
        head.y += dy * DRAGON_SPEED
      }
      newSnake[0] = head

      for (let i = 1; i < newSnake.length; i++) {
        const cur = { ...newSnake[i] }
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
          newSnake[i] = cur
        }
      }

      const canvasWidth = canvasRef.current?.width || 800
      const canvasHeight = canvasRef.current?.height || 600

      const newHumans = prev.humans.map(h => {
        const dh = { ...h }
        const distToDragon = Math.hypot(head.x - h.x, head.y - h.y)
        
        dh.animationFrame += 1

        if (distToDragon < FLEE_DISTANCE) {
          dh.isFleeing = true
          const fdx = h.x - head.x
          const fdy = h.y - head.y
          const targetAngle = Math.atan2(fdy, fdx)
          dh.angle += (targetAngle - dh.angle) * 0.15
          dh.x += Math.cos(dh.angle) * HUMAN_FLEE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_FLEE_SPEED
        } else {
          dh.isFleeing = false
          if (!dh.targetX || Math.hypot(dh.x - dh.targetX, dh.y - dh.targetY!) < 30) {
            dh.targetX = Math.random() * canvasWidth
            dh.targetY = Math.random() * canvasHeight
          }
          const wangle = Math.atan2(dh.targetY! - dh.y, dh.targetX - dh.x)
          dh.angle += (wangle - dh.angle) * 0.05
          dh.x += Math.cos(dh.angle) * HUMAN_BASE_SPEED
          dh.y += Math.sin(dh.angle) * HUMAN_BASE_SPEED
        }
        
        // Wrap around
        if (dh.x < -50) dh.x = canvasWidth + 50
        if (dh.x > canvasWidth + 50) dh.x = -50
        if (dh.y < -50) dh.y = canvasHeight + 50
        if (dh.y > canvasHeight + 50) dh.y = -50
        
        return dh
      })

      const headX = head.x
      const headY = head.y
      let newScore = prev.score
      
      const aliveHumans = newHumans.filter(h => {
        const d = Math.hypot(headX - h.x, headY - h.y)
        if (d < 65) {
            newScore += 1
            const last = newSnake[newSnake.length-1]
            newSnake.push({...last, z: last.z + SEGMENT_DISTANCE})
            return false
        }
        return true
      })

      while (aliveHumans.length < HUMAN_COUNT) {
        aliveHumans.push(spawnHuman(canvasWidth, canvasHeight))
      }

      for (const rock of prev.rocks) {
        if (Math.hypot(headX - rock.x, headY - rock.y) < rock.radius * 0.8) {
          return { ...prev, isGameOver: true }
        }
      }

      return { ...prev, score: newScore, snake: newSnake, humans: aliveHumans }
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
    
    // Immersive Garden Floor
    const floorGrad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h))
    floorGrad.addColorStop(0, '#0a4235')
    floorGrad.addColorStop(1, '#021812')
    ctx.fillStyle = floorGrad
    ctx.fillRect(0, 0, w, h)

    // Global Perspective Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    const gridSize = 100
    for (let i = -w; i < w * 2; i += gridSize) {
        const pTop = project(i, -h, 2000, w, h)
        const pBottom = project(i, h * 2, -500, w, h)
        ctx.beginPath()
        ctx.moveTo(pTop.x, pTop.y)
        ctx.lineTo(pBottom.x, pBottom.y)
        ctx.stroke()
    }
    for (let j = -h; j < h * 2; j += gridSize) {
        const pLeft = project(-w, j, 2000, w, h)
        const pRight = project(w * 2, j, -500, w, h)
        ctx.beginPath()
        ctx.moveTo(pLeft.x, pLeft.y)
        ctx.lineTo(pRight.x, pRight.y)
        ctx.stroke()
    }

    drawRocks(ctx, gameState.rocks, w, h)
    gameState.humans.forEach(human => drawHuman(ctx, human, w, h))
    drawChineseDragon(ctx, gameState.snake, w, h)
  }, [gameState])

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black group overflow-hidden">
      <div className="absolute top-4 left-4 z-10 flex items-center gap-4 bg-black/60 backdrop-blur-lg px-6 py-2 rounded-2xl border border-yellow-600/20 transition-transform group-hover:scale-105">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <span className="text-xl font-black text-white tracking-widest uppercase">Harvest: {gameState.score}</span>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="w-full h-full block cursor-none"
      />

      <div className="absolute bottom-4 right-4 text-white/30 text-[8px] uppercase font-bold tracking-[0.3em] pointer-events-none">
        Navigate with Celestial Fluidity
      </div>

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-500 p-4">
          <div className="bg-zinc-950 border border-yellow-600/30 p-8 md:p-12 rounded-[2rem] text-center max-w-sm w-full shadow-2xl">
            <div className="w-20 h-20 bg-red-950/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-red-600/10">
              <Skull className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-4xl font-black text-white mb-2 tracking-tighter uppercase italic">Legend Fallen</h2>
            <p className="text-zinc-500 mb-8 font-medium text-sm">The spirit returns to the stars.</p>
            
            <div className="bg-black/40 p-6 rounded-2xl mb-10 flex justify-between items-center border border-white/5">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Total Harvest</span>
              <span className="text-4xl font-black text-yellow-500">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              className="w-full h-16 rounded-xl text-xl font-black gap-3 bg-yellow-600 hover:bg-yellow-500 text-black shadow-xl active:scale-95 transition-all"
            >
              <RefreshCcw className="w-6 h-6" />
              REBORN
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
