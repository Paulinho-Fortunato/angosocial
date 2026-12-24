import type { CanvasDoc, CanvasElement } from "@/lib/types";
import { getGraphic, gradientEndpoints } from "@/lib/graphics";
import { IconVerified } from "@/components/icons";

/**
 * Renderiza um documento de canvas (JSON) em qualquer tamanho,
 * usando unidades de container query para escalar sem JavaScript.
 */
export function CanvasRenderer({
  doc,
  width = 1080,
  height = 1080,
  className,
  priority,
}: {
  doc: CanvasDoc;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const cqw = (px: number) => `${((px / width) * 100).toFixed(4)}cqw`;
  const pctX = (px: number) => `${((px / width) * 100).toFixed(4)}%`;
  const pctY = (px: number) => `${((px / height) * 100).toFixed(4)}%`;

  return (
    <div
      className={`canvas-cq ${className ?? ""}`}
      style={{ aspectRatio: `${width} / ${height}`, background: doc.bg || "#ffffff" }}
      aria-hidden="true"
    >
      {doc.elements?.map((el) => (
        <Shape key={el.id} el={el} cqw={cqw} pctX={pctX} pctY={pctY} priority={priority} />
      ))}
    </div>
  );
}

function Shape({
  el,
  cqw,
  pctX,
  pctY,
  priority,
}: {
  el: CanvasElement;
  cqw: (px: number) => string;
  pctX: (px: number) => string;
  pctY: (px: number) => string;
  priority?: boolean;
}) {
  const base: React.CSSProperties = {
    position: "absolute",
    left: pctX(el.x),
    top: pctY(el.y),
    width: pctX(el.w),
    height: pctY(el.h),
    opacity: el.opacity ?? 1,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
  };

  if (el.type === "text") {
    return (
      <div
        style={{
          ...base,
          fontSize: cqw(el.fontSize ?? 48),
          fontWeight: el.weight ?? 500,
          fontFamily: el.fontFamily,
          color: el.color ?? "#172033",
          textAlign: el.align ?? "left",
          letterSpacing: el.letterSpacing ? cqw(el.letterSpacing) : undefined,
          lineHeight: el.lineHeight ?? 1.2,
          fontStyle: el.italic ? "italic" : undefined,
          textTransform: el.uppercase ? "uppercase" : undefined,
          textShadow: el.shadow
            ? `${cqw(el.shadow.x)} ${cqw(el.shadow.y)} ${cqw(el.shadow.blur)} ${el.shadow.color}`
            : undefined,
          WebkitTextStrokeWidth: el.stroke ? cqw(el.stroke.width) : undefined,
          WebkitTextStrokeColor: el.stroke ? el.stroke.color : undefined,
          paintOrder: "stroke fill",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          overflow: "hidden",
        }}
      >
        {el.text}
        {el.verified && el.text ? (
          <IconVerified
            style={{
              display: "inline-block",
              width: "0.95em",
              height: "0.95em",
              marginLeft: "0.18em",
              verticalAlign: "-0.14em",
              flexShrink: 0,
            }}
          />
        ) : null}
      </div>
    );
  }

  if (el.type === "image") {
    const crop = el.crop ?? { zoom: 1, fx: 0.5, fy: 0.5 };
    const zoom = Math.max(1, crop.zoom ?? 1);
    return (
      <div
        style={{
          ...base,
          overflow: "hidden",
          borderRadius: el.radius ? cqw(el.radius) : undefined,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={el.src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          style={{
            position: "absolute",
            width: `${zoom * 100}%`,
            height: `${zoom * 100}%`,
            left: `${-(zoom - 1) * crop.fx * 100}%`,
            top: `${-(zoom - 1) * crop.fy * 100}%`,
            objectFit: el.fit ?? "cover",
            filter: el.filter || undefined,
          }}
        />
      </div>
    );
  }

  if (el.type === "graphic") {
    const g = getGraphic(el.graphic);
    if (!g) return null;
    const grad = el.gradient ? g.gradient : undefined;
    const gid = `gg-${el.id}`;
    const [gx1, gy1, gx2, gy2] = grad ? gradientEndpoints(grad.angle) : [0, 0, 1, 1];
    return (
      <div style={{ ...base, overflow: "visible" }}>
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 24 24"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
          style={{ display: "block" }}
        >
          {grad && (
            <defs>
              <linearGradient id={gid} x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
                {grad.stops.map(([offset, color]) => (
                  <stop key={offset} offset={offset} stopColor={color} />
                ))}
              </linearGradient>
            </defs>
          )}
          {g.paths.map((d, i) => (
            <path key={i} d={d} fill={grad ? `url(#${gid})` : (el.fill ?? "#FF6B4A")} />
          ))}
        </svg>
      </div>
    );
  }

  // imagem de preenchimento da forma (rect/elipse/linha): recortada pela
  // forma, com a cor sólida por trás como base de recurso
  const fillImg = el.fillImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={el.fillImage}
      alt=""
      loading={priority ? "eager" : "lazy"}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: el.fit ?? "cover",
        filter: el.filter || undefined,
      }}
    />
  ) : null;

  if (el.type === "ellipse") {
    return (
      <div style={{ ...base, background: el.fill ?? "#ccc", borderRadius: "50%", overflow: el.fillImage ? "hidden" : undefined }}>
        {fillImg}
      </div>
    );
  }

  if (el.type === "line") {
    return (
      <div
        style={{
          ...base,
          height: cqw(Math.max(el.h, 2)),
          background: el.fill ?? "#ccc",
          overflow: el.fillImage ? "hidden" : undefined,
        }}
      >
        {fillImg}
      </div>
    );
  }

  return (
    <div
      style={{
        ...base,
        background: el.fill ?? "#e5e7eb",
        borderRadius: el.radius ? cqw(el.radius) : undefined,
        overflow: el.fillImage ? "hidden" : undefined,
      }}
    >
      {fillImg}
    </div>
  );
}
