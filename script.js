const API_KEY = "AIzaSyD5B1SRCf-Eqk7EBDgHr3an96YYbW9jrkw"; 
const MODEL = "gemini-1.5-flash-latest";

const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");

function addMessage(text, sender, isHTML = false) {
  const div = document.createElement("div");
  div.className = `message ${sender}`;
  div.innerHTML = isHTML ? text : text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return div;
}

function isAIStudioKey(key) {
  return key.startsWith("AIza");
}

function formatBotReply(text) {
  if (!text) return "❌ No response";

  text = text.replace(/\*/g, ""); // remove asterisks
  const lines = text.split("\n").map(l => l.trim()).filter(l => l);

  if (lines.every(l => /^\d+\./.test(l))) {
    return "<ol>" + lines.map(l => `<li>${l.replace(/^\d+\.\s*/, "")}</li>`).join("") + "</ol>";
  } else if (lines.every(l => /^[-•]/.test(l))) {
    return "<ul>" + lines.map(l => `<li>${l.replace(/^[-•]\s*/, "")}</li>`).join("") + "</ul>";
  }
  return text;
}

function showTyping() {
  const div = document.createElement("div");
  div.className = "message bot typing";
  div.innerHTML = `<span class="dot"></span><span class="dot"></span><span class="dot"></span>`;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return div;
}

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  userInput.value = "";

  const typingBubble = showTyping();

  try {
    let url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
    let options = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text }] }] })
    };

    if (isAIStudioKey(API_KEY)) {
      url += `?key=${API_KEY}`;
    } else {
      options.headers["x-goog-api-key"] = API_KEY;
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      typingBubble.remove();
      addMessage(
        response.status >= 500
          ? "⚠️ Server is busy, try again."
          : `⚠️ Request failed (${response.status})`,
        "bot"
      );
      return;
    }

    const data = await response.json();
    console.log("API response:", data);

    let botReply = "❌ No response";
    if (data.candidates && data.candidates.length > 0) {
      botReply = data.candidates[0].content.parts[0].text;
    } else if (data.error) {
      botReply = "⚠️ Error: " + data.error.message;
    }

    typingBubble.remove();
    addMessage(formatBotReply(botReply), "bot", true);

  } catch (err) {
    console.error("Request failed:", err);
    typingBubble.remove();
    addMessage("⚠️ Please check your internet connection.", "bot");
  }
}

sendBtn.addEventListener("click", sendMessage);
userInput.addEventListener("keypress", e => {
  if (e.key === "Enter") sendMessage();
});
