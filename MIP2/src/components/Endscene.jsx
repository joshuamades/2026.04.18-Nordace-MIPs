import { useEffect, useRef, useState } from "react";
import landscapeVideo from "../images/landscape_endcard.mp4";
import portraitVideo from "../images/portrait_endscene.mp4";
import endcardSfx from "../images/endcard.mp3";

export const Endscene = () => {
  const [isLandscape, setIsLandscape] = useState(
    typeof window !== "undefined"
      ? window.matchMedia("(orientation: landscape)").matches
      : false
  );
  const audioRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(orientation: landscape)");
    const handler = (e) => setIsLandscape(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  useEffect(() => {
    const audio = new Audio(endcardSfx);
    audio.volume = 0.8;
    audioRef.current = audio;
    audio.play().catch(() => {});
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const handleCTA = () => {
    const mraid = window.mraid || {};
    if (mraid.open && typeof mraid.open === "function") {
      mraid.open();
    } else {
      window.open();
    }
  };

  return (
    <div
      className="absolute inset-0 flex items-center justify-center select-none bg-black cursor-pointer overflow-hidden"
      onClick={handleCTA}
    >
      <video
        key={isLandscape ? "landscape" : "portrait"}
        className="w-full h-full object-cover block"
        src={isLandscape ? landscapeVideo : portraitVideo}
        autoPlay
        loop
        muted
        playsInline
      />
    </div>
  );
};

export default Endscene;
