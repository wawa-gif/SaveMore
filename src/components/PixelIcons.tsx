import React from "react";
import type { SeasonThemeId } from "@/lib/types";

export type PixelIconName =
  | "dashboard"
  | "transactions"
  | "goals"
  | "wishlist"
  | "insights"
  | "planner"
  | "settings"
  | "sun"
  | "moon"
  | "coin"
  | "jar"
  | "sparkle"
  | "search"
  | "check"
  | "alert"
  | "arrow-in"
  | "arrow-out"
  | "music"
  | "music-off"
  | "volume"
  | "flame";

export function PixelCoffeeMug({
  size = 28,
  steaming = true,
  className = "",
}: {
  size?: number;
  steaming?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      className={className ? `pixel-mug ${className}` : "pixel-mug"}
      aria-hidden="true"
    >
      {steaming && (
        <>
          <rect className="pixel-steam-1" x="5" y="1" width="1" height="2" fill="#d4bc98" />
          <rect className="pixel-steam-2" x="8" y="0" width="1" height="3" fill="#e7d4b3" />
          <rect className="pixel-steam-3" x="10" y="2" width="1" height="2" fill="#d4bc98" />
        </>
      )}
      {/* Rim & cup body outline */}
      <rect x="3" y="5" width="9" height="1" fill="#3a2215" />
      <rect x="3" y="6" width="1" height="6" fill="#3a2215" />
      <rect x="11" y="6" width="1" height="6" fill="#3a2215" />
      <rect x="4" y="12" width="7" height="1" fill="#3a2215" />

      {/* Handle */}
      <rect x="12" y="7" width="2" height="1" fill="#3a2215" />
      <rect x="14" y="8" width="1" height="2" fill="#3a2215" />
      <rect x="12" y="10" width="2" height="1" fill="#3a2215" />
      <rect x="12" y="8" width="2" height="2" fill="#fff9ec" />

      {/* Ceramic mug fill */}
      <rect x="4" y="6" width="7" height="6" fill="#fff9ec" />
      <rect x="4" y="11" width="7" height="1" fill="#e7d4b3" />

      {/* Coffee & crema */}
      <rect x="4" y="6" width="7" height="1" fill="#bf6234" />
      <rect x="5" y="6" width="2" height="1" fill="#f3e8d2" />

      {/* Cozy pixel heart on mug */}
      <rect x="6" y="8" width="1" height="1" fill="#bd4842" />
      <rect x="8" y="8" width="1" height="1" fill="#bd4842" />
      <rect x="6" y="9" width="3" height="1" fill="#bd4842" />
      <rect x="7" y="10" width="1" height="1" fill="#bd4842" />

      {/* Saucer */}
      <rect x="2" y="13" width="11" height="1" fill="#3a2215" />
      <rect x="3" y="14" width="9" height="1" fill="#765742" />
    </svg>
  );
}

export function CafeAwningBar({ className = "" }: { className?: string }) {
  return <div className={className ? `cafe-awning ${className}` : "cafe-awning"} aria-hidden="true" />;
}

export function CafeAmbientMotes({ season }: { season: SeasonThemeId }) {
  return (
    <div className="cafe-motes" data-season={season} aria-hidden="true">
      <span className="mote-1" />
      <span className="mote-2" />
      <span className="mote-3" />
      <span className="mote-4" />
      <span className="mote-5" />
      <span className="mote-6" />
      <span className="mote-7" />
      <span className="mote-8" />
    </div>
  );
}

export function SeasonBadgeIcon({
  season,
  size = 14,
}: {
  season: SeasonThemeId;
  size?: number;
}) {
  switch (season) {
    case "spring":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="6" y="2" width="4" height="3" fill="#f08eb0" />
          <rect x="6" y="11" width="4" height="3" fill="#f08eb0" />
          <rect x="2" y="6" width="3" height="4" fill="#f08eb0" />
          <rect x="11" y="6" width="3" height="4" fill="#f08eb0" />
          <rect x="6" y="6" width="4" height="4" fill="#f5c35b" />
        </svg>
      );
    case "summer":
      return <PixelIcon name="sun" size={size} />;
    case "autumn":
    case "thanksgiving":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="7" y="2" width="2" height="3" fill="#e87d44" />
          <rect x="4" y="5" width="8" height="3" fill="#e87d44" />
          <rect x="3" y="7" width="10" height="3" fill="#df9a2f" />
          <rect x="5" y="10" width="6" height="2" fill="#c85a28" />
          <rect x="7" y="12" width="2" height="2" fill="#765742" />
        </svg>
      );
    case "winter":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="7" y="2" width="2" height="12" fill="#8cc4f0" />
          <rect x="2" y="7" width="12" height="2" fill="#8cc4f0" />
          <rect x="4" y="4" width="2" height="2" fill="#d9eeff" />
          <rect x="10" y="4" width="2" height="2" fill="#d9eeff" />
          <rect x="4" y="10" width="2" height="2" fill="#d9eeff" />
          <rect x="10" y="10" width="2" height="2" fill="#d9eeff" />
        </svg>
      );
    case "christmas":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="7" y="1" width="2" height="2" fill="#f2c14e" />
          <rect x="6" y="3" width="4" height="2" fill="#4f9e6d" />
          <rect x="4" y="5" width="8" height="3" fill="#3a8558" />
          <rect x="3" y="8" width="10" height="3" fill="#2e7d4f" />
          <rect x="6" y="6" width="1" height="1" fill="#e86464" />
          <rect x="9" y="9" width="1" height="1" fill="#f2c14e" />
          <rect x="7" y="11" width="2" height="3" fill="#765742" />
        </svg>
      );
    case "halloween":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="7" y="2" width="2" height="2" fill="#6bd193" />
          <rect x="4" y="4" width="8" height="2" fill="#f58634" />
          <rect x="3" y="6" width="10" height="6" fill="#d9621e" />
          <rect x="4" y="12" width="8" height="2" fill="#b84a16" />
          <rect x="5" y="7" width="2" height="2" fill="#f5c35b" />
          <rect x="9" y="7" width="2" height="2" fill="#f5c35b" />
          <rect x="6" y="10" width="4" height="1" fill="#f5c35b" />
        </svg>
      );
    case "valentines":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
          <rect x="3" y="4" width="4" height="2" fill="#f0739a" />
          <rect x="9" y="4" width="4" height="2" fill="#f0739a" />
          <rect x="2" y="6" width="12" height="3" fill="#f0739a" />
          <rect x="4" y="9" width="8" height="2" fill="#c94b72" />
          <rect x="6" y="11" width="4" height="2" fill="#c94b72" />
          <rect x="7" y="13" width="2" height="1" fill="#c94b72" />
        </svg>
      );
    case "new-year":
      return <PixelIcon name="sparkle" size={size} />;
  }
}

export function PixelIcon({
  name,
  size = 16,
  className = "",
}: {
  name: PixelIconName;
  size?: number;
  className?: string;
}) {
  const cls = className ? `pixel-icon ${className}` : "pixel-icon";

  switch (name) {
    case "dashboard":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" fill="currentColor" fillOpacity="0.14" />
          <rect x="2" y="2" width="12" height="2" fill="currentColor" />
          <rect x="2" y="13" width="12" height="1" fill="currentColor" />
          <rect x="2" y="2" width="1" height="12" fill="currentColor" />
          <rect x="13" y="2" width="1" height="12" fill="currentColor" />
          <rect x="4" y="6" width="3" height="3" fill="currentColor" />
          <rect x="9" y="6" width="3" height="2" fill="currentColor" />
          <rect x="4" y="10" width="8" height="2" fill="currentColor" />
        </svg>
      );

    case "transactions":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="3" y="1" width="10" height="1" fill="currentColor" />
          <rect x="3" y="1" width="1" height="13" fill="currentColor" />
          <rect x="12" y="1" width="1" height="13" fill="currentColor" />
          <rect x="4" y="14" width="2" height="1" fill="currentColor" />
          <rect x="7" y="14" width="2" height="1" fill="currentColor" />
          <rect x="10" y="14" width="2" height="1" fill="currentColor" />
          <rect x="5" y="4" width="6" height="1" fill="currentColor" />
          <rect x="5" y="7" width="4" height="1" fill="currentColor" />
          <rect x="5" y="10" width="6" height="1" fill="currentColor" />
        </svg>
      );

    case "goals":
    case "jar":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="5" y="2" width="6" height="2" fill="currentColor" />
          <rect x="4" y="4" width="8" height="1" fill="currentColor" />
          <rect x="3" y="5" width="1" height="8" fill="currentColor" />
          <rect x="12" y="5" width="1" height="8" fill="currentColor" />
          <rect x="4" y="13" width="8" height="1" fill="currentColor" />
          <rect x="5" y="9" width="6" height="3" fill="currentColor" fillOpacity="0.35" />
          <rect x="7" y="6" width="2" height="2" fill="currentColor" />
        </svg>
      );

    case "wishlist":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="3" y="3" width="4" height="1" fill="currentColor" />
          <rect x="9" y="3" width="4" height="1" fill="currentColor" />
          <rect x="2" y="4" width="6" height="3" fill="currentColor" />
          <rect x="8" y="4" width="6" height="3" fill="currentColor" />
          <rect x="3" y="7" width="10" height="2" fill="currentColor" />
          <rect x="4" y="9" width="8" height="2" fill="currentColor" />
          <rect x="6" y="11" width="4" height="2" fill="currentColor" />
          <rect x="7" y="13" width="2" height="1" fill="currentColor" />
        </svg>
      );

    case "insights":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="13" width="12" height="1" fill="currentColor" />
          <rect x="3" y="8" width="2" height="5" fill="currentColor" />
          <rect x="7" y="5" width="2" height="8" fill="currentColor" />
          <rect x="11" y="3" width="2" height="10" fill="currentColor" />
        </svg>
      );

    case "planner":
    case "sparkle":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="7" y="1" width="2" height="14" fill="currentColor" />
          <rect x="1" y="7" width="14" height="2" fill="currentColor" />
          <rect x="5" y="5" width="6" height="6" fill="currentColor" />
          <rect x="4" y="6" width="8" height="4" fill="currentColor" />
          <rect x="6" y="4" width="4" height="8" fill="currentColor" />
          <rect x="2" y="2" width="2" height="2" fill="currentColor" fillOpacity="0.65" />
          <rect x="12" y="12" width="2" height="2" fill="currentColor" fillOpacity="0.65" />
        </svg>
      );

    case "settings":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="6" y="2" width="4" height="2" fill="currentColor" />
          <rect x="6" y="12" width="4" height="2" fill="currentColor" />
          <rect x="2" y="6" width="2" height="4" fill="currentColor" />
          <rect x="12" y="6" width="2" height="4" fill="currentColor" />
          <rect x="4" y="4" width="8" height="8" fill="currentColor" />
          <rect x="6" y="6" width="4" height="4" fill="#fff9ec" fillOpacity="0.7" />
        </svg>
      );

    case "sun":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="7" y="1" width="2" height="2" fill="currentColor" />
          <rect x="7" y="13" width="2" height="2" fill="currentColor" />
          <rect x="1" y="7" width="2" height="2" fill="currentColor" />
          <rect x="13" y="7" width="2" height="2" fill="currentColor" />
          <rect x="3" y="3" width="2" height="2" fill="currentColor" />
          <rect x="11" y="3" width="2" height="2" fill="currentColor" />
          <rect x="3" y="11" width="2" height="2" fill="currentColor" />
          <rect x="11" y="11" width="2" height="2" fill="currentColor" />
          <rect x="5" y="5" width="6" height="6" fill="currentColor" />
        </svg>
      );

    case "moon":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="5" y="2" width="5" height="2" fill="currentColor" />
          <rect x="3" y="4" width="4" height="2" fill="currentColor" />
          <rect x="3" y="6" width="3" height="4" fill="currentColor" />
          <rect x="3" y="10" width="4" height="2" fill="currentColor" />
          <rect x="5" y="12" width="6" height="2" fill="currentColor" />
          <rect x="10" y="11" width="2" height="1" fill="currentColor" />
          <rect x="11" y="4" width="2" height="2" fill="currentColor" fillOpacity="0.65" />
        </svg>
      );

    case "coin":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="5" y="2" width="6" height="1" fill="currentColor" />
          <rect x="3" y="3" width="10" height="10" fill="currentColor" fillOpacity="0.25" />
          <rect x="3" y="3" width="2" height="10" fill="currentColor" />
          <rect x="11" y="3" width="2" height="10" fill="currentColor" />
          <rect x="5" y="13" width="6" height="1" fill="currentColor" />
          <rect x="7" y="5" width="2" height="6" fill="currentColor" />
        </svg>
      );

    case "search":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="4" y="2" width="5" height="1" fill="currentColor" />
          <rect x="3" y="3" width="1" height="5" fill="currentColor" />
          <rect x="9" y="3" width="1" height="5" fill="currentColor" />
          <rect x="4" y="8" width="5" height="1" fill="currentColor" />
          <rect x="9" y="9" width="2" height="2" fill="currentColor" />
          <rect x="11" y="11" width="2" height="2" fill="currentColor" />
          <rect x="13" y="13" width="1" height="1" fill="currentColor" />
        </svg>
      );

    case "check":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="12" y="3" width="2" height="2" fill="currentColor" />
          <rect x="10" y="5" width="2" height="2" fill="currentColor" />
          <rect x="8" y="7" width="2" height="2" fill="currentColor" />
          <rect x="6" y="9" width="2" height="2" fill="currentColor" />
          <rect x="4" y="8" width="2" height="2" fill="currentColor" />
          <rect x="2" y="6" width="2" height="2" fill="currentColor" />
        </svg>
      );

    case "alert":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="7" y="2" width="2" height="7" fill="currentColor" />
          <rect x="7" y="11" width="2" height="3" fill="currentColor" />
        </svg>
      );

    case "arrow-in":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="11" y="3" width="2" height="2" fill="currentColor" />
          <rect x="9" y="5" width="2" height="2" fill="currentColor" />
          <rect x="7" y="7" width="2" height="2" fill="currentColor" />
          <rect x="4" y="6" width="2" height="6" fill="currentColor" />
          <rect x="4" y="10" width="6" height="2" fill="currentColor" />
        </svg>
      );

    case "arrow-out":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="6" y="4" width="6" height="2" fill="currentColor" />
          <rect x="10" y="4" width="2" height="6" fill="currentColor" />
          <rect x="7" y="7" width="2" height="2" fill="currentColor" />
          <rect x="5" y="9" width="2" height="2" fill="currentColor" />
          <rect x="3" y="11" width="2" height="2" fill="currentColor" />
        </svg>
      );

    case "music":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="6" y="2" width="8" height="2" fill="currentColor" />
          <rect x="6" y="4" width="2" height="7" fill="currentColor" />
          <rect x="12" y="4" width="2" height="6" fill="currentColor" />
          <rect x="3" y="10" width="5" height="3" fill="currentColor" />
          <rect x="9" y="9" width="5" height="3" fill="currentColor" />
        </svg>
      );

    case "music-off":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="6" y="2" width="7" height="2" fill="currentColor" fillOpacity="0.45" />
          <rect x="6" y="4" width="2" height="6" fill="currentColor" fillOpacity="0.45" />
          <rect x="11" y="4" width="2" height="5" fill="currentColor" fillOpacity="0.45" />
          <rect x="3" y="10" width="4" height="3" fill="currentColor" fillOpacity="0.45" />
          <rect x="2" y="2" width="2" height="2" fill="currentColor" />
          <rect x="4" y="4" width="2" height="2" fill="currentColor" />
          <rect x="6" y="6" width="2" height="2" fill="currentColor" />
          <rect x="8" y="8" width="2" height="2" fill="currentColor" />
          <rect x="10" y="10" width="2" height="2" fill="currentColor" />
          <rect x="12" y="12" width="2" height="2" fill="currentColor" />
        </svg>
      );

    case "volume":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="6" width="3" height="4" fill="currentColor" />
          <rect x="5" y="4" width="2" height="8" fill="currentColor" />
          <rect x="7" y="2" width="2" height="12" fill="currentColor" />
          <rect x="11" y="5" width="1" height="6" fill="currentColor" />
          <rect x="13" y="3" width="1" height="10" fill="currentColor" />
        </svg>
      );

    case "flame":
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="7" y="1" width="2" height="2" fill="#f5c35b" />
          <rect x="6" y="3" width="4" height="2" fill="#e88e54" />
          <rect x="4" y="5" width="8" height="3" fill="#e87d44" />
          <rect x="3" y="8" width="10" height="4" fill="#d9621e" />
          <rect x="5" y="12" width="6" height="2" fill="#bf4826" />
          <rect x="6" y="7" width="4" height="4" fill="#f5c35b" />
          <rect x="7" y="9" width="2" height="3" fill="#fff9ec" />
        </svg>
      );
  }
}

export function PixelEqualizer({ active }: { active: boolean }) {
  return (
    <span className={active ? "eq-bars active" : "eq-bars"} aria-hidden="true">
      <i className="eq-1" />
      <i className="eq-2" />
      <i className="eq-3" />
    </span>
  );
}
