"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Volume2 } from "lucide-react";

const FILM = "/assets/home/buzingbee-film";

/**
 * Brand film: grows from small to full width as it scrolls in, plays (muted, as browsers
 * require) while at least half of it is on screen and pauses when it leaves.
 * With prefers-reduced-motion it stays full size and waits for the visitor to press play.
 */
export default function BrandFilm() {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  // 0 when the frame's top enters the screen, 1 when its bottom does
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.5, 1]);

  useEffect(() => {
    const frame = frameRef.current;
    const video = videoRef.current;
    if (!frame || !video) return;
    // whether to play on the next entry: false once the visitor has paused it themselves
    let resume = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting === visible) return;
        visible = entry.isIntersecting;
        if (visible) {
          if (resume) video.play().catch(() => {}); // blocked (e.g. low power mode): the poster and controls stay
        } else {
          resume = !video.paused;
          video.pause();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const playWithSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    video.play().catch(() => {});
  };

  return (
    <section aria-label="BuzingBee brand film" className="overflow-hidden bg-paper py-10 lg:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        {/* the frame keeps its full size, so the scroll and visibility maths ignore the scaling inside;
            the width cap lets the whole film fit under the header on short screens */}
        <div ref={frameRef} className="relative mx-auto aspect-video max-w-[min(1200px,calc((100svh-130px)*16/9))]">
          <motion.div
            style={{ scale }}
            className="relative h-full w-full overflow-hidden rounded-2xl bg-[#12141c] shadow-[0_24px_60px_rgba(18,20,28,0.18)] motion-reduce:!transform-none lg:rounded-[28px]"
          >
            <video
              ref={videoRef}
              muted
              loop
              playsInline
              controls
              preload="none"
              poster={`${FILM}-poster.webp`}
              onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
              className="h-full w-full object-cover"
            >
              {/* 1080p AV1 for larger screens; 720p H.264 for phones and browsers without AV1 */}
              <source src={`${FILM}.webm`} type='video/webm; codecs="av01.0.08M.08, opus"' media="(min-width: 768px)" />
              <source src={`${FILM}.mp4`} type="video/mp4" />
            </video>
            {muted && (
              <button
                type="button"
                onClick={playWithSound}
                className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-full bg-[#fdb905] p-3 text-[13px] sm:px-4 sm:py-2 font-semibold text-[#12141c] shadow-lg transition-colors hover:bg-[#f0ad00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:right-5 lg:top-5 lg:text-[14px]"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                {/* phones show only the speaker, so the button covers less of the film */}
                <span className="max-sm:sr-only">Play with sound</span>
              </button>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
