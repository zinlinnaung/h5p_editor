import { useRef, useState, useEffect } from "react";
import Timeline from "./Timeline";
import VideoPlayer from "./VideoPlayer";
import JSZip from "jszip";
import { saveAs } from "file-saver";

export default function InteractiveVideoEditor() {
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  const [video, setVideo] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [interactions, setInteractions] = useState([]);
  const [responses, setResponses] = useState({});
  const [videoFileName, setVideoFileName] = useState("");

  // Interaction form state
  const [newInteraction, setNewInteraction] = useState({
    type: "single-choice",
    text: "",
    options: [""],
    url: "",
    duration: 5,
  });

  // Video events
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleLoadedMetadata = () => {
      setDuration(videoElement.duration);
    };

    const handleTimeUpdate = () => {
      if (videoElement.currentTime !== currentTime) {
        setCurrentTime(videoElement.currentTime);
      }
    };

    videoElement.addEventListener("loadedmetadata", handleLoadedMetadata);
    videoElement.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      videoElement.removeEventListener("loadedmetadata", handleLoadedMetadata);
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [video, currentTime]);

  const jumpToTime = (time) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const moveInteraction = (index, newTime) => {
    const updatedInteractions = [...interactions];
    updatedInteractions[index].time = newTime;
    setInteractions(updatedInteractions);
  };

  const addInteraction = () => {
    if (!newInteraction.text.trim()) {
      alert("Please enter interaction text");
      return;
    }

    const interactionDuration = Math.max(
      1,
      Math.min(60, newInteraction.duration || 5)
    );

    const interaction = {
      id: Date.now(),
      type: newInteraction.type,
      text: newInteraction.text,
      time: currentTime,
      duration: interactionDuration,
      options: newInteraction.type.includes("choice")
        ? newInteraction.options.filter((opt) => opt.trim())
        : [],
      url: newInteraction.url,
      x: 50,
      y: 50,
    };

    setInteractions([...interactions, interaction]);
    setNewInteraction({
      type: "single-choice",
      text: "",
      options: [""],
      url: "",
      duration: 5,
    });
  };

  const addOption = () => {
    setNewInteraction({
      ...newInteraction,
      options: [...newInteraction.options, ""],
    });
  };

  const updateOption = (index, value) => {
    const newOptions = [...newInteraction.options];
    newOptions[index] = value;
    setNewInteraction({ ...newInteraction, options: newOptions });
  };

  const removeOption = (index) => {
    const newOptions = newInteraction.options.filter((_, i) => i !== index);
    setNewInteraction({ ...newInteraction, options: newOptions });
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const videoUrl = URL.createObjectURL(file);
      setVideo(videoUrl);
      setVideoFileName(file.name);
      setCurrentTime(0);
      setInteractions([]);
      setResponses({});
    }
  };

  const updateInteractionPosition = (id, xPercent, yPercent) => {
    setInteractions((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              x: Math.max(0, Math.min(100, xPercent)),
              y: Math.max(0, Math.min(100, yPercent)),
            }
          : i
      )
    );
  };

  // Get interactions that should be visible at current time
  const getVisibleInteractions = () => {
    return interactions.filter((inter) => {
      const startTime = inter.time;
      const endTime = inter.time + inter.duration;
      return currentTime >= startTime && currentTime <= endTime;
    });
  };

  // Helper function to generate UUID
  // const generateUUID = () => {
  //   return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
  //     /[xy]/g,
  //     function (c) {
  //       const r = (Math.random() * 16) | 0;
  //       const v = c === "x" ? r : (r & 0x3) | 0x8;
  //       return v.toString(16);
  //     }
  //   );
  // };

  // Load JSZip dynamically
  const loadJSZip = () => {
    return new Promise((resolve, reject) => {
      if (typeof JSZip !== "undefined") {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  };

  // ZIP download function
  const downloadAsZip = async (files, filename) => {
    try {
      await loadJSZip();

      const zip = new JSZip();

      // Add files to zip
      Object.keys(files).forEach((filePath) => {
        const content = files[filePath];
        zip.file(filePath, JSON.stringify(content, null, 2));
      });

      // Generate zip file
      const zipBlob = await zip.generateAsync({ type: "blob" });

      // Download
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert(
        "H5P package downloaded! You can now upload this .h5p file to any H5P-compatible platform."
      );
    } catch (error) {
      console.error("Error creating ZIP:", error);
      alert("Error creating H5P package. Please make sure JSZip is available.");
    }
  };

  // Enhanced H5P export function
  // Enhanced H5P export function
  // Enhanced H5P export function - FIXED for h5p.org
  const exportFullH5P = async () => {
    if (!video) return alert("Please upload a video first");
    if (!interactions || interactions.length === 0)
      return alert("Add at least one interaction");

    try {
      await loadJSZip();
      const zip = new JSZip();

      // --- Root h5p.json ---
      const h5pJson = {
        title: "Interactive Video Example",
        language: "en",
        mainLibrary: "H5P.InteractiveVideo",
        embedTypes: ["div"],
        preloadedDependencies: [
          {
            machineName: "H5P.InteractiveVideo",
            majorVersion: 1,
            minorVersion: 22,
          },
          { machineName: "FontAwesome", majorVersion: 4, minorVersion: 5 },
          { machineName: "H5P.JoubelUI", majorVersion: 1, minorVersion: 3 },
          { machineName: "H5P.Transition", majorVersion: 1, minorVersion: 0 },
          { machineName: "H5P.Text", majorVersion: 1, minorVersion: 1 },
          {
            machineName: "H5P.SingleChoiceSet",
            majorVersion: 1,
            minorVersion: 11,
          },
          { machineName: "H5P.MultiChoice", majorVersion: 1, minorVersion: 14 },
        ],
      };
      zip.file("h5p.json", JSON.stringify(h5pJson, null, 2));

      // --- Content.json at root level ---
      const contentJson = {
        interactiveVideo: {
          video: {
            files: [
              {
                path: videoFileName,
                mime: "video/mp4",
              },
            ],
          },
          interactions: interactions.map((i) => ({
            x: Math.round(i.x),
            y: Math.round(i.y),
            duration: Math.round(i.duration * 1000),
            startTime: Math.round(i.time * 1000),
            width: 30,
            height: 30,
            pause: false,
            action:
              i.type === "note"
                ? {
                    library: "H5P.Text 1.1",
                    params: { text: `<p>${i.text}</p>` },
                    subContentId: generateUUID(),
                  }
                : i.type === "single-choice"
                ? {
                    library: "H5P.SingleChoiceSet 1.11",
                    params: {
                      choices: [
                        {
                          question: i.text,
                          answers: i.options.map((opt, index) => ({
                            text: opt,
                            correct: index === 0,
                          })),
                        },
                      ],
                    },
                    subContentId: generateUUID(),
                  }
                : i.type === "multiple-choice"
                ? {
                    library: "H5P.MultiChoice 1.14",
                    params: {
                      question: i.text,
                      answers: i.options.map((opt, index) => ({
                        text: opt,
                        correct: index === 0,
                      })),
                    },
                    subContentId: generateUUID(),
                  }
                : i.type === "link"
                ? {
                    library: "H5P.Text 1.1",
                    params: {
                      text: `<p><a href="${i.url}" target="_blank">${
                        i.text || i.url
                      }</a></p>`,
                    },
                    subContentId: generateUUID(),
                  }
                : null,
          })),
        },
      };

      zip.file("content.json", JSON.stringify(contentJson, null, 2));

      // --- Add video file directly to content path ---
      const videoBlob = await fetch(video).then((res) => res.blob());
      zip.file(`content/${videoFileName}`, videoBlob);

      // --- Add required library files ---
      await addLibraryFiles(zip);

      // --- Generate zip ---
      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
      });
      saveAs(blob, "interactive-video.h5p");

      alert("✅ H5P package ready! Upload this .h5p file to H5P.org or LMS.");
    } catch (error) {
      console.error("Error creating H5P package:", error);
      alert("Error creating H5P package: " + error.message);
    }
  };

  // Helper function to generate UUID
  function generateUUID() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
      /[xy]/g,
      function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c == "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      }
    );
  }

  // Function to add required library files
  async function addLibraryFiles(zip) {
    // H5P.InteractiveVideo
    const ivFolder = zip.folder("H5P.InteractiveVideo-1.22");
    ivFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Interactive Video",
          majorVersion: 1,
          minorVersion: 22,
          patchVersion: 7,
          runnable: 1,
          author: "Joubel",
          machineName: "H5P.InteractiveVideo",
          coreApi: { majorVersion: 1, minorVersion: 19 },
          preloadedDependencies: [
            { machineName: "H5P.Video", majorVersion: 1, minorVersion: 6 },
            { machineName: "H5P.Text", majorVersion: 1, minorVersion: 1 },
          ],
          editorDependencies: [
            {
              machineName: "H5PEditor.InteractiveVideo",
              majorVersion: 1,
              minorVersion: 23,
            },
          ],
        },
        null,
        2
      )
    );
    ivFolder.file("interactive-video.js", "// InteractiveVideo");
    ivFolder.file("interactive-video.css", "/* InteractiveVideo */");

    // FontAwesome
    const faFolder = zip.folder("FontAwesome-4.5");
    faFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Font Awesome",
          majorVersion: 4,
          minorVersion: 5,
          patchVersion: 4,
          runnable: 0,
          author: "Dave Gandy",
          machineName: "FontAwesome",
        },
        null,
        2
      )
    );
    faFolder.file("fonts/fontawesome-webfont.woff", "");
    faFolder.file("font-awesome.css", "/* FontAwesome */");

    // H5P.Text
    const textFolder = zip.folder("H5P.Text-1.1");
    textFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Text",
          majorVersion: 1,
          minorVersion: 1,
          patchVersion: 15,
          runnable: 0,
          author: "Joubel",
          machineName: "H5P.Text",
          coreApi: { majorVersion: 1, minorVersion: 3 },
        },
        null,
        2
      )
    );
    textFolder.file("text.js", "// Text");
    textFolder.file("text.css", "/* Text */");

    // H5P.SingleChoiceSet
    const scsFolder = zip.folder("H5P.SingleChoiceSet-1.11");
    scsFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Single Choice Set",
          majorVersion: 1,
          minorVersion: 11,
          patchVersion: 16,
          runnable: 1,
          author: "Joubel",
          machineName: "H5P.SingleChoiceSet",
          coreApi: { majorVersion: 1, minorVersion: 19 },
          preloadedDependencies: [
            { machineName: "H5P.Question", majorVersion: 1, minorVersion: 5 },
          ],
        },
        null,
        2
      )
    );
    scsFolder.file("single-choice-set.js", "// SingleChoiceSet");
    scsFolder.file("single-choice-set.css", "/* SingleChoiceSet */");

    // H5P.MultiChoice
    const mcFolder = zip.folder("H5P.MultiChoice-1.14");
    mcFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Multiple Choice",
          majorVersion: 1,
          minorVersion: 14,
          patchVersion: 20,
          runnable: 1,
          author: "Joubel",
          machineName: "H5P.MultiChoice",
          coreApi: { majorVersion: 1, minorVersion: 19 },
          preloadedDependencies: [
            { machineName: "H5P.Question", majorVersion: 1, minorVersion: 5 },
          ],
        },
        null,
        2
      )
    );
    mcFolder.file("multi-choice.js", "// MultiChoice");
    mcFolder.file("multi-choice.css", "/* MultiChoice */");

    // Required core libraries
    const joubelFolder = zip.folder("H5P.JoubelUI-1.3");
    joubelFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Joubel UI",
          majorVersion: 1,
          minorVersion: 3,
          patchVersion: 13,
          runnable: 0,
          author: "Joubel",
          machineName: "H5P.JoubelUI",
        },
        null,
        2
      )
    );
    joubelFolder.file("joubel-ui.js", "// JoubelUI");
    joubelFolder.file("joubel-ui.css", "/* JoubelUI */");

    const transitionFolder = zip.folder("H5P.Transition-1.0");
    transitionFolder.file(
      "library.json",
      JSON.stringify(
        {
          title: "Transition",
          majorVersion: 1,
          minorVersion: 0,
          patchVersion: 4,
          runnable: 0,
          author: "Joubel",
          machineName: "H5P.Transition",
        },
        null,
        2
      )
    );
    transitionFolder.file("transition.js", "// Transition");
  }

  // Add this to your InteractiveVideoEditor.js
  const exportForPlayer = () => {
    if (!videoFileName) {
      alert("Please upload a video first");
      return;
    }

    if (interactions.length === 0) {
      alert("Please add at least one interaction");
      return;
    }

    const exportData = {
      version: "1.0",
      videoFile: videoFileName,
      duration: duration,
      interactions: interactions.map((interaction) => ({
        id: interaction.id,
        type: interaction.type,
        text: interaction.text,
        time: interaction.time,
        duration: interaction.duration,
        x: interaction.x,
        y: interaction.y,
        options: interaction.options,
        url: interaction.url,
      })),
      metadata: {
        title: "Interactive Video",
        created: new Date().toISOString(),
        totalInteractions: interactions.length,
      },
    };

    // Create and download the export file
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "interactive-video-project.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert(
      "Project exported! You can now load this file in the Interactive Video Player."
    );
  };

  // Fixed H5P package download function
  const downloadH5PPackage = async (
    h5pJson,
    contentJson,
    videoFile,
    filename
  ) => {
    await loadJSZip();
    const zip = new JSZip();

    zip.file("h5p.json", JSON.stringify(h5pJson, null, 2));
    const contentFolder = zip.folder("content");
    contentFolder.file("content.json", JSON.stringify(contentJson, null, 2));

    // Add video to content folder
    const videoBlob = await fetch(videoFile).then((res) => res.blob());
    contentFolder.file(videoFileName, videoBlob);

    const zipBlob = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
    });
    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Updated ZIP download function for H5P
  const downloadAsH5PZip = async (h5pJson, contentJson, filename) => {
    try {
      await loadJSZip();

      const zip = new JSZip();

      // Add h5p.json to root
      zip.file("h5p.json", JSON.stringify(h5pJson, null, 2));

      // Add content.json to content folder
      const contentFolder = zip.folder("content");
      contentFolder.file("content.json", JSON.stringify(contentJson, null, 2));

      // Generate zip file
      const zipBlob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: {
          level: 6,
        },
      });

      // Download
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert(
        "H5P package downloaded successfully! You can now upload this .h5p file to h5p.org or any H5P-compatible platform."
      );
    } catch (error) {
      console.error("Error creating H5P package:", error);
      alert("Error creating H5P package: " + error.message);
    }
  };

  // Export to H5P format
  const exportToH5P = () => {
    if (!videoFileName) {
      alert("Please upload a video first");
      return;
    }

    if (interactions.length === 0) {
      alert("Please add at least one interaction");
      return;
    }

    const h5pData = {
      title: "Interactive Video",
      language: "en",
      mainLibrary: "H5P.InteractiveVideo",
      preloadedDependencies: [
        {
          machineName: "H5P.InteractiveVideo",
          majorVersion: 1,
          minorVersion: 22,
        },
        {
          machineName: "FontAwesome",
          majorVersion: 4,
          minorVersion: 5,
        },
        {
          machineName: "H5P.JoubelUI",
          majorVersion: 1,
          minorVersion: 3,
        },
      ],
      embedTypes: ["div"],
      interactiveVideo: {
        video: {
          files: [
            {
              path: videoFileName,
              mime: "video/mp4",
              copyright: {
                license: "U",
              },
            },
          ],
        },
        interactions: interactions.map((interaction) => {
          const baseInteraction = {
            x: Math.round(interaction.x),
            y: Math.round(interaction.y),
            duration: Math.round(interaction.duration * 1000),
            startTime: Math.round(interaction.time * 1000),
            pause: false,
          };

          switch (interaction.type) {
            case "single-choice":
              return {
                ...baseInteraction,
                action: {
                  library: "H5P.SingleChoiceSet",
                  params: {
                    choices: [
                      {
                        question: interaction.text,
                        answers: interaction.options.map((option, index) => ({
                          text: option,
                          correct: index === 0,
                        })),
                      },
                    ],
                  },
                  subContentId: `${Date.now()}-${interaction.id}`,
                },
              };

            case "multiple-choice":
              return {
                ...baseInteraction,
                action: {
                  library: "H5P.MultiChoice",
                  params: {
                    question: interaction.text,
                    answers: interaction.options.map((option, index) => ({
                      text: option,
                      correct: index === 0,
                    })),
                    behaviour: {
                      enableRetry: true,
                      enableSolutionsButton: true,
                      singlePoint: false,
                      randomAnswers: false,
                      showSolutionsRequiresInput: true,
                      autoCheck: false,
                      passPercentage: 100,
                      showScorePoints: true,
                    },
                  },
                  subContentId: `${Date.now()}-${interaction.id}`,
                },
              };

            case "note":
              return {
                ...baseInteraction,
                action: {
                  library: "H5P.Text",
                  params: {
                    text: `<p><strong>Note:</strong> ${interaction.text}</p>`,
                  },
                  subContentId: `${Date.now()}-${interaction.id}`,
                },
              };

            case "link":
              return {
                ...baseInteraction,
                action: {
                  library: "H5P.Text",
                  params: {
                    text: `<p><a href="${interaction.url}" target="_blank">${
                      interaction.text || interaction.url
                    }</a></p>`,
                  },
                  subContentId: `${Date.now()}-${interaction.id}`,
                },
              };

            default:
              return baseInteraction;
          }
        }),
        summary: {
          task: {
            library: "H5P.Summary",
            params: {
              intro: "Finished!",
              summary: "You have completed the video.",
              overallFeedback: [
                {
                  from: 0,
                  to: 100,
                },
              ],
            },
            subContentId: `${Date.now()}-summary`,
          },
        },
        displayAsButton: false,
        autoPlay: false,
        fit: false,
        startScreenOptions: {
          title: "Interactive Video",
          hideStartTitle: false,
          shortStartDescription: "",
        },
        textTrack: {
          files: [],
        },
        endscreen: true,
        l10n: {
          interaction: "Interaction",
          play: "Play",
          pause: "Pause",
          mute: "Mute",
          quality: "Quality",
          unmute: "Unmute",
          fullscreen: "Fullscreen",
          exitFullscreen: "Exit Fullscreen",
          summary: "Summary",
          bookmarks: "Bookmarks",
          endscreen: "Endscreen",
          defaultAdaptivitySeekLabel: "Continue",
          continueWithVideo: "Continue with video",
          back: "Back",
          next: "Next",
          navigation: "Navigation",
          navigationHint:
            "Use tab and shift+tab to navigate between the choices. Use enter to choose the selected choice.",
          close: "Close",
          video: "Video",
          volume: "Volume",
          rewind: "Rewind",
          forward: "Forward",
          progressBar: "Progress bar",
          progress: "Progress",
        },
      },
    };

    // Create and download the H5P JSON file
    const dataStr = JSON.stringify(h5pData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "interactive-video.h5p.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Also show the JSON in console for debugging
    console.log("H5P Export Data:", h5pData);
  };

  return (
    <div style={{ padding: 20, maxWidth: 1000, margin: "0 auto" }}>
      <h1>Interactive Video Editor</h1>

      <div
        style={{
          marginBottom: 20,
          display: "flex",
          gap: 10,
          alignItems: "center",
        }}
      >
        <input type="file" accept="video/*" onChange={handleFileUpload} />
        {videoFileName && (
          <span style={{ color: "#666" }}>Loaded: {videoFileName}</span>
        )}
      </div>

      {/* Export Buttons */}
      {interactions.length > 0 && (
        <div
          style={{
            marginBottom: 20,
            padding: 15,
            background: "#e7f3ff",
            borderRadius: 6,
          }}
        >
          <h3>Export Options</h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={exportToH5P}
              style={{
                padding: "10px 20px",
                background: "#28a745",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Export as H5P JSON
            </button>
            <button
              onClick={exportFullH5P}
              style={{
                padding: "10px 20px",
                background: "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Export as H5P Package
            </button>
            <button
              onClick={exportForPlayer}
              style={{
                padding: "10px 20px",
                background: "#6f42c1",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Export for Player
            </button>
          </div>
          <p style={{ fontSize: 12, color: "#666", marginTop: 8 }}>
            • H5P JSON: For import into H5P-compatible systems
            <br />• H5P Package: Full .h5p file for direct upload to LMS
            platforms
          </p>
        </div>
      )}

      {/* Debug Info */}
      <div
        style={{
          marginBottom: 10,
          padding: 10,
          background: "#f8f9fa",
          borderRadius: 4,
          border: "1px solid #e9ecef",
        }}
      >
        <p>
          <strong>Debug Info:</strong>
        </p>
        <p>
          Current Time: <strong>{currentTime.toFixed(2)}s</strong>
        </p>
        <p>
          Duration: <strong>{duration.toFixed(2)}s</strong>
        </p>
        <p>
          Video Loaded: <strong>{video ? "Yes" : "No"}</strong>
        </p>
        <p>
          Interactions: <strong>{interactions.length}</strong>
        </p>
        <p>
          Visible Interactions:{" "}
          <strong>{getVisibleInteractions().length}</strong>
        </p>
      </div>

      {/* Video Player */}
      {video && (
        <VideoPlayer
          video={video}
          videoRef={videoRef}
          interactions={getVisibleInteractions()}
          responses={responses}
          setResponses={setResponses}
          updateInteractionPosition={updateInteractionPosition}
        />
      )}

      {/* Timeline */}
      {duration > 0 && (
        <Timeline
          duration={duration}
          interactions={interactions}
          currentTime={currentTime}
          jumpToTime={jumpToTime}
          moveInteraction={moveInteraction}
        />
      )}

      {/* Add Interaction Form */}
      <div
        style={{
          marginTop: 30,
          padding: 20,
          border: "1px solid #ddd",
          borderRadius: 8,
          background: "#f9f9f9",
        }}
      >
        <h3>Add Interaction at Current Time ({currentTime.toFixed(2)}s)</h3>

        {/* Interaction Type */}
        <div style={{ marginBottom: 15 }}>
          <label
            style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
          >
            Interaction Type:
          </label>
          <select
            value={newInteraction.type}
            onChange={(e) =>
              setNewInteraction({
                ...newInteraction,
                type: e.target.value,
                options: e.target.value.includes("choice") ? [""] : [],
                url: e.target.value === "link" ? newInteraction.url : "",
              })
            }
            style={{
              padding: "8px 12px",
              borderRadius: 4,
              border: "1px solid #ccc",
              width: "100%",
              maxWidth: "300px",
            }}
          >
            <option value="single-choice">Single Choice Question</option>
            <option value="multiple-choice">Multiple Choice Question</option>
            <option value="note">Note</option>
            <option value="link">Link</option>
          </select>
        </div>

        {/* Interaction Duration */}
        <div style={{ marginBottom: 15 }}>
          <label
            style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
          >
            Display Duration (seconds):
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <input
              type="range"
              min="1"
              max="60"
              step="1"
              value={newInteraction.duration}
              onChange={(e) =>
                setNewInteraction({
                  ...newInteraction,
                  duration: parseInt(e.target.value),
                })
              }
              style={{
                flex: 1,
                maxWidth: "300px",
              }}
            />
            <span style={{ minWidth: "40px", fontWeight: "bold" }}>
              {newInteraction.duration}s
            </span>
          </div>
          <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
            How long the interaction will stay visible (1-60 seconds)
          </div>
        </div>

        {/* Interaction Text */}
        <div style={{ marginBottom: 15 }}>
          <label
            style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
          >
            {newInteraction.type === "note"
              ? "Note Text:"
              : newInteraction.type === "link"
              ? "Link Text:"
              : "Question Text:"}
          </label>
          <input
            type="text"
            value={newInteraction.text}
            onChange={(e) =>
              setNewInteraction({ ...newInteraction, text: e.target.value })
            }
            placeholder={
              newInteraction.type === "note"
                ? "Enter your note here..."
                : newInteraction.type === "link"
                ? "Enter link text..."
                : "Enter your question here..."
            }
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: 4,
              border: "1px solid #ccc",
            }}
          />
        </div>

        {/* Options for choice types */}
        {(newInteraction.type === "single-choice" ||
          newInteraction.type === "multiple-choice") && (
          <div style={{ marginBottom: 15 }}>
            <label
              style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
            >
              Options:
            </label>
            {newInteraction.options.map((option, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  marginBottom: 8,
                  gap: 8,
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: 4,
                    border: "1px solid #ccc",
                  }}
                />
                {newInteraction.options.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    style={{
                      padding: "8px 12px",
                      background: "#ff4444",
                      color: "white",
                      border: "none",
                      borderRadius: 4,
                      cursor: "pointer",
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addOption}
              style={{
                padding: "8px 16px",
                background: "#28a745",
                color: "white",
                border: "none",
                borderRadius: 4,
                cursor: "pointer",
              }}
            >
              Add Option
            </button>
          </div>
        )}

        {/* URL for link type */}
        {newInteraction.type === "link" && (
          <div style={{ marginBottom: 15 }}>
            <label
              style={{ display: "block", marginBottom: 5, fontWeight: "bold" }}
            >
              URL:
            </label>
            <input
              type="url"
              value={newInteraction.url}
              onChange={(e) =>
                setNewInteraction({ ...newInteraction, url: e.target.value })
              }
              placeholder="https://example.com"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 4,
                border: "1px solid #ccc",
              }}
            />
          </div>
        )}

        <button
          onClick={addInteraction}
          style={{
            padding: "12px 24px",
            background: "#007acc",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 16,
            fontWeight: "bold",
          }}
        >
          Add Interaction ({newInteraction.duration}s display)
        </button>
      </div>

      {/* Current Interactions List */}
      <div style={{ marginTop: 30 }}>
        <h3>Current Interactions ({interactions.length})</h3>
        {interactions.length === 0 ? (
          <p style={{ color: "#666", fontStyle: "italic" }}>
            No interactions added yet
          </p>
        ) : (
          interactions.map((interaction, index) => {
            const isVisible = getVisibleInteractions().some(
              (inter) => inter.id === interaction.id
            );
            return (
              <div
                key={interaction.id}
                style={{
                  border: "1px solid #ddd",
                  padding: 15,
                  margin: "10px 0",
                  borderRadius: 6,
                  background: isVisible ? "#f0f8ff" : "white",
                  borderLeft: `4px solid ${isVisible ? "#007acc" : "#ddd"}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p>
                      <strong>Time:</strong> {interaction.time.toFixed(2)}s
                      {" → "}
                      {(interaction.time + interaction.duration).toFixed(2)}s (
                      {interaction.duration}s)
                    </p>
                    <p>
                      <strong>Type:</strong> {interaction.type}
                      {isVisible && (
                        <span style={{ color: "#28a745", marginLeft: 8 }}>
                          ● Visible now
                        </span>
                      )}
                    </p>
                    <p>
                      <strong>Text:</strong> {interaction.text}
                    </p>
                    {interaction.options && interaction.options.length > 0 && (
                      <p>
                        <strong>Options:</strong>{" "}
                        {interaction.options.join(", ")}
                      </p>
                    )}
                    {interaction.url && (
                      <p>
                        <strong>URL:</strong> {interaction.url}
                      </p>
                    )}
                    <p>
                      <strong>Position:</strong> {interaction.x.toFixed(1)}%,{" "}
                      {interaction.y.toFixed(1)}%
                    </p>
                    {responses[interaction.id] && (
                      <p>
                        <strong>Response:</strong>{" "}
                        {Array.isArray(responses[interaction.id])
                          ? responses[interaction.id].join(", ")
                          : responses[interaction.id]}
                      </p>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      flexDirection: "column",
                    }}
                  >
                    <button
                      onClick={() => jumpToTime(interaction.time)}
                      style={{
                        padding: "8px 16px",
                        background: "#17a2b8",
                        color: "white",
                        border: "none",
                        borderRadius: 4,
                        cursor: "pointer",
                      }}
                    >
                      Jump to Start
                    </button>
                    <button
                      onClick={() =>
                        setInteractions(
                          interactions.filter((_, i) => i !== index)
                        )
                      }
                      style={{
                        padding: "8px 16px",
                        background: "#dc3545",
                        color: "white",
                        border: "none",
                        borderRadius: 4,
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
