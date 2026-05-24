"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull, Flame } from "lucide-react"

interface Point {
  x: number
  y: number
}

interface Rock {
  x: number
  y: number
  radius: number
}

interface MouseState extends Point {
  targetX?: number
  targetY?: number
  isFleeing: boolean
}

interface GameState {
  snake: Point[]
  mouse: MouseState
  rocks: Rock[]
  score: number
  isGameOver: boolean
}

const DRAGON_SPEED = 0.08
const MOUSE_BASE_SPEED = 2
const MOUSE_FLEE_SPEED = 4.5
const FLEE_DISTANCE = 180
const SEGMENT_DISTANCE = 15
const SNAKE_LENGTH_START = 12
const ROCK_COUNT = 10
const MOUSE_RADIUS = 8
const ROCK_MIN_RADIUS = 25
const ROCK_MAX_RADIUS = 50

export default function GardenGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [gameState, setGameState] = useState<GameState>({
    snake: [],
    mouse: { x: 0, y: 0, isFleeing: false },
    rocks: [],
    score: 0,
    isGameOver: false,
  })
  const mousePosRef = useRef<Point>({ x: 0, y: 0 })
  const lastTimeRef = useRef<number>(0)

  const spawnRocks = (width: number, height: number, snakeHead: Point): Rock[] => {
    const newRocks: Rock[] = []
    for (let i = 0; i < ROCK_COUNT; i++) {
      let rock: Rock
      let tooClose = true
      let attempts = 0
      while (tooClose && attempts < 50) {
        rock = {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: ROCK_MIN_RADIUS + Math.random() * (ROCK_MAX_RADIUS - ROCK_MIN_RADIUS),
        }
        const distToHead = Math.hypot(rock.x - snakeHead.x, rock.y - snakeHead.y)
        if (distToHead > 150) tooClose = false
        if (!tooClose) newRocks.push(rock)
        attempts++
      }
    }
    return newRocks
  }

  const spawnMouse = (width: number, height: number, rocks: Rock[]): MouseState => {
    // Pick a random rock to emerge from
    const sourceRock = rocks[Math.floor(Math.random() * rocks.length)]
    const angle = Math.random() * Math.PI * 2
    return {
      x: sourceRock.x + Math.cos(angle) * (sourceRock.radius + 10),
      y: sourceRock.y + Math.sin(angle) * (sourceRock.radius + 10),
      isFleeing: false
    }
  }

  const initGame = useCallback(() => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const w = canvas.width
    const h = canvas.height
    const initialHead = { x: w / 2, y: h / 2 }
    const initialSnake: Point[] = []
    for (let i = 0; i < SNAKE_LENGTH_START; i++) {
      initialSnake.push({ x: initialHead.x, y: initialHead.y + i * SEGMENT_DISTANCE })
    }
    const rocks = spawnRocks(w, h, initialHead)
    setGameState({
      snake: initialSnake,
      mouse: spawnMouse(w, h, rocks),
      rocks,
      score: 0,
      isGameOver: false,
    })
    mousePosRef.current = initialHead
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

  const drawDragon = (ctx: CanvasRenderingContext2D, snake: Point[]) => {
    if (snake.length < 2) return

    // Draw Body with scales
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    
    snake.forEach((segment, i) => {
      const size = 22 - (i * 0.5)
      const colorIntensity = Math.max(30, 60 - i * 2)
      ctx.fillStyle = `hsl(142, 70%, ${colorIntensity}%)`
      
      ctx.beginPath()
      ctx.arc(segment.x, segment.y, Math.max(5, size), 0, Math.PI * 2)
      ctx.fill()
      
      // Scale detail
      if (i % 2 === 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(segment.x, segment.y, Math.max(2, size - 4), 0, Math.PI)
        ctx.stroke()
      }
    })

    // Draw Wings on Head
    const head = snake[0]
    const neck = snake[1]
    const angle = Math.atan2(head.y - neck.y, head.x - neck.x)

    ctx.save()
    ctx.translate(head.x, head.y)
    ctx.rotate(angle)

    // Dragon Wings (larger and more jagged)
    ctx.fillStyle = 'rgba(40, 40, 40, 0.6)'
    ctx.strokeStyle = '#1e8e3d'
    ctx.lineWidth = 2

    // Left Wing
    ctx.beginPath()
    ctx.moveTo(-5, -10)
    ctx.lineTo(-40, -45)
    ctx.lineTo(-20, -35)
    ctx.lineTo(-35, -25)
    ctx.lineTo(-10, -15)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Right Wing
    ctx.beginPath()
    ctx.moveTo(-5, 10)
    ctx.lineTo(-40, 45)
    ctx.lineTo(-20, 35)
    ctx.lineTo(-35, 25)
    ctx.lineTo(-10, 15)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Dragon Head
    ctx.fillStyle = '#14532d'
    ctx.beginPath()
    ctx.ellipse(5, 0, 18, 14, 0, 0, Math.PI * 2)
    ctx.fill()

    // Horns
    ctx.fillStyle = '#fef3c7'
    ctx.beginPath()
    ctx.moveTo(-5, -8)
    ctx.lineTo(-15, -18)
    ctx.lineTo(-8, -10)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-5, 8)
    ctx.lineTo(-15, 18)
    ctx.lineTo(-8, 10)
    ctx.fill()

    // Glowing Eyes
    ctx.shadowBlur = 10
    ctx.shadowColor = '#fbbf24'
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(10, -6, 4, 0, Math.PI * 2)
    ctx.arc(10, 6, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.restore()
  }

  const drawMouse = (ctx: CanvasRenderingContext2D, mouse: MouseState) => {
    ctx.save()
    ctx.translate(mouse.x, mouse.y)
    
    // Alert state visual
    if (mouse.isFleeing) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'
        ctx.setLineDash([2, 2])
        ctx.beginPath()
        ctx.arc(0, 0, 15, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
    }

    // Body
    ctx.fillStyle = mouse.isFleeing ? '#f87171' : '#a3e635'
    ctx.beginPath()
    ctx.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2)
    ctx.fill()

    // Ears
    ctx.beginPath()
    ctx.arc(-4, -4, 3, 0, Math.PI * 2)
    ctx.arc(-4, 4, 3, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  const drawRocks = (ctx: CanvasRenderingContext2D, rocks: Rock[]) => {
    rocks.forEach(rock => {
      // Create gradient for realistic rock
      const grad = ctx.createRadialGradient(rock.x - rock.radius * 0.3, rock.y - rock.radius * 0.3, 0, rock.x, rock.y, rock.radius)
      grad.addColorStop(0, '#a1a1aa')
      grad.addColorStop(1, '#52525b')
      
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2)
      ctx.fill()
      
      // Cracks
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(rock.x - rock.radius * 0.5, rock.y)
      ctx.lineTo(rock.x - rock.radius * 0.2, rock.y + rock.radius * 0.3)
      ctx.stroke()
    })
  }

  const update = useCallback((time: number) => {
    if (gameState.isGameOver) return
    const deltaTime = time - lastTimeRef.current
    lastTimeRef.current = time

    setGameState(prev => {
      const newSnake = [...prev.snake]
      const head = newSnake[0]
      const playerTarget = mousePosRef.current

      // 1. Update Dragon Head
      const dx = playerTarget.x - head.x
      const dy = playerTarget.y - head.y
      const distToPlayer = Math.hypot(dx, dy)
      
      if (distToPlayer > 2) {
        head.x += dx * DRAGON_SPEED
        head.y += dy * DRAGON_SPEED
      }

      // 2. Update Body Segments
      for (let i = 1; i < newSnake.length; i++) {
        const cur = newSnake[i]
        const parent = newSnake[i - 1]
        const dxi = parent.x - cur.x
        const dyi = parent.y - cur.y
        const disti = Math.hypot(dxi, dyi)
        
        if (disti > SEGMENT_DISTANCE) {
          const angle = Math.atan2(dyi, dxi)
          cur.x = parent.x - Math.cos(angle) * SEGMENT_DISTANCE
          cur.y = parent.y - Math.sin(angle) * SEGMENT_DISTANCE
        }
      }

      // 3. Update Mouse AI
      const newMouse = { ...prev.mouse }
      const distDragonToMouse = Math.hypot(head.x - newMouse.x, head.y - newMouse.y)
      
      if (distDragonToMouse < FLEE_DISTANCE) {
        newMouse.isFleeing = true
        // Flee towards nearest rock
        let nearestRock = prev.rocks[0]
        let minDist = Math.hypot(newMouse.x - nearestRock.x, newMouse.y - nearestRock.y)
        
        prev.rocks.forEach(rock => {
          const d = Math.hypot(newMouse.x - rock.x, newMouse.y - rock.y)
          if (d < minDist) {
            minDist = d
            nearestRock = rock
          }
        })

        // Move away from dragon OR towards rock
        const fdx = newMouse.x - head.x
        const fdy = newMouse.y - head.y
        const fangle = Math.atan2(fdy, fdx)
        
        newMouse.x += Math.cos(fangle) * MOUSE_FLEE_SPEED
        newMouse.y += Math.sin(fangle) * MOUSE_FLEE_SPEED

        // Stay within bounds
        newMouse.x = Math.max(10, Math.min(canvasRef.current!.width - 10, newMouse.x))
        newMouse.y = Math.max(10, Math.min(canvasRef.current!.height - 10, newMouse.y))
      } else {
        newMouse.isFleeing = false
        // Casual movement (wandering)
        if (!newMouse.targetX || Math.hypot(newMouse.x - newMouse.targetX, newMouse.y - newMouse.targetY!) < 5) {
            newMouse.targetX = Math.random() * canvasRef.current!.width
            newMouse.targetY = Math.random() * canvasRef.current!.height
        }
        const wdx = newMouse.targetX - newMouse.x
        const wdy = newMouse.targetY! - newMouse.y
        const wangle = Math.atan2(wdy, wdx)
        newMouse.x += Math.cos(wangle) * MOUSE_BASE_SPEED
        newMouse.y += Math.sin(wangle) * MOUSE_BASE_SPEED
      }

      // 4. Collision Check: Dragon eats Mouse
      if (distDragonToMouse < 30) {
        const newScore = prev.score + 1
        const last = newSnake[newSnake.length - 1]
        // Grow more significantly for a dragon
        newSnake.push({ x: last.x, y: last.y })
        return {
          ...prev,
          snake: newSnake,
          mouse: spawnMouse(canvasRef.current!.width, canvasRef.current!.height, prev.rocks),
          score: newScore
        }
      }

      // 5. Collision Check: Dragon hits Rocks
      for (const rock of prev.rocks) {
        if (Math.hypot(head.x - rock.x, head.y - rock.y) < rock.radius + 12) {
          return { ...prev, isGameOver: true }
        }
      }

      // 6. Collision Check: Walls
      if (head.x < 0 || head.x > canvasRef.current!.width || head.y < 0 || head.y > canvasRef.current!.height) {
         return { ...prev, isGameOver: true }
      }

      return { ...prev, snake: newSnake, mouse: newMouse }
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

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // Background
    ctx.fillStyle = '#143d1a' // Darker, more realistic forest floor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    // Moss and dirt patches
    for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#1a4721' : '#1e3a1e'
        ctx.beginPath()
        ctx.arc((i * 123) % canvas.width, (i * 321) % canvas.height, 40 + (i % 30), 0, Math.PI * 2)
        ctx.fill()
    }

    drawRocks(ctx, gameState.rocks)
    drawMouse(ctx, gameState.mouse)
    drawDragon(ctx, gameState.snake)
  }, [gameState])

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#0a2e0d] rounded-xl shadow-2xl border-4 border-primary/40">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-6 bg-black/60 backdrop-blur-md px-8 py-3 rounded-2xl border border-primary/30 shadow-2xl">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <span className="text-2xl font-black text-white tracking-wider">SCORE: {gameState.score}</span>
        </div>
        <div className="h-8 w-px bg-white/10" />
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-500 animate-pulse" />
          <span className="text-xs font-bold text-primary-foreground/70 uppercase">Dragon Active</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="game-canvas w-full h-full block cursor-crosshair"
      />

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-xl animate-in fade-in duration-500">
          <div className="bg-zinc-900 border border-white/10 p-10 rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] text-center max-w-sm w-full mx-4 transform animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
            <div className="w-24 h-24 bg-destructive/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-destructive/30">
              <Skull className="w-12 h-12 text-destructive" />
            </div>
            <h2 className="text-4xl font-black text-white mb-3 tracking-tighter">FALLEN DRAGON</h2>
            <p className="text-zinc-400 mb-8 font-medium">The garden rocks were too much for your wings.</p>
            
            <div className="bg-black/40 p-6 rounded-3xl mb-10 flex justify-between items-center border border-white/5">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Prey Caught</span>
              <span className="text-4xl font-black text-primary drop-shadow-[0_0_10px_rgba(34,197,94,0.3)]">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              size="lg" 
              className="w-full h-16 rounded-2xl text-xl font-bold gap-3 shadow-xl hover:scale-[1.02] active:scale-95 transition-all bg-primary hover:bg-primary/90"
            >
              <RefreshCcw className="w-6 h-6" />
              RESURRECT
            </Button>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 text-[10px] font-bold text-white/30 uppercase tracking-widest pointer-events-none">
        Dragon Flight Simulator v2.0 • Hiding Mice AI Enabled
      </div>
    </div>
  )
}
