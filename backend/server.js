require("dotenv").config();

const express = require("express");
const { WebSocketServer } = require("ws");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

const retryStore = new Map();

function delay(ms) {
  return new Promise((resolve) =>
    setTimeout(resolve, ms)
  );
}

async function generateCards(topic) {
  const prompt = `
Generate exactly 3 learning cards about ${topic}.

Return ONLY valid JSON.

Format:

[
  {
    "title": "",
    "concept": "",
    "funFact": ""
  }
]

Requirements:
- title should be short
- concept should be 2-3 sentences
- funFact should be one sentence
`;

  const result = await model.generateContent(prompt);

  const response = result.response.text();

  const cleanResponse = response
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleanResponse);
}

app.get("/", (req, res) => {
  res.send("Server Running");
});

const server = app.listen(5000, () => {
  console.log("Server running on port 5000");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  console.log("Client Connected");

  ws.on("message", async (message) => {
    try {
      const data = JSON.parse(message.toString());

      // -----------------------
      // GENERATE
      // -----------------------
      if (data.type === "generate") {
        const cards = await generateCards(data.topic);

        // SUCCESS MODE
        if (data.mode === "success") {
          for (const card of cards) {
            ws.send(
              JSON.stringify({
                type: "card",
                card,
              })
            );

            await delay(2000);
          }

          ws.send(
            JSON.stringify({
              type: "complete",
            })
          );
        }

        // FAILURE MODE
        if (data.mode === "failure") {
          ws.send(
            JSON.stringify({
              type: "card",
              card: cards[0],
            })
          );

          await delay(2000);

          ws.send(
            JSON.stringify({
              type: "card",
              card: cards[1],
            })
          );

          await delay(2000);

          retryStore.set(ws, cards[2]);

          ws.send(
            JSON.stringify({
              type: "error",
              message: "Card 3 generation failed",
            })
          );
        }
      }

      // -----------------------
      // RETRY
      // -----------------------
      if (data.type === "retry") {
        const savedCard = retryStore.get(ws);

        if (!savedCard) {
          return;
        }

        await delay(1000);

        ws.send(
          JSON.stringify({
            type: "card",
            card: savedCard,
          })
        );

        ws.send(
          JSON.stringify({
            type: "complete",
          })
        );

        retryStore.delete(ws);
      }
    } catch (error) {
      console.error(error);

      ws.send(
        JSON.stringify({
          type: "error",
          message: "Something went wrong",
        })
      );
    }
  });

  ws.on("close", () => {
    retryStore.delete(ws);
    console.log("Client Disconnected");
  });
});