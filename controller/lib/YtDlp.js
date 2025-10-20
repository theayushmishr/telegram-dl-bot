import { spawn } from "child_process";
import path from "path";
import fs from "fs";

export function downloadAudio(url) {
  return new Promise((resolve, reject) => {
    const ytdlpBinary = path.resolve("./bin/ytdlp");
    const ffmpegBinary = path.resolve("./bin/ffmpeg");

    // create folder for downloads if not exists
    const outputDir = path.resolve("./downloads");
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

    const options = [
      "-f",
      "bestaudio",
      "-x",
      "--audio-format",
      "mp3",
      "--ffmpeg-location",
      ffmpegBinary,
      "-o",
      path.join(outputDir, "%(title)s.%(ext)s"),
      url,
    ];

    const child = spawn(ytdlpBinary, options);
    let downloadedFile = "";
    let stderrData = "";

    child.stdout.on("data", (data) => {
      const text = data.toString();
      console.log(text);

      const match = text.match(
        /\[(?:download|ExtractAudio|Merger)\] Destination: (.+)/,
      );
      if (match) downloadedFile = match[1];
    });

    child.stderr.on("data", (data) => {
      const text = data.toString();
      stderrData += text;
      console.error(text);
    });

    child.on("close", (code) => {
      if (code === 0 && downloadedFile) {
        return resolve(downloadedFile);
      }

      // handle already downloaded case
      if (/has already been downloaded/i.test(stderrData)) {
        // Try to extract filename
        const match = stderrData.match(
          /has already been downloaded.*?: (.+\.(mp3|webm))/i,
        );
        if (match) {
          const filePath = path.join(
            outputDir,
            path.basename(match[1]).replace(".webm", ".mp3"),
          );
          if (fs.existsSync(filePath)) {
            console.log("Already downloaded:", filePath);
            return resolve(filePath);
          }
        }

        // fallback: pick the first mp3 in folder
        const existing = fs
          .readdirSync(outputDir)
          .filter((f) => f.endsWith(".mp3"))
          .map((f) => path.join(outputDir, f))[0];
        if (existing) return resolve(existing);
      }

      reject(new Error(`yt-dlp failed with code ${code}\n${stderrData}`));
    });

    child.on("error", reject);
  });
}
