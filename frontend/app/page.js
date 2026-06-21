"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const socketRef = useRef(null);

  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState("success");
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    socketRef.current = new WebSocket("ws://localhost:5000");

    socketRef.current.onopen = () => {
      console.log("Connected");
    };

    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "card") {
        setCards((prev) => [...prev, data.card]);
      }

      if (data.type === "complete") {
        setLoading(false);
        setCompleted(true);
      }

      if (data.type === "error") {
        setLoading(false);
        setError(data.message);
      }
    };

    return () => {
      socketRef.current?.close();
    };
  }, []);

  const handleGenerate = () => {
    if (!topic.trim()) {
      alert("Please enter a topic");
      return;
    }

    setCards([]);
    setCompleted(false);
    setError("");
    setLoading(true);

    socketRef.current.send(
      JSON.stringify({
        type: "generate",
        topic,
        mode,
      })
    );
  };

  const handleRetry = () => {
    setError("");
    setLoading(true);

    socketRef.current.send(
      JSON.stringify({
        type: "retry",
      })
    );
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-3xl mx-auto bg-white p-6 rounded-xl shadow text-black">

        <h1 className="text-3xl font-bold mb-6">
          AI Learning Card Generator
        </h1>

        <input
          type="text"
          placeholder="Enter a topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full border p-3 rounded mb-4"
        />

        <div className="flex gap-6 mb-4">
          <label>
            <input
              type="radio"
              value="success"
              checked={mode === "success"}
              onChange={(e) => setMode(e.target.value)}
            />
            <span className="ml-2">Success Mode</span>
          </label>

          <label>
            <input
              type="radio"
              value="failure"
              checked={mode === "failure"}
              onChange={(e) => setMode(e.target.value)}
            />
            <span className="ml-2">Failure Mode</span>
          </label>
        </div>

        <button
          onClick={handleGenerate}
          className="bg-blue-600 text-white px-6 py-2 rounded"
        >
          Generate
        </button>

        {loading && (
          <p className="mt-4 text-blue-600">
            Generating cards...
          </p>
        )}

        {completed && (
          <p className="mt-4 text-green-600 font-semibold">
            ✅ All cards generated successfully
          </p>
        )}

        {error && (
          <div className="mt-4 border border-red-500 p-4 rounded">
            <p className="text-red-600">
              ❌ {error}
            </p>

            <button
              onClick={handleRetry}
              className="mt-3 bg-red-500 text-white px-4 py-2 rounded"
            >
              Retry
            </button>
          </div>
        )}

        <div className="mt-8 space-y-4">
          {cards.map((card, index) => (
            <div
              key={index}
              className="border rounded-lg p-4 shadow-sm bg-gray-50"
            >
              <h2 className="text-xl font-bold mb-2">
                {card.title}
              </h2>

              <p className="mb-3">
                {card.concept}
              </p>

              <p className="text-sm text-gray-600">
                🎉 {card.funFact}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}