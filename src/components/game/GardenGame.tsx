"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Button } from "@/components/ui/button"
import { Trophy, RefreshCcw, Skull } from "lucide-react"

interface Point {
  x: number
  y: number
}

interface Rock {
  x: number
  y: number
  radius: number
}

interface GameState {
  snake: Point[]
  mouse: Point
  rocks: Rock[]
  score: number
  isGameOver: boolean
}

const SNAKE_SPEED = 0.08
const SEGMENT_DISTANCE = 15
const SNAKE_LENGTH_START = 10
const ROCK_COUNT = 8
const MOUSE_RADIUS = 10
const ROCK_MIN_RADIUS = 20
const ROCK_MAX_RADIUS = 40

export default function GardenGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [gameState, setGameState] = useState<GameState>({
    snake: [],
    mouse: { x: 0, y: 0 },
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
      while (tooClose) {
        rock = {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: ROCK_MIN_RADIUS + Math.random() * (ROCK_MAX_RADIUS - ROCK_MIN_RADIUS),
        }
        const distToHead = Math.hypot(rock.x - snakeHead.x, rock.y - snakeHead.y)
        if (distToHead > 150) tooClose = false
        newRocks.push(rock)
      }
    }
    return newRocks
  }

  const spawnMouse = (width: number, height: number, rocks: Rock[]): Point => {
    let point: Point = { x: 0, y: 0 }
    let valid = false
    while (!valid) {
      point = {
        x: MOUSE_RADIUS + Math.random() * (width - MOUSE_RADIUS * 2),
        y: MOUSE_RADIUS + Math.random() * (height - MOUSE_RADIUS * 2),
      }
      valid = true
      for (const rock of rocks) {
        if (Math.hypot(point.x - rock.x, point.y - rock.y) < rock.radius + MOUSE_RADIUS + 10) {
          valid = false
          break
        }
      }
    }
    return point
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

  const drawSnake = (ctx: CanvasRenderingContext2D, snake: Point[]) => {
    if (snake.length < 2) return

    // Draw Body
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#2EBD5B'
    ctx.lineWidth = 20
    ctx.beginPath()
    ctx.moveTo(snake[0].x, snake[0].y)
    for (let i = 1; i < snake.length; i++) {
      ctx.lineTo(snake[i].x, snake[i].y)
    }
    ctx.stroke()

    // Draw Wings on Head
    const head = snake[0]
    const neck = snake[1]
    const angle = Math.atan2(head.y - neck.y, head.x - neck.x)

    ctx.save()
    ctx.translate(head.x, head.y)
    ctx.rotate(angle)

    // Wing Left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
    ctx.beginPath()
    ctx.ellipse(-10, -20, 25, 10, -Math.PI / 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()

    // Wing Right
    ctx.beginPath()
    ctx.ellipse(-10, 20, 25, 10, Math.PI / 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Head details
    ctx.fillStyle = '#1e8e3d'
    ctx.beginPath()
    ctx.arc(0, 0, 12, 0, Math.PI * 2)
    ctx.fill()

    // Eyes
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.arc(6, -5, 3, 0, Math.PI * 2)
    ctx.arc(6, 5, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'black'
    ctx.beginPath()
    ctx.arc(7, -5, 1.5, 0, Math.PI * 2)
    ctx.arc(7, 5, 1.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  const drawMouse = (ctx: CanvasRenderingContext2D, mouse: Point) => {
    ctx.save()
    ctx.translate(mouse.x, mouse.y)
    
    // Body
    ctx.fillStyle = '#B8F270'
    ctx.beginPath()
    ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2)
    ctx.fill()

    // Ears
    ctx.beginPath()
    ctx.arc(-5, -5, 4, 0, Math.PI * 2)
    ctx.arc(-5, 5, 4, 0, Math.PI * 2)
    ctx.fill()

    // Tail
    ctx.strokeStyle = '#B8F270'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-10, 0)
    ctx.quadraticCurveTo(-15, 5, -20, 0)
    ctx.stroke()

    ctx.restore()
  }

  const drawRocks = (ctx: CanvasRenderingContext2D, rocks: Rock[]) => {
    rocks.forEach(rock => {
      ctx.fillStyle = '#8e8e8e'
      ctx.beginPath()
      ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2)
      ctx.fill()
      
      // Rock texture
      ctx.fillStyle = '#7a7a7a'
      ctx.beginPath()
      ctx.arc(rock.x - rock.radius * 0.3, rock.y - rock.radius * 0.3, rock.radius * 0.2, 0, Math.PI * 2)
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

      // Move Head towards mouse
      const dx = target.x - head.x
      const dy = target.y - head.y
      const dist = Math.hypot(dx, dy)
      
      if (dist > 2) {
        head.x += dx * SNAKE_SPEED
        head.y += dy * SNAKE_SPEED
      }

      // Move body segments to follow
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

      // Collision Check: Mouse
      if (Math.hypot(head.x - prev.mouse.x, head.y - prev.mouse.y) < 25) {
        const newScore = prev.score + 1
        // Grow snake
        const last = newSnake[newSnake.length - 1]
        newSnake.push({ x: last.x, y: last.y })
        return {
          ...prev,
          snake: newSnake,
          mouse: spawnMouse(canvasRef.current!.width, canvasRef.current!.height, prev.rocks),
          score: newScore
        }
      }

      // Collision Check: Rocks
      for (const rock of prev.rocks) {
        if (Math.hypot(head.x - rock.x, head.y - rock.y) < rock.radius + 10) {
          return { ...prev, isGameOver: true }
        }
      }

      // Collision Check: Walls
      if (head.x < 0 || head.x > canvasRef.current!.width || head.y < 0 || head.y > canvasRef.current!.height) {
         return { ...prev, isGameOver: true }
      }

      return { ...prev, snake: newSnake }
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
    
    // Draw background texture (subtle garden patterns)
    ctx.fillStyle = '#ECF7EE'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    
    // Some "grass" tufts
    ctx.strokeStyle = '#d4edda'
    ctx.lineWidth = 1
    for (let i = 0; i < 50; i++) {
        const gx = (i * 137) % canvas.width
        const gy = (i * 271) % canvas.height
        ctx.beginPath()
        ctx.moveTo(gx, gy)
        ctx.lineTo(gx - 5, gy - 10)
        ctx.moveTo(gx, gy)
        ctx.lineTo(gx + 5, gy - 10)
        ctx.stroke()
    }

    drawRocks(ctx, gameState.rocks)
    drawMouse(ctx, gameState.mouse)
    drawSnake(ctx, gameState.snake)
  }, [gameState])

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-background rounded-xl shadow-2xl border-4 border-primary/20">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-4 bg-white/80 backdrop-blur-sm px-6 py-2 rounded-full border border-primary/20 shadow-lg">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-accent" />
          <span className="text-xl font-bold text-primary">Score: {gameState.score}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        className="game-canvas w-full h-full block"
      />

      {gameState.isGameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white p-8 rounded-3xl shadow-2xl text-center max-w-sm w-full mx-4 transform animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Skull className="w-10 h-10 text-destructive" />
            </div>
            <h2 className="text-3xl font-black text-primary mb-2">Game Over!</h2>
            <p className="text-muted-foreground mb-6">Your snake hit a rock in the garden.</p>
            
            <div className="bg-muted p-4 rounded-2xl mb-8 flex justify-between items-center">
              <span className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Final Score</span>
              <span className="text-3xl font-black text-primary">{gameState.score}</span>
            </div>

            <Button 
              onClick={initGame} 
              size="lg" 
              className="w-full h-14 rounded-2xl text-lg font-bold gap-2 shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
            >
              <RefreshCcw className="w-5 h-5" />
              Try Again
            </Button>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 right-4 text-xs text-muted-foreground/50 pointer-events-none">
        Move mouse to control the winged snake. Eat the lime mice!
      </div>
    </div>
  )
}
