function level(battery: number): string {
  if (battery >= 80) return 'battery-high'
  if (battery >= 50) return 'battery-mid'
  return 'battery-low'
}

/** Battery health as a number, with a bar. Renders nothing when the product has no battery (accessories). */
export default function BatteryInfo({ battery, large = false, testId }: { battery: number | null; large?: boolean; testId?: string }) {
  if (battery === null) return null
  return (
    <div className={`battery ${level(battery)} ${large ? 'large' : ''}`.trim()} data-testid={testId}>
      <span className="battery-label">Battery</span>
      <div
        className="battery-bar"
        role="meter"
        aria-label="Battery health"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={battery}
      >
        <div className="battery-fill" style={{ width: `${battery}%` }} />
      </div>
      <span className="battery-value">{battery}%</span>
    </div>
  )
}
