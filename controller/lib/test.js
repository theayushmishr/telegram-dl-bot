import fs from "fs";
import { sendAudio, sendMessage } from "./Telegram";

const result = fs.existsSync("audio.mp3");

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
        return sendMessage(messageObj, messageText);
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

handleMessage({
  text: "/download https://www.youtube.com/watch?v=3XpHrGK0d7U",
});
