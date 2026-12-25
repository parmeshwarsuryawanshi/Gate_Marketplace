"use client";

/**
 * Client-side DOM element export to high-resolution PNG / JPG
 * Uses native HTML5 Canvas and SVG foreignObject without heavy third-party packages.
 */
function collectInlineCssRules(): string {
  if (typeof document === "undefined") return "";
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Skip cross-origin stylesheets that block cssRules access
    }
  }
  return chunks.join("\n");
}

/**
 * Render a DOM element to a 2x Retina PNG/JPEG Data URL using SVG foreignObject.
 */
export async function renderElementToDataUrl(
  element: HTMLElement,
  format: "png" | "jpeg" = "png"
): Promise<string | null> {
  try {
    if (typeof document !== "undefined" && "fonts" in document) {
      await document.fonts.ready;
    }
    const scale = 2; // 2x Retina resolution
    const rect = element.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width * scale));
    const height = Math.max(1, Math.round(rect.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const clone = element.cloneNode(true) as HTMLElement;
    clone.style.transform = "none";
    clone.style.margin = "0";

    clone.querySelectorAll("img").forEach((img) => {
      img.setAttribute("crossOrigin", "anonymous");
    });

    const inlineCss = collectInlineCssRules();
    const svgXml = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="transform: scale(${scale}); transform-origin: top left; width: ${rect.width}px; height: ${rect.height}px;">
            <style>${inlineCss.replace(/<\/style>/gi, "")}</style>
            ${new XMLSerializer().serializeToString(clone)}
          </div>
        </foreignObject>
      </svg>
    `;

    const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(svgBlob);
    const img = new Image();

    return new Promise((resolve) => {
      img.onload = () => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(blobUrl);
        const mime = format === "jpeg" ? "image/jpeg" : "image/png";
        resolve(canvas.toDataURL(mime, 0.95));
      };
      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        resolve(null);
      };
      img.src = blobUrl;
    });
  } catch {
    return null;
  }
}

export async function exportElementAsImage(
  element: HTMLElement,
  format: "png" | "jpeg" = "png",
  fileName = "gate-creative-design"
): Promise<boolean> {
  try {
    const dataUrl = await renderElementToDataUrl(element, format);
    if (!dataUrl) {
      window.print();
      return false;
    }
    const link = document.createElement("a");
    link.download = `${fileName}.${format === "jpeg" ? "jpg" : "png"}`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.warn("Client export failed, fallback to print:", err);
    window.print();
    return false;
  }
}

/**
 * Exports a DOM creative artboard as a standalone SVG file.
 */
export function exportElementAsSvg(element: HTMLElement, fileName = "gate-creative-design"): boolean {
  try {
    const rect = element.getBoundingClientRect();
    const clone = element.cloneNode(true) as HTMLElement;
    clone.style.transform = "none";
    clone.style.margin = "0";
    const inlineCss = collectInlineCssRules();
    const svgXml = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(rect.width)}" height="${Math.round(rect.height)}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${rect.width}px;height:${rect.height}px;"><style>${inlineCss.replace(/<\/style>/gi, "")}</style>${new XMLSerializer().serializeToString(clone)}</div></foreignObject></svg>`;
    const blob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

