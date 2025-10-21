import fs from "fs";
import path from "path";
import { spawn } from "child_process";

const ytdlpBinary = path.resolve("./bin/ytdlp");
const ffmpegBinary = path.resolve("./bin/ffmpeg");

const outputDir = path.resolve("./downloads");

function checkOutputDir() {
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
}

function downloadMedia(url, { audio = false } = {}) {
  return new Promise((resolve, reject) => {
    checkOutputDir();

    const options = [];

    if (audio) {
      options.push(
        "-f",
        "bestaudio/best",
        "-x",
        "--audio-format",
        "mp3",
        "--ffmpeg-location",
        ffmpegBinary,
        "--no-keep-video",
      );
    } else {
      options.push(
        "-f",
        "best[height<=1080]/best",
        "--ffmpeg-location",
        ffmpegBinary,
        "--merge-output-format",
        "mp4",
      );
    }

    options.push("-o", path.join(outputDir, "%(title)s.%(ext)s"), url);

    const child = spawn(ytdlpBinary, options);
    let finalFilePath = "";
    let stderrData = "";

    child.stdout.on("data", (data) => {
      const text = data.toString();
      console.log(text);

      if (audio) {
        const audioMatch = text.match(
          /\[(ExtractAudio|download)\] Destination: (.+\.mp3)/,
        );
        if (audioMatch) finalFilePath = audioMatch[2];
      } else {
        const mergerMatch = text.match(
          /\[Merger\] Merging formats into "(.+\.mp4)"/,
        );
        if (mergerMatch) finalFilePath = mergerMatch[1];

        const downloadMatch = text.match(/\[download\] Destination: (.+\.mp4)/);
        if (downloadMatch && !finalFilePath) finalFilePath = downloadMatch[1];
      }
    });

    child.stderr.on("data", (data) => {
      const text = data.toString();
      stderrData += text;
      console.error(text);
    });

    child.on("close", (code) => {
      if (finalFilePath && fs.existsSync(finalFilePath)) {
        return resolve(finalFilePath);
      }

      if (code === 0) {
        const fileExtension = audio ? ".mp3" : ".mp4";
        const files = fs
          .readdirSync(outputDir)
          .filter((f) => f.endsWith(fileExtension))
          .map((f) => path.join(outputDir, f))
          .sort(
            (a, b) => fs.statSync(b).birthtimeMs - fs.statSync(a).birthtimeMs,
          );

        if (files.length > 0) return resolve(files[0]);
      }

      if (/has already been downloaded/i.test(stderrData)) {
        const fileExtension = audio ? ".mp3" : ".mp4";
        const files = fs
          .readdirSync(outputDir)
          .filter((f) => f.endsWith(fileExtension))
          .map((f) => path.join(outputDir, f));

        if (files.length > 0) return resolve(files[0]);
      }

      reject(new Error(`yt-dlp failed with code ${code}\n${stderrData}`));
    });

    child.on("error", reject);
  });
}

export function downloadAudio(url) {
  return downloadMedia(url, { audio: true });
}

export function downloadVideo(url) {
  return downloadMedia(url, { audio: false });
}
