import binary from "@sparticuz/chromium";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import matter from "gray-matter";
import { chromium, type Browser } from "playwright-core";

const PDF_NAME = "Alex-Tacescu-Resume.pdf";

// Astro includes the draft's redirect to /404 in its list of built pages.
function isDraft(): boolean {
  const file = new URL("../src/content/resume/-index.mdx", import.meta.url);
  return matter.read(fileURLToPath(file)).data.draft === true;
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = process.env.CHROMIUM_PATH;
  if (executablePath) return chromium.launch({ executablePath });
  if (process.platform !== "linux" || process.arch !== "x64") {
    return chromium.launch({ channel: "chrome" });
  }

  return chromium.launch({ executablePath: await binary.executablePath() });
}

// Render the actual page at its canonical URL so links in the PDF are portable.
// Serve requests from the local build or dev server, never the deployed website.
async function renderPdf(site: URL, source: URL): Promise<Buffer> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.emulateMedia({ media: "print" });
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== site.origin) return route.abort();
      if (source.protocol === "file:") {
        const path =
          url.pathname === "/resume"
            ? "resume/index.html"
            : url.pathname.slice(1);
        return route.fulfill({ path: fileURLToPath(new URL(path, source)) });
      }
      const response = await route.fetch({
        url: new URL(url.pathname + url.search, source).href,
      });
      return route.fulfill({ response });
    });

    await page.goto(new URL("/resume", site).href);
    await page.evaluate(async () => {
      const resume = document.querySelector(".resume");
      if (!resume) throw new Error("Resume page failed to render");
      await document.fonts.ready;
      await Promise.all(
        Array.from(
          resume.querySelectorAll<HTMLImageElement>(".resume-logo img"),
          (img) => img.decode(),
        ),
      );
      document.title =
        resume.querySelector(".resume-name")!.textContent + " - Resume";
    });
    return await page.pdf({ format: "Letter", tagged: true });
  } finally {
    await browser.close();
  }
}

export function resumePdf(site: URL): AstroIntegration {
  return {
    name: "resume-pdf",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        if (isDraft()) return;
        await writeFile(new URL(PDF_NAME, dir), await renderPdf(site, dir));
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use("/" + PDF_NAME, async (_req, res, next) => {
          try {
            if (isDraft()) {
              res.statusCode = 404;
              res.end();
              return;
            }
            const { local, network } = server.resolvedUrls!;
            const origin = new URL(local[0] ?? network[0]);
            const pdf = await renderPdf(site, origin);
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", "inline");
            res.setHeader("Cache-Control", "no-store");
            res.end(pdf);
          } catch (error) {
            next(error);
          }
        });
      },
    },
  };
}
