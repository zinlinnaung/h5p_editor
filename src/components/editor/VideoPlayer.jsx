import { useRef, useEffect, useState } from "react";

export default function VideoPlayer({
  video,
  videoRef,
  interactions,
  setCurrentTime,
  responses,
  setResponses,
  updateInteractionPosition,
}) {
  const containerRef = useRef(null);
  const draggingRef = useRef(null);
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Simple fullscreen toggle that includes the container
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!isFullscreen) {
        // Enter fullscreen
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        } else if (containerRef.current.webkitRequestFullscreen) {
          await containerRef.current.webkitRequestFullscreen();
        } else if (containerRef.current.mozRequestFullScreen) {
          await containerRef.current.mozRequestFullScreen();
        } else if (containerRef.current.msRequestFullscreen) {
          await containerRef.current.msRequestFullscreen();
        }
      } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          await document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          await document.msExitFullscreen();
        }
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  // Update currentTime while playing
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleTimeUpdate = () => {
      if (setCurrentTime) {
        setCurrentTime(videoElement.currentTime);
      }
    };

    videoElement.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [videoRef, setCurrentTime]);

  // Track video size and fullscreen changes
  useEffect(() => {
    const updateVideoSize = () => {
      if (videoRef.current) {
        const rect = videoRef.current.getBoundingClientRect();
        setVideoSize({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    const handleFullscreenChange = () => {
      const fullscreenElement =
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement;

      setIsFullscreen(!!fullscreenElement);

      // Update size after fullscreen change
      setTimeout(updateVideoSize, 100);
    };

    // Initial size
    updateVideoSize();

    // Listeners
    window.addEventListener("resize", updateVideoSize);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      window.removeEventListener("resize", updateVideoSize);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange
      );
    };
  }, [videoRef]);

  const handleMouseDown = (e, inter) => {
    e.preventDefault();
    e.stopPropagation();

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      draggingRef.current = {
        id: inter.id,
        startX: e.clientX,
        startY: e.clientY,
        startPercentX: inter.x,
        startPercentY: inter.y,
        containerRect: rect,
      };
    }
  };

  const handleMouseMove = (e) => {
    if (!draggingRef.current) return;

    const { startX, startY, startPercentX, startPercentY, containerRect } =
      draggingRef.current;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    const deltaPercentX = (deltaX / containerRect.width) * 100;
    const deltaPercentY = (deltaY / containerRect.height) * 100;

    const newX = Math.max(0, Math.min(100, startPercentX + deltaPercentX));
    const newY = Math.max(0, Math.min(100, startPercentY + deltaPercentY));

    updateInteractionPosition(draggingRef.current.id, newX, newY);
  };

  const handleMouseUp = () => {
    draggingRef.current = null;
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      if (draggingRef.current) {
        handleMouseMove(e);
      }
    };

    const handleGlobalMouseUp = () => {
      if (draggingRef.current) {
        handleMouseUp();
      }
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  const handleResponse = (interactionId, response) => {
    setResponses((prev) => ({
      ...prev,
      [interactionId]: response,
    }));
  };

  const renderInteraction = (inter) => {
    const pixelX = (inter.x / 100) * videoSize.width;
    const pixelY = (inter.y / 100) * videoSize.height;

    const baseStyle = {
      position: "absolute",
      left: `${pixelX}px`,
      top: `${pixelY}px`,
      transform: "translate(-50%, -50%)",
      cursor: "move",
      userSelect: "none",
      zIndex: 2147483647,
      minWidth: "200px",
      maxWidth: "300px",
      borderRadius: "8px",
      padding: "12px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      border: "2px solid rgba(255,255,255,0.5)",
      pointerEvents: "auto",
    };

    switch (inter.type) {
      case "single-choice":
        return (
          <div
            key={inter.id}
            onMouseDown={(e) => handleMouseDown(e, inter)}
            style={{
              ...baseStyle,
              background: "rgba(0, 122, 204, 0.95)",
              color: "white",
            }}
          >
            <div
              style={{ marginBottom: 12, fontWeight: "bold", fontSize: "14px" }}
            >
              {inter.text}
            </div>
            {inter.options.map((option, idx) => (
              <div key={idx} style={{ marginBottom: 6 }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name={`interaction-${inter.id}`}
                    onChange={() => handleResponse(inter.id, option)}
                    checked={responses[inter.id] === option}
                    style={{ marginRight: 8 }}
                  />
                  <span style={{ fontSize: "13px" }}>{option}</span>
                </label>
              </div>
            ))}
          </div>
        );

      case "multiple-choice":
        return (
          <div
            key={inter.id}
            onMouseDown={(e) => handleMouseDown(e, inter)}
            style={{
              ...baseStyle,
              background: "rgba(106, 27, 154, 0.95)",
              color: "white",
            }}
          >
            <div
              style={{ marginBottom: 12, fontWeight: "bold", fontSize: "14px" }}
            >
              {inter.text}
            </div>
            {inter.options.map((option, idx) => (
              <div key={idx} style={{ marginBottom: 6 }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    onChange={() => {
                      const currentResponses = responses[inter.id] || [];
                      const newResponses = currentResponses.includes(option)
                        ? currentResponses.filter((r) => r !== option)
                        : [...currentResponses, option];
                      handleResponse(inter.id, newResponses);
                    }}
                    checked={(responses[inter.id] || []).includes(option)}
                    style={{ marginRight: 8 }}
                  />
                  <span style={{ fontSize: "13px" }}>{option}</span>
                </label>
              </div>
            ))}
          </div>
        );

      case "note":
        return (
          <div
            key={inter.id}
            onMouseDown={(e) => handleMouseDown(e, inter)}
            style={{
              ...baseStyle,
              background: "rgba(255, 193, 7, 0.95)",
              color: "black",
            }}
          >
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>📝 Note</div>
            <div style={{ fontSize: "13px" }}>{inter.text}</div>
          </div>
        );

      case "link":
        return (
          <div
            key={inter.id}
            onMouseDown={(e) => handleMouseDown(e, inter)}
            style={{
              ...baseStyle,
              background: "rgba(40, 167, 69, 0.95)",
              color: "white",
            }}
          >
            <a
              href={inter.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "white",
                textDecoration: "none",
                display: "block",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ fontWeight: "bold", marginBottom: 4 }}>🔗 Link</div>
              <div style={{ fontSize: "13px", textDecoration: "underline" }}>
                {inter.text || inter.url}
              </div>
            </a>
          </div>
        );

      default:
        return (
          <div
            key={inter.id}
            onMouseDown={(e) => handleMouseDown(e, inter)}
            style={{
              ...baseStyle,
              background: "rgba(108, 117, 125, 0.95)",
              color: "white",
            }}
          >
            {inter.text}
          </div>
        );
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        display: "inline-block",
        width: "100%",
        maxWidth: isFullscreen ? "100%" : "800px",
        height: isFullscreen ? "100vh" : "auto",
        background: isFullscreen ? "#000" : "transparent",
        lineHeight: 0,
      }}
    >
      {/* Video with custom controls */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: isFullscreen ? "100vh" : "auto",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          background: "#000",
        }}
      >
        <video
          ref={videoRef}
          src={video}
          controls={!isFullscreen} // Hide native controls in fullscreen
          style={{
            width: "100%",
            height: isFullscreen ? "100vh" : "auto",
            maxHeight: isFullscreen ? "100vh" : "none",
            objectFit: isFullscreen ? "contain" : "initial",
            display: "block",
          }}
          onLoadedMetadata={() => {
            setTimeout(() => {
              if (videoRef.current) {
                const rect = videoRef.current.getBoundingClientRect();
                setVideoSize({
                  width: rect.width,
                  height: rect.height,
                });
              }
            }, 100);
          }}
        />

        {/* Custom fullscreen controls */}
        <div
          style={{
            position: "absolute",
            bottom: "20px",
            right: "20px",
            zIndex: 2147483646,
            display: "flex",
            gap: "10px",
          }}
        >
          {!isFullscreen ? (
            <button
              onClick={toggleFullscreen}
              style={{
                background: "rgba(0,0,0,0.7)",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "10px 15px",
                cursor: "pointer",
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              ⛶ Enter Fullscreen
            </button>
          ) : (
            <button
              onClick={toggleFullscreen}
              style={{
                background: "rgba(0,0,0,0.7)",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "10px 15px",
                cursor: "pointer",
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              ✕ Exit Fullscreen
            </button>
          )}
        </div>

        {/* Custom play/pause controls for fullscreen */}
        {isFullscreen && (
          <div
            style={{
              position: "absolute",
              bottom: "20px",
              left: "20px",
              zIndex: 2147483646,
              display: "flex",
              gap: "10px",
            }}
          >
            <button
              onClick={() => videoRef.current?.play()}
              style={{
                background: "rgba(0,0,0,0.7)",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "10px 15px",
                cursor: "pointer",
              }}
            >
              ▶ Play
            </button>
            <button
              onClick={() => videoRef.current?.pause()}
              style={{
                background: "rgba(0,0,0,0.7)",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "10px 15px",
                cursor: "pointer",
              }}
            >
              ⏸ Pause
            </button>
          </div>
        )}

        {/* Interactions overlay */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 2147483646,
            pointerEvents: "none",
          }}
        >
          {interactions.map((interaction) => (
            <div key={interaction.id} style={{ pointerEvents: "auto" }}>
              {renderInteraction(interaction)}
            </div>
          ))}
        </div>
      </div>

      {/* Debug info */}
      {process.env.NODE_ENV === "development" && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "rgba(0,0,0,0.8)",
            color: "white",
            padding: "5px 10px",
            borderRadius: "4px",
            fontSize: "12px",
            zIndex: 2147483647,
          }}
        >
          {Math.round(videoSize.width)}×{Math.round(videoSize.height)}
          <br />
          {interactions.length} interactions
          <br />
          {isFullscreen ? "FULLSCREEN" : "Normal"}
        </div>
      )}
    </div>
  );
}
