import { useRef, useState, useEffect } from "react";

const InteractiveVideoPlayer = () => {
  const videoRef = useRef(null);
  const [videoSrc, setVideoSrc] = useState("");
  const [projectData, setProjectData] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [responses, setResponses] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });

  // Load project file
  const handleProjectFileLoad = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        setProjectData(data);
        alert(
          `✅ Project loaded: ${data.metadata.title} with ${data.metadata.totalInteractions} interactions`
        );
      } catch (error) {
        alert("❌ Error loading project file: " + error.message);
      }
    };
    reader.readAsText(file);
  };

  // Load video file
  const handleVideoFileLoad = (event) => {
    const file = event.target.files[0];
    if (file) {
      const videoUrl = URL.createObjectURL(file);
      setVideoSrc(videoUrl);

      // Check if video filename matches project
      if (projectData && file.name !== projectData.videoFile) {
        console.warn("Video filename doesn't match project file");
      }
    }
  };

  // Video event handlers
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleLoadedMetadata = () => {
      setDuration(videoElement.duration);
      setVideoSize({
        width: videoElement.offsetWidth,
        height: videoElement.offsetHeight,
      });
    };

    const handleTimeUpdate = () => {
      setCurrentTime(videoElement.currentTime);
    };

    const handleResize = () => {
      if (videoElement) {
        setVideoSize({
          width: videoElement.offsetWidth,
          height: videoElement.offsetHeight,
        });
      }
    };

    const handleFullscreenChange = () => {
      const fullscreenElement = document.fullscreenElement;
      setIsFullscreen(!!fullscreenElement);
      setTimeout(handleResize, 100);
    };

    videoElement.addEventListener("loadedmetadata", handleLoadedMetadata);
    videoElement.addEventListener("timeupdate", handleTimeUpdate);
    videoElement.addEventListener("resize", handleResize);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      videoElement.removeEventListener("loadedmetadata", handleLoadedMetadata);
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
      videoElement.removeEventListener("resize", handleResize);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [videoSrc]);

  // Get visible interactions
  const getVisibleInteractions = () => {
    if (!projectData?.interactions) return [];

    return projectData.interactions.filter((inter) => {
      const startTime = inter.time;
      const endTime = inter.time + inter.duration;
      return currentTime >= startTime && currentTime <= endTime;
    });
  };

  // Handle user responses
  const handleResponse = (interactionId, response) => {
    setResponses((prev) => ({
      ...prev,
      [interactionId]: response,
    }));
  };

  // Toggle fullscreen
  const toggleFullscreen = async () => {
    const container = videoRef.current?.parentElement;
    if (!container) return;

    try {
      if (!isFullscreen) {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  // Render interaction
  const renderInteraction = (inter) => {
    const pixelX = (inter.x / 100) * videoSize.width;
    const pixelY = (inter.y / 100) * videoSize.height;

    const baseStyle = {
      position: "absolute",
      left: `${pixelX}px`,
      top: `${pixelY}px`,
      transform: "translate(-50%, -50%)",
      cursor: "default",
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
    <div style={{ padding: 20, maxWidth: 1000, margin: "0 auto" }}>
      <h1>🎬 Interactive Video Player</h1>

      {/* File loading section */}
      <div
        style={{
          marginBottom: 20,
          padding: 15,
          background: "#f8f9fa",
          borderRadius: 6,
        }}
      >
        <h3>📁 Load Your Interactive Video</h3>
        <div style={{ display: "flex", gap: 15, flexWrap: "wrap" }}>
          <div>
            <label
              style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
            >
              Step 1: Load Project File (.json)
            </label>
            <input
              type="file"
              accept=".json"
              onChange={handleProjectFileLoad}
              style={{ display: "block" }}
            />
          </div>
          <div>
            <label
              style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
            >
              Step 2: Load Video File
            </label>
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoFileLoad}
              style={{ display: "block" }}
            />
          </div>
        </div>

        {projectData && (
          <div
            style={{
              marginTop: 10,
              padding: 10,
              background: "#e7f3ff",
              borderRadius: 4,
            }}
          >
            <strong>✅ Project Loaded:</strong> {projectData.metadata.title}
            <br />
            <strong>📊 Interactions:</strong>{" "}
            {projectData.metadata.totalInteractions}
            <br />
            <strong>🎥 Video File:</strong> {projectData.videoFile}
            <br />
            <strong>📅 Created:</strong>{" "}
            {new Date(projectData.metadata.created).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* Video player */}
      {videoSrc && (
        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              position: "relative",
              display: "inline-block",
              width: "100%",
              maxWidth: isFullscreen ? "100%" : "800px",
              background: isFullscreen ? "#000" : "transparent",
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                background: "#000",
                borderRadius: isFullscreen ? "0" : "8px",
                overflow: "hidden",
              }}
            >
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                }}
              />

              {/* Custom fullscreen button */}
              <button
                onClick={toggleFullscreen}
                style={{
                  position: "absolute",
                  bottom: "60px",
                  right: "10px",
                  background: "rgba(0,0,0,0.7)",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  padding: "8px 12px",
                  cursor: "pointer",
                  zIndex: 1000,
                  fontSize: "12px",
                }}
              >
                {isFullscreen ? "✕ Exit Fullscreen" : "⛶ Enter Fullscreen"}
              </button>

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
                {getVisibleInteractions().map((interaction) => (
                  <div key={interaction.id} style={{ pointerEvents: "auto" }}>
                    {renderInteraction(interaction)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Progress and info */}
          <div
            style={{
              marginTop: 10,
              padding: 10,
              background: "#f8f9fa",
              borderRadius: 4,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>
                <strong>⏱️ Time:</strong> {currentTime.toFixed(1)}s /{" "}
                {duration.toFixed(1)}s
              </span>
              <span>
                <strong>💬 Active Interactions:</strong>{" "}
                {getVisibleInteractions().length}
              </span>
              <span>
                <strong>📝 Responses:</strong> {Object.keys(responses).length}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* User responses summary */}
      {Object.keys(responses).length > 0 && (
        <div
          style={{
            marginTop: 20,
            padding: 15,
            background: "#f8f9fa",
            borderRadius: 6,
          }}
        >
          <h3>📋 Your Responses</h3>
          {Object.entries(responses).map(([interactionId, response]) => {
            const interaction = projectData?.interactions.find(
              (i) => i.id === parseInt(interactionId)
            );
            if (!interaction) return null;

            return (
              <div
                key={interactionId}
                style={{
                  marginBottom: 10,
                  padding: 10,
                  background: "white",
                  borderRadius: 4,
                  borderLeft: "4px solid #007acc",
                }}
              >
                <div style={{ fontWeight: "bold", marginBottom: 5 }}>
                  {interaction.type === "note"
                    ? "📝 Note"
                    : interaction.type === "link"
                    ? "🔗 Link"
                    : "❓ Question"}
                </div>
                <div style={{ marginBottom: 5 }}>{interaction.text}</div>
                <div style={{ color: "#28a745", fontWeight: "bold" }}>
                  Your{" "}
                  {interaction.type.includes("choice") ? "answer" : "response"}:{" "}
                  {Array.isArray(response) ? response.join(", ") : response}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Instructions */}
      {!videoSrc && (
        <div
          style={{
            padding: 20,
            textAlign: "center",
            color: "#666",
            background: "#f8f9fa",
            borderRadius: 6,
          }}
        >
          <h3>🚀 How to Use This Player</h3>
          <div
            style={{
              textAlign: "left",
              display: "inline-block",
              marginTop: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  background: "#007acc",
                  color: "white",
                  borderRadius: "50%",
                  width: 24,
                  height: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                1
              </span>
              Export your project from the Interactive Video Editor (use "Export
              for Player")
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  background: "#28a745",
                  color: "white",
                  borderRadius: "50%",
                  width: 24,
                  height: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                2
              </span>
              Load the exported .json project file above
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  background: "#6f42c1",
                  color: "white",
                  borderRadius: "50%",
                  width: 24,
                  height: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                3
              </span>
              Load your video file (should match the filename in the project)
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span
                style={{
                  background: "#fd7e14",
                  color: "white",
                  borderRadius: "50%",
                  width: 24,
                  height: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                4
              </span>
              Play the video and interact with questions, notes, and links as
              they appear
            </div>
          </div>
        </div>
      )}

      {/* Debug info - visible in development */}
      {process.env.NODE_ENV === "development" && videoSrc && (
        <div
          style={{
            marginTop: 20,
            padding: 10,
            background: "#ffc107",
            color: "#000",
            borderRadius: 4,
            fontSize: "12px",
          }}
        >
          <strong>🔧 Debug Info:</strong>
          <br />
          Video Size: {Math.round(videoSize.width)}×
          {Math.round(videoSize.height)}
          <br />
          Fullscreen: {isFullscreen ? "Yes" : "No"}
          <br />
          Current Time: {currentTime.toFixed(2)}s
          <br />
          Visible Interactions: {getVisibleInteractions().length}
        </div>
      )}
    </div>
  );
};

export default InteractiveVideoPlayer;
