import { useEffect, useRef, useState } from "react";
import { FRAME_SIZE, measureSignal } from "../audio/signal.ts";
import { useI18n } from "../i18n/LanguageContext.tsx";

type Props = {
  running: boolean;
  sampleRate: number | null;
  readFrame: () => { samples: Float32Array; sampleRate: number } | null;
  // Only for the label.
  frameSize?: number;
};
const silence = { rms: 0, peak: 0, dbfs: -Infinity };

export default function SignalMonitor({
  running,
  sampleRate,
  readFrame,
  frameSize = FRAME_SIZE,
}: Props) {
  const { t, num } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(silence);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let request = 0;
    let lastUpdate = -Infinity;
    setLevel(silence);

    function draw(time: number) {
      if (!canvas || !context) return;
      const frame = running ? readFrame() : null;
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      context.strokeStyle = "#dce4f1";
      context.lineWidth = 1;
      context.beginPath();
      [0.25, 0.5, 0.75].forEach((y) => {
        context.moveTo(0, height * y);
        context.lineTo(width, height * y);
      });
      context.stroke();
      context.strokeStyle = frame ? "#305ce8" : "#a7b4cc";
      context.lineWidth = 2;
      context.beginPath();
      if (frame) {
        frame.samples.forEach((value, index) => {
          const x = (index / (frame.samples.length - 1)) * width;
          const y =
            height / 2 - Math.max(-1, Math.min(1, value)) * height * 0.45;
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        });
        // Canvas every frame; the numbers in React at most 10 times per second.
        if (time - lastUpdate >= 100) {
          setLevel(measureSignal(frame.samples));
          lastUpdate = time;
        }
      } else {
        context.moveTo(0, height / 2);
        context.lineTo(width, height / 2);
      }
      context.stroke();
      if (running) request = requestAnimationFrame(draw);
    }
    draw(0);
    return () => cancelAnimationFrame(request);
  }, [running, readFrame]);

  const meterValue = Math.max(-60, Math.min(0, level.dbfs));
  const signalLabel = t(
    !running
      ? "signal.stopped"
      : level.peak >= 0.99
        ? "signal.clipping"
        : level.dbfs < -55
          ? "signal.quiet"
          : "signal.coming",
  );

  return (
    <section className="signal-monitor" aria-label={t("signal.aria")}>
      <div className="signal-heading">
        <strong>{t("signal.title")}</strong>
        <span>{signalLabel}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={900}
        height={180}
        role="img"
        aria-label={t("signal.canvasAria")}
      />
      <div className="signal-axis">
        <span>0 ms</span>
        <span>{t("signal.amplitude")}</span>
        <span>
          {sampleRate ? num((frameSize / sampleRate) * 1000, 1) : "—"} ms
        </span>
      </div>
      <label className="level-meter">
        {t("signal.level")}{" "}
        <meter
          min={-60}
          max={0}
          value={meterValue}
          aria-label={t("signal.meterAria")}
        />
        <output>
          {running
            ? Number.isFinite(level.dbfs)
              ? num(level.dbfs, 1)
              : "−∞"
            : "—"}{" "}
          dBFS
        </output>
      </label>
      <dl className="signal-stats">
        <div>
          <dt>RMS</dt>
          <dd>{running ? num(level.rms, 4) : "—"}</dd>
        </div>
        <div>
          <dt>{t("signal.sampleRate")}</dt>
          <dd>{sampleRate ? `${num(sampleRate / 1000, 1)} kHz` : "—"}</dd>
        </div>
        <div>
          <dt>{t("signal.window")}</dt>
          <dd>{t("signal.samples", { n: frameSize })}</dd>
        </div>
      </dl>
    </section>
  );
}
