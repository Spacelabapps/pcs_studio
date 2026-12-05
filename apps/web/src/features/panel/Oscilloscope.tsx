import { scopeFrame, type FaultKind } from '@nocturne/core'
import { useEffect, useRef, useState } from 'react'

export interface OscilloscopeProps {
  voltageV: number
  currentA: number
  leakMa: number
  live: boolean
  fault: FaultKind | null
  tripped: boolean
  timeMs: number
  compact?: boolean
}

const TIME_DIVS = [5, 10, 20, 50] as const
const AMP_DIVS = [10, 25, 50, 100] as const

/** Осциллограф стенда: три канала (ток, напряжение, утечка) на canvas без сторонних библиотек */
export function Oscilloscope({ voltageV, currentA, leakMa, live, fault, tripped, timeMs, compact = false }: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [timeDiv, setTimeDiv] = useState<(typeof TIME_DIVS)[number]>(20)
  const [ampDiv, setAmpDiv] = useState<(typeof AMP_DIVS)[number]>(25)
  const [showCurrent, setShowCurrent] = useState(true)
  const [showVoltage, setShowVoltage] = useState(true)
  const [showLeak, setShowLeak] = useState(true)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const screenH = compact ? 170 : 220
    let raf = 0
    let phase = 0
    let last = performance.now()

    const draw = (now: number) => {
      const dt = Math.min(50, now - last)
      last = now
      if (!paused) phase += dt * 0.008 * (20 / timeDiv)

      const dpr = window.devicePixelRatio || 1
      const width = canvas.clientWidth
      if (width > 0 && canvas.width !== Math.round(width * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(screenH * dpr)
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.fillStyle = '#070d0b'
      context.fillRect(0, 0, width, screenH)

      context.strokeStyle = '#12261e'
      context.lineWidth = 1
      for (let i = 0; i <= 10; i += 1) {
        const x = (i * width) / 10
        context.beginPath()
        context.moveTo(x, 0)
        context.lineTo(x, screenH)
        context.stroke()
      }
      for (let j = 0; j <= 8; j += 1) {
        const y = (j * screenH) / 8
        context.beginPath()
        context.moveTo(0, y)
        context.lineTo(width, y)
        context.stroke()
      }
      context.strokeStyle = '#1f4234'
      context.beginPath()
      context.moveTo(0, screenH / 2)
      context.lineTo(width, screenH / 2)
      context.stroke()

      const frame = scopeFrame({
        timeDivMs: timeDiv,
        ampDivA: ampDiv,
        phase,
        live,
        currentA,
        voltageV,
        leakMa,
        fault,
        t: timeMs,
        decayed: tripped,
      })

      const pxPerDiv = screenH / 8
      const scaleI = pxPerDiv / ampDiv
      const scaleU = pxPerDiv / 120
      const scaleL = pxPerDiv / 30

      const plot = (values: number[], scale: number, color: string, lineWidth: number) => {
        context.strokeStyle = color
        context.lineWidth = lineWidth
        context.beginPath()
        values.forEach((value, index) => {
          const x = (index / Math.max(1, values.length - 1)) * width
          const y = screenH / 2 - value * scale
          if (index === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        })
        context.stroke()
      }

      if (showVoltage) plot(frame.voltage, scaleU, '#38bdf8', 1.6)
      if (showLeak && leakMa > 0) plot(frame.leakage, scaleL, '#ffb020', 1.4)
      if (showCurrent) plot(frame.current, scaleI, fault === 'sc' ? '#ff5a46' : '#facc15', 2)

      context.font = '600 10.5px "JetBrains Mono", monospace'
      context.fillStyle = paused ? '#ff5a46' : '#4fbf8b'
      context.fillText(paused ? 'STOP (HOLD)' : fault ? `FAULT ${fault.toUpperCase()}` : 'RUN · TRIG AUTO', 10, 15)
      context.fillStyle = '#9ba4ae'
      context.fillText(`M ${timeDiv}ms/div`, 128, 15)
      context.fillStyle = '#facc15'
      context.fillText(`CH1 ${ampDiv}A/div I=${frame.rmsA.toFixed(1)}A (pk ${Math.round(frame.peakA)}A)`, 10, screenH - 9)
      if (showVoltage) {
        context.fillStyle = '#38bdf8'
        context.fillText(`CH2 120V/div U=${Math.round(frame.rmsV)}V`, width - 200, screenH - 9)
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [paused, timeDiv, ampDiv, showCurrent, showVoltage, showLeak, live, fault, tripped, timeMs, compact, currentA, voltageV, leakMa])

  return (
    <div className="scope">
      <div className="scope-top">
        <span className="row-between" style={{ gap: 8 }}>
          <span className={`led${live ? ' on' : ''}`} />
          <b>DSO-402M · стенд испытаний</b>
        </span>
        <div className="cad-chiprow">
          <button type="button" className={`cad-chip${showCurrent ? ' on' : ''}`} onClick={() => setShowCurrent((v) => !v)}>
            I
          </button>
          <button type="button" className={`cad-chip${showVoltage ? ' on' : ''}`} onClick={() => setShowVoltage((v) => !v)}>
            U
          </button>
          <button type="button" className={`cad-chip${showLeak ? ' on' : ''}`} onClick={() => setShowLeak((v) => !v)}>
            IΔ
          </button>
          <button type="button" className={`cad-chip${paused ? ' on' : ''}`} onClick={() => setPaused((v) => !v)}>
            {paused ? 'Пуск' : 'Стоп'}
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} height={compact ? 170 : 220} />
      <div className="scope-controls">
        <div className="cad-seg">
          {TIME_DIVS.map((value) => (
            <button key={value} type="button" className={timeDiv === value ? 'on--or' : ''} onClick={() => setTimeDiv(value)}>
              {value} мс
            </button>
          ))}
        </div>
        <div className="cad-seg">
          {AMP_DIVS.map((value) => (
            <button key={value} type="button" className={ampDiv === value ? 'on--or' : ''} onClick={() => setAmpDiv(value)}>
              {value} А
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
