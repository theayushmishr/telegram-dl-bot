import { axiosInstance } from "./axios.js";
import fs from "fs";
import FormData from "form-data";
import { downloadAudio, downloadVideo } from "./YtDlp.js";

async function sendFile(messageObj, filePath, type = "audio") {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const formData = new FormData();
    formData.append("chat_id", messageObj.chat.id);
    formData.append(type, fs.createReadStream(filePath));

    const response = await axiosInstance.post(
      type === "audio" ? "sendAudio" : "sendVideo",
      formData,
      { headers: formData.getHeaders() },
    );

    await fs.promises.unlink(filePath);
    return response;
  } catch (error) {
    console.error(`Error sending ${type}:`, error);

    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        console.log(`Deleted file after error: ${filePath}`);
      }
    } catch (cleanupErr) {
      console.error("Error cleaning up file:", cleanupErr.message);
    }

    await sendMessage(messageObj, `Error sending ${type}: ${error.message}`);
  }
}

export async function sendAudio(messageObj, audioPath) {
  return sendFile(messageObj, audioPath, "audio");
}

export async function sendVideo(messageObj, videoPath) {
  return sendFile(messageObj, videoPath, "video");
}

export function sendMessage(messageObj, messageText) {
  return axiosInstance.get("sendMessage", {
    chat_id: messageObj.chat.id,
    text: messageText,
  });
}

function handleText(messageText) {
  const part = messageText.trim().split(/\s+/);
  const command = part[0].substring(1);
  const url = part[1];

  return [command, url];
}

export async function handleMessage(messageObj) {
  try {
    const messageText = messageObj.text || "";
    if (!messageText.startsWith("/")) return;
    const [command, url] = handleText(messageText);
    console.log(command, url);
    switch (command) {
      case "start":
        return sendMessage(messageObj, "Ready to download");
      case "downloadAudio":
        if (!url) {
          return sendMessage(messageObj, "Please provide a URL to download.");
        }
        const audioPath = await downloadAudio(url);
        return sendAudio(messageObj, audioPath);
      case "downloadVideo":
        if (!url) {
          return sendMessage(messageObj, "Please provide a URL to download.");
        }
        const videoPath = await downloadVideo(url);
        return sendVideo(messageObj, videoPath);
      default:
        return sendMessage(messageObj, `Unknown command: ${command}`);
    }
  } catch (err) {
    console.error("Error in handleMessage:", err);
    await sendMessage(
      messageObj,
      "An error occurred while processing your request.",
    );
  }
}
