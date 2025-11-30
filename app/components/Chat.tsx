"use client";
import { useState, useRef, useEffect } from "react";
import Footer from "./Footer";
import Header from "./Header";

interface Message {
  role: string;
  content: string;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello there! I'm your British English tutor. I'm here to help you practice proper British pronunciation, vocabulary, and grammar. Shall we begin? 🎓",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Simple Speech Recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "en-GB";

        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);

          // Send it after 0.75 seconds
          setTimeout(() => {
            handleSubmit(new Event("submit") as any, transcript);
          }, 750);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setIsListening(false);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Text-to-Speech
  const speakText = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsSpeaking(true);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-GB";
      utterance.rate = 0.9;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setInput("");
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent, customInput?: string) => {
    e.preventDefault();
    const messageToSend = customInput || input;
    if (!messageToSend.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: messageToSend };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: newMessages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unknown error");
      }

      if (data.message) {
        setMessages(prev => [...prev, data.message]);
        if (!isSpeaking) {
          speakText(data.message.content);
        }
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
      console.error("Chat error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Header />

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl">
          {/* WELCOME SECTION */}
          {messages.length === 1 && (
            <div className="p-8 text-center border-b border-white/10">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <span className="text-2xl">🇬🇧</span>
              </div>
              <h2 className="text-xl font-bold text-white mb-2">
                British English Tutor
              </h2>
              <p className="text-gray-300 mb-6 text-sm">
                Practice pronunciation, vocabulary, and grammar with a native
                British AI tutor
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                <button
                  onClick={() =>
                    setInput("Can you help me with my pronunciation?")
                  }
                  className="p-3 bg-white/10 hover:bg-white/20 rounded-xl border border-white/10 transition-all duration-200"
                >
                  <div className="text-cyan-400 text-sm mb-1">🎯</div>
                  <p className="text-white text-xs font-medium">
                    Pronunciation
                  </p>
                </button>
                <button
                  onClick={() => setInput("Let's practice conversation")}
                  className="p-3 bg-white/10 hover:bg-white/20 rounded-xl border border-white/10 transition-all duration-200"
                >
                  <div className="text-blue-400 text-sm mb-1">💬</div>
                  <p className="text-white text-xs font-medium">Conversation</p>
                </button>
              </div>
            </div>
          )}

          {/* ERROR DISPLAY */}
          {error && (
            <div className="mx-6 mt-4 bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-2 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="text-sm">⚠️</span>
                <span className="text-sm font-medium">Error:</span>
              </div>
              <p className="text-xs mt-1">{error}</p>
            </div>
          )}

          {/* MESSAGES */}
          <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
            {messages.slice(1).map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    message.role === "user"
                      ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
                      : "bg-white/10 text-gray-100 border border-white/10"
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>

                  {message.role === "assistant" && (
                    <div className="mt-2">
                      {!isSpeaking ? (
                        <button
                          onClick={() => speakText(message.content)}
                          className="flex items-center gap-1 text-xs text-gray-400 hover:text-cyan-400"
                        >
                          <span>🔊</span>
                          <span>Listen</span>
                        </button>
                      ) : (
                        <button
                          onClick={stopSpeaking}
                          className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                        >
                          <span>⏹️</span>
                          <span>Stop</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/10 text-gray-100 border border-white/10 rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></div>
                      <div
                        className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.1s" }}
                      ></div>
                      <div
                        className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"
                        style={{ animationDelay: "0.2s" }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-300">Thinking...</p>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* INPUT FORM */}
          <div className="p-4 border-t border-white/10">
            <form onSubmit={handleSubmit} className="flex gap-3">
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`px-4 py-3 rounded-xl border ${
                  isListening
                    ? "bg-red-500/20 border-red-500/30 text-red-300"
                    : "bg-white/5 border-white/10 text-gray-400"
                }`}
                disabled={isLoading}
              >
                <span className="text-sm">{isListening ? "⏹️" : "🎤"}</span>
              </button>

              <div className="flex-1">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Type your message or practice speaking..."
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                  disabled={isLoading}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-xl hover:from-cyan-600 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 font-medium"
              >
                {isLoading ? (
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <span>Send</span>
                )}
              </button>
            </form>

            {isListening && (
              <div className="mt-3 text-center">
                <p className="text-cyan-400 text-xs animate-pulse">
                  🎤 Speaking... I'll send automatically when you finish
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 mt-3 justify-center">
              {[
                "Hello! 👋",
                "Practice pronunciation",
                "British vocabulary",
                "Grammar check",
              ].map(suggestion => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 text-xs"
                  disabled={isLoading}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
}
