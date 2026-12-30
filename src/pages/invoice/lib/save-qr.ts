const QR_PIXELS = 600;
const QUIET_PIXELS = 40;
const REVOKE_MS = 60_000;

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () =>
      reject(new Error("The QR image did not load.")),
    );
    image.src = source;
  });
}

async function pngOf(svg: SVGSVGElement): Promise<Blob> {
  const markup = new XMLSerializer().serializeToString(svg);
  const image = await loadImage(
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup),
  );
  const canvas = document.createElement("canvas");
  canvas.width = QR_PIXELS;
  canvas.height = QR_PIXELS;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser cannot draw the QR image.");
  }
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, QR_PIXELS, QR_PIXELS);
  const side = QR_PIXELS - QUIET_PIXELS - QUIET_PIXELS;
  context.drawImage(image, QUIET_PIXELS, QUIET_PIXELS, side, side);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      reject(new Error("The browser cannot encode the QR image."));
    }, "image/png");
  });
}

export async function saveQr(svg: SVGSVGElement, name: string): Promise<void> {
  const href = URL.createObjectURL(await pngOf(svg));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  globalThis.setTimeout(() => URL.revokeObjectURL(href), REVOKE_MS);
}
