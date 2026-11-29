---
title: "I built an AI intern to learn AI engineering"
bigTitle: "AI"
subtitle: 'Step 1 of 5: an LLM app that does not care which LLM it uses'
emphasis: 'AI intern'
headline: 'I built an {emphasis} to learn AI engineering'
url: 'https://alfreds-intern.vercel.app/'
urlLabel: 'Chat with the intern'
excerpt: 'Instead of following four separate tutorials, I am learning LLM integration, tool calling, RAG, workflows and MCP by growing one real app, one concept at a time. Step 1: talking to a model.'
summary: 'Learning AI engineering by building one study assistant, one concept at a time.'
author: 'Mohamed'
annotation: '6 Min Read'
date: 2026-11-29
featured: true
hidden: false
order: 1
tags: ['ai', 'llm', 'python', 'learning', 'engineering']
---

There is no shortage of AI engineering tutorials. There is one for calling an LLM, one for tool calling, one for RAG, one for agents and workflows, and now one for MCP. Each starts from an empty folder and ends with a demo you never open again.

I wanted to try something different: build **one real app** and add **one concept at a time**, so every new idea has to fit into something that already exists. That app is Alfred's Intern, and **you can [chat with it live](https://alfreds-intern.vercel.app/)** right now.

## Meet the intern

Alfred's Intern is a study assistant that helps me learn networking and Kubernetes, two topics I have been studying on the side. It also has a bit of a personality. If you run it without an API key, it doesn't crash or print a stack trace. It's asleep, and every reply is just:

> ZzzZZzz.

The stack is deliberately boring: **Python** managed with **uv**, a **FastAPI** backend, a plain **HTML/JS** frontend, and a deployment on **Vercel**. It runs on **Groq's free tier**, so the whole thing costs nothing.

The plan has five steps:

1. **LLM integration.** Talk to a model properly.
2. **Tool calling.** The intern saves flashcards and tracks my quiz scores.
3. **RAG.** It answers from my own study notes, with citations.
4. **A workflow.** A full quiz session that targets my weak topics.
5. **MCP.** Its tools become an MCP server that any AI client can use.

This post covers step 1.

## One core, three interfaces

All the AI logic lives in one file, `core.py`, behind a single method:

```python
Intern.reply(messages)
```

On top of that sit three thin layers: a terminal CLI, a REST API and a web chat page. None of them know anything about models or prompts. They collect messages, call `reply`, and show the answer.

The payoff is that every future feature goes into the core once, and all three interfaces get it for free. When tool calling arrives in step 2, I won't be writing it three times.

## Stateless by design

The first thing that clicked for me is that **LLM APIs have no memory**. Each request stands alone. If the model seems to remember what you said earlier, that's only because you sent it again.

So in Alfred's Intern, whoever is chatting holds the conversation. The CLI keeps a Python list, the browser keeps a JavaScript array, and the full history goes out with every request. The server stores nothing.

I knew this in theory, but it really landed when I put token counts under each answer and watched the input tokens grow every turn. Each message carries the whole conversation behind it.

## Any model, switched by config

I didn't want the app tied to one company's model, so there's a small provider layer built on the **adapter pattern**. There are two adapters:

- one that speaks **Anthropic's API**, and
- one that speaks the **OpenAI-compatible** format, which covers Groq, Gemini, OpenRouter, Ollama and OpenAI itself.

Switching models means editing `.env`, not code. The core never knows which company's model is answering, and that's exactly what I wanted.

## Failing gracefully

With no key, the intern sleeps instead of crashing. Beyond that, API errors are caught and shown in both the CLI and the browser without losing the conversation. A failed request shouldn't wipe out the last ten minutes of chatting.

## A small, dark UI

For the frontend I used a design-system skill (taste-skill) to choose a palette, a typeface and some interaction rules. Then I stripped the page back to just Alfred and a chat box. It renders markdown replies, shows typing dots while it waits, and displays the token counts under each answer, which turned out to be the most educational part of the UI.

It's deployed on Vercel, with the API key stored as a secret environment variable and never uploaded as a file.

## What I learned

- **An LLM call is just an HTTP request.** A model name, a system prompt, the message history and a token limit. That's most of it.
- **The context window is all the model knows.** Whoever controls the history controls the model. To test this, I fed it a fake history in which it had "already" agreed to talk like a pirate. It happily kept going.
- **Prompt engineering is mostly being specific.** Say exactly what you want instead of something vague, explain *why* a rule exists, show examples, say which rule wins when two conflict, and test every change against a fixed set of questions instead of trusting a single good reply.
- **Keep the AI logic separate,** both from the interfaces and from any one provider. It's the same separation of concerns as anywhere else in software, and it pays off just as quickly.
- **The tooling is part of the lesson.** uv versus Poetry, src-layout packaging, build backends, and how VS Code scopes interpreters and settings to a workspace.

## Bumps along the way

Not everything went smoothly, and these were the most instructive moments:

- **VS Code couldn't find my virtual environment.** I had opened the parent folder instead of the project. Workspace-scoped settings explained why, and now I understand them a lot better than I did.
- **A `ModuleNotFoundError` that wasn't a packaging problem.** I spent a while doubting my src layout before spotting a missing "s" in the module name.
- **A placeholder API key crashed the CLI.** The fix was to treat placeholder keys as "no key", so the intern sleeps, and to catch errors in every interface, not only the API.
- **Vercel needed an explicit entrypoint,** plus a fallback for finding the frontend folder once the package is installed as a library rather than run from source.

## What's next

Step 2 is **tool calling**: the intern will be able to save flashcards and track my quiz scores, which means it stops being just a chat window and starts doing things. After that come RAG over my own notes, a quiz workflow aimed at my weak spots, and finally exposing all of it as an MCP server.

I'll write up each step as it lands. For now, the intern is awake, and it'll talk to whichever model I point it at. **[Go say hi to it](https://alfreds-intern.vercel.app/).**
