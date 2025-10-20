import { axiosInstance } from "./axios.js";
import fs from "fs";
import FormData from "form-data";
import { downloadAudio } from "./YtDlp.js";
import path from "path";
export function sendMessage(messageObj, messageText) {
  return axiosInstance.get("sendMessage", {
    chat_id: messageObj.chat.id,
    text: messageText,
  });
}

export async function sendAudio(messageObj, audioPath) {
  try {
    if (!fs.existsSync(audioPath)) {
      throw new Error(`File not found: ${audioPath}`);
    }

    const formData = new FormData();
    formData.append("chat_id", messageObj.chat.id);
    formData.append("audio", fs.createReadStream(audioPath));

    const reponses = await axiosInstance.post("sendAudio", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    await fs.promises.unlink(audioPath);
    return reponses;
  } catch (error) {
    console.error("Error sending audio:", error);
    try {
      if (fs.existsSync(audioPath)) {
        await fs.promises.unlink(audioPath);
        console.log(`Deleted file after error: ${audioPath}`);
      }
    } catch (cleanupErr) {
      console.error("Error cleaning up file:", cleanupErr.message);
    }
    await sendMessage(messageObj, `Error sending audio: ${error.message}`);
  }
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
      case "download":
        if (!url) {
          return sendMessage(messageObj, "Please provide a URL to download.");
        }
        const audioPath = await downloadAudio(url);
        return sendAudio(messageObj, audioPath);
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
