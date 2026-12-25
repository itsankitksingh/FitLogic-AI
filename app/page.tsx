"use client"
import Image from "next/image"
import React, { useState, useEffect, useRef } from "react"
import { PromptSuggestionRow } from "./components/PromptSuggestionRow"
import { LoadingBubble } from "./components/LoadingBubble"
import { Bubble, type ChatMessage } from "./components/Bubble"

const Home = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handlePromptClick = (prompt: string) => {
    if (!isLoading) sendMessage(prompt)
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setIsLoading(true)
    setInput("")

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages
            .filter((m) => !m.isError)
            .map(({ role, content }) => ({ role, content })),
        }),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        const errorText =
          data?.error || `Request failed with status ${res.status}.`
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: errorText,
            isError: true,
          },
        ])
        return
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data?.reply ?? "No response received.",
        sources: Array.isArray(data?.sources) ? data.sources : [],
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (err) {
      console.error("Error:", err)
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Network error while contacting FitLogic. Please try again.",
          isError: true,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage(input)
  }

  const noMessages = messages.length === 0

  return (
    <main className="fitness-app">
      <div className="hero">
        <div className="overlay" />
        <div className="hero-content">
          <Image src="/assets/fitlogic-logo.png" width={150} height={150} alt="FitLogic Logo" className="hero-logo" />
          <h1>FitLogic AI</h1>
          <p>Your AI-powered personal trainer. Transform your fitness journey today.</p>
        </div>
      </div>

      <section className={`chat-section ${noMessages ? "empty" : ""}`}>
        {noMessages ? (
          <>
            <p className="starter-text">🏋️ Let&apos;s crush your fitness goals together! 🏋️</p>
            <PromptSuggestionRow onPromptClick={handlePromptClick} />
          </>
        ) : (
          <>
            {messages.map((m) => (
              <Bubble key={m.id} message={m} />
            ))}
            {isLoading && <LoadingBubble />}
            <div ref={messagesEndRef} />
          </>
        )}
      </section>

      <form onSubmit={handleSubmit} className="chat-input-form">
        <input
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Ask FitLogic for a workout, meal plan, or fitness tips..."
        />
        <button type="submit" className="send-btn" disabled={isLoading}>
          {isLoading ? "Thinking..." : "Send"}
        </button>
      </form>
    </main>
  )
}

export default Home
