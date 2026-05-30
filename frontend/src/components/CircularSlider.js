import { useState, useRef, useEffect } from "react";

/**
 * Circular Slider - looks like a volume knob
 * Value range: 0-45 (%)
 */
const CircularSlider = ({ value, onChange, min = 0, max = 45, size = 180, label = "Épargne" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const svgRef = useRef(null);

  const center = size / 2;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2 - 8;
  const circumference = 2 * Math.PI * radius;
  
  // Convert value to angle (0-270 degrees, starting from -135 degrees)
  const startAngle = -135;
  const endAngle = 135;
  const totalAngle = endAngle - startAngle;
  const valueRatio = (value - min) / (max - min);
  const currentAngle = startAngle + valueRatio * totalAngle;
  
  // Calculate stroke dash
  const arcLength = (valueRatio * totalAngle * Math.PI / 180) * radius;
  const dashArray = `${arcLength} ${circumference}`;

  // Handle position
  const handleX = center + radius * Math.cos((currentAngle * Math.PI) / 180);
  const handleY = center + radius * Math.sin((currentAngle * Math.PI) / 180);

  const updateValueFromPosition = (clientX, clientY) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = clientX - rect.left - center;
    const y = clientY - rect.top - center;
    let angle = Math.atan2(y, x) * (180 / Math.PI);
    
    // Normalize to our range
    if (angle < -180) angle += 360;
    if (angle > 180) angle -= 360;
    
    // Clamp to start/end angle
    if (angle < startAngle && angle > -180) {
      angle = startAngle;
    } else if (angle > endAngle) {
      angle = endAngle;
    } else if (angle <= -180 && angle >= startAngle - 45) {
      angle = startAngle;
    }
    
    const ratio = (angle - startAngle) / totalAngle;
    const newValue = Math.round(min + ratio * (max - min));
    const clamped = Math.max(min, Math.min(max, newValue));
    onChange(clamped);
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    updateValueFromPosition(e.clientX, e.clientY);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    const touch = e.touches[0];
    updateValueFromPosition(touch.clientX, touch.clientY);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => updateValueFromPosition(e.clientX, e.clientY);
    const handleTouchMove = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      updateValueFromPosition(touch.clientX, touch.clientY);
    };
    const handleUp = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDragging]);

  // Tick marks
  const ticks = [];
  for (let i = 0; i <= 9; i++) {
    const tickAngle = startAngle + (i / 9) * totalAngle;
    const tickInnerRadius = radius + 8;
    const tickOuterRadius = radius + 14;
    const x1 = center + tickInnerRadius * Math.cos((tickAngle * Math.PI) / 180);
    const y1 = center + tickInnerRadius * Math.sin((tickAngle * Math.PI) / 180);
    const x2 = center + tickOuterRadius * Math.cos((tickAngle * Math.PI) / 180);
    const y2 = center + tickOuterRadius * Math.sin((tickAngle * Math.PI) / 180);
    ticks.push(
      <line
        key={i}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke="#E5E0D8"
        strokeWidth="2"
      />
    );
  }

  return (
    <div className="flex flex-col items-center select-none" data-testid="circular-slider">
      <svg
        ref={svgRef}
        width={size}
        height={size}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        style={{ cursor: isDragging ? 'grabbing' : 'pointer', touchAction: 'none' }}
      >
        {/* Tick marks */}
        {ticks}

        {/* Background track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#E5E0D8"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${(totalAngle * Math.PI / 180) * radius} ${circumference}`}
          transform={`rotate(${startAngle - 90} ${center} ${center})`}
        />

        {/* Progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#2C5E4E"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={dashArray}
          transform={`rotate(${startAngle - 90} ${center} ${center})`}
          style={{ transition: isDragging ? 'none' : 'stroke-dasharray 0.2s ease' }}
        />

        {/* Handle */}
        <circle
          cx={handleX}
          cy={handleY}
          r="14"
          fill="#FFFFFF"
          stroke="#2C5E4E"
          strokeWidth="3"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }}
        />
        <circle
          cx={handleX}
          cy={handleY}
          r="5"
          fill="#2C5E4E"
        />

        {/* Center text */}
        <text
          x={center}
          y={center - 8}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="32"
          fontWeight="600"
          fill="#2A2A2A"
          fontFamily="'IBM Plex Mono', monospace"
          data-testid="slider-value"
        >
          {`${value}%`}
        </text>
        <text
          x={center}
          y={center + 22}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="10"
          fill="#6B6A65"
          fontFamily="'IBM Plex Sans', sans-serif"
          letterSpacing="2"
        >
          {label.toUpperCase()}
        </text>
      </svg>
      <div className="flex items-center justify-between w-full mt-2 px-2">
        <span className="text-xs mono-font" style={{ color: '#6B6A65' }}>{min}%</span>
        <span className="text-xs mono-font" style={{ color: '#6B6A65' }}>{max}%</span>
      </div>
    </div>
  );
};

export default CircularSlider;
