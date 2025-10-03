import { useRef, useState, useEffect } from "react";

export default function Timeline({
  duration,
  interactions,
  currentTime,
  jumpToTime,
  moveInteraction,
}) {
  const containerRef = useRef(null);
  const [draggingIndex, setDraggingIndex] = useState(null);

  if (!duration || duration === 0) {
    return (
      <div
        style={{
          position: "relative",
          height: 80,
          background: "#eee",
          marginTop: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#666",
          borderRadius: 4,
        }}
      >
        Load a video to see timeline
      </div>
    );
  }

  const timeToPercent = (time) =>
    Math.max(0, Math.min(100, (time / duration) * 100));

  const handleClick = (e) => {
    if (!containerRef.current) return;
    const container = containerRef.current.getBoundingClientRect();
    const x = e.clientX - container.left;
    const ratio = Math.max(0, Math.min(1, x / container.width));
    const newTime = ratio * duration;
    jumpToTime(newTime);
  };

  const handleMouseDown = (interactionId, e) => {
    e.stopPropagation();
    const index = interactions.findIndex((inter) => inter.id === interactionId);
    setDraggingIndex(index);
  };

  const handleMouseMove = (e) => {
    if (draggingIndex === null || !containerRef.current) return;
    const container = containerRef.current.getBoundingClientRect();
    const x = e.clientX - container.left;
    const ratio = Math.max(0, Math.min(1, x / container.width));
    const newTime = ratio * duration;
    moveInteraction(draggingIndex, newTime);
  };

  const handleMouseUp = () => {
    setDraggingIndex(null);
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        height: 80,
        background: "#eee",
        marginTop: 20,
        cursor: "pointer",
        userSelect: "none",
        borderRadius: 4,
        overflow: "hidden",
      }}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Progress bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: `${timeToPercent(currentTime)}%`,
          background: "linear-gradient(90deg, #007acc, #00a8ff)",
          transition: "width 0.1s ease-out",
          borderRadius: 4,
        }}
      />

      {/* Current time indicator */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: `${timeToPercent(currentTime)}%`,
          transform: "translateX(-50%)",
          width: 3,
          height: "100%",
          background: "#ff4444",
          zIndex: 1,
        }}
      />

      {/* Interaction duration ranges */}
      {interactions.map((inter) => {
        const startPercent = timeToPercent(inter.time);
        const endPercent = timeToPercent(inter.time + inter.duration);
        const widthPercent = endPercent - startPercent;

        return (
          <div
            key={`range-${inter.id}`}
            style={{
              position: "absolute",
              top: 40,
              left: `${startPercent}%`,
              width: `${widthPercent}%`,
              height: 20,
              background: "rgba(255, 152, 0, 0.3)",
              border: "1px solid rgba(255, 152, 0, 0.5)",
              borderRadius: 2,
              zIndex: 0,
            }}
            title={`${inter.text} (${inter.time.toFixed(1)}s - ${(
              inter.time + inter.duration
            ).toFixed(1)}s)`}
          />
        );
      })}

      {/* Interaction markers */}
      {interactions.map((inter) => (
        <div
          key={inter.id}
          onMouseDown={(e) => handleMouseDown(inter.id, e)}
          style={{
            position: "absolute",
            top: 10,
            left: `${timeToPercent(inter.time)}%`,
            transform: "translateX(-50%)",
            width: 16,
            height: 30,
            background:
              draggingIndex === interactions.findIndex((i) => i.id === inter.id)
                ? "#ff4444"
                : "#ff9800",
            cursor: "grab",
            zIndex: 2,
            border: "2px solid white",
            borderRadius: 4,
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
          }}
          title={`${inter.text} (${inter.time.toFixed(1)}s - ${(
            inter.time + inter.duration
          ).toFixed(1)}s)`}
        />
      ))}

      {/* Time labels */}
      <div
        style={{
          position: "absolute",
          bottom: -20,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 12,
          color: "#666",
        }}
      >
        <span>0s</span>
        <span>{currentTime.toFixed(1)}s</span>
        <span>{duration.toFixed(1)}s</span>
      </div>
    </div>
  );
}
