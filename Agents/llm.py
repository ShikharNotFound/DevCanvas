"""
llm.py - provider layer for DevCanvas.

Public API
----------
get_llm(role)                      -> LLMClient
LLMClient.generate(...)            -> LLMResult   (text + truncated flag + token usage)
LLMClient.complete(...)            -> str         (backward-compatible helper for older agents)

Environment
-----------
{ROLE}_PROVIDER / LLM_PROVIDER     groq | openai | anthropic | gemini | ollama | echo   (default: groq)
{ROLE}_MODEL    / LLM_MODEL        model name (provider default used if unset)
LLM_TIMEOUT                        per-request timeout in seconds            (default 600)
LLM_SDK_RETRIES                    SDK-level retries for 429/5xx             (default 2)
LLM_MAX_TOKENS                     default max output tokens                 (default 8192)
LLM_REASONING_EFFORT               low | medium | high, for reasoning models that accept it (default unset)

Verify the default model names below against your provider's current model list.
"""

from __future__ import annotations

import asyncio
import os
import re
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Callable, Optional

from dotenv import load_dotenv

load_dotenv()

DEFAULT_TIMEOUT = float(os.getenv("LLM_TIMEOUT", "600"))
DEFAULT_MAX_TOKENS = int(os.getenv("LLM_MAX_TOKENS", "8192"))
SDK_MAX_RETRIES = int(os.getenv("LLM_SDK_RETRIES", "2"))

LLM_ATTEMPTS = max(
    1, int(os.getenv("DEVCANVAS_LLM_ATTEMPTS", "5"))
)  # tries per request, all agents

JSON_HINT = (
    "\n\nRespond with a single valid JSON object and nothing else (no prose, no markdown fences)."
)


# ── Errors & results ─────────────────────────────────────────────────────────
class LLMError(Exception):
    """Raised for any provider failure. `retryable` tells callers whether trying again can help."""

    def __init__(self, message: str, retryable: bool = False):
        super().__init__(message)
        self.retryable = retryable


@dataclass
class LLMResult:
    text: str
    truncated: bool = False  # True if the model hit the output-token limit
    usage: dict = field(default_factory=dict)  # {"input_tokens": int, "output_tokens": int}

    @property
    def total_tokens(self) -> int:
        return int(self.usage.get("input_tokens", 0)) + int(self.usage.get("output_tokens", 0))


def _classify(exc: Exception) -> LLMError:
    status = getattr(exc, "status_code", None)
    name = type(exc).__name__.lower()
    retryable = (
        status in (408, 409, 429)
        or (isinstance(status, int) and status >= 500)
        or "timeout" in name
        or "connection" in name
    )
    return LLMError(f"{type(exc).__name__}: {exc}", retryable=retryable)


def _require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} is not set. Add it to your .env file.")
    return value


async def with_retry(call):
    """Await call() again after a temporary provider error. Used by agents without their own retry loop."""
    for attempt in range(1, LLM_ATTEMPTS + 1):
        try:
            return await call()
        except LLMError as e:
            if not e.retryable or attempt == LLM_ATTEMPTS:
                raise
            print(f"LLM request failed ({e}). Retry {attempt}/{LLM_ATTEMPTS - 1}...")
            await asyncio.sleep(min(30, 2**attempt))


# ── Replies cut off at the output limit ───────────────────────────────────────
CONTINUE_ROUNDS = int(os.getenv("DEVCANVAS_CONTINUE_ROUNDS", "4"))
_TAIL_CHARS = 3000


def _join(head: str, tail: str) -> str:
    """Append a continuation, dropping a code fence or repeated text at the seam."""
    # A continuation re-opened in a fence, unless the reply itself contains fences (Markdown files).
    if tail.lstrip().startswith("```") and (head.lstrip().startswith("```") or "```" not in head):
        tail = tail.lstrip().split("\n", 1)[-1].rstrip().removesuffix("```").removesuffix("\n")
    for n in range(
        min(len(head), len(tail), _TAIL_CHARS), 19, -1
    ):  # under 20 chars may be a real repeat
        if head.endswith(tail[:n]):
            return head + tail[n:]
    line = head.rsplit("\n", 1)[-1]  # models often restart the line that was cut
    if len(line.strip()) >= 4 and tail.startswith(line):
        return head + tail[len(line) :]
    return head + tail


async def finish_truncated(
    ask, user: str, first: LLMResult, rounds: int = CONTINUE_ROUNDS
) -> LLMResult:
    """
    Ask the model to carry on where it stopped until the reply is complete.
    `ask(prompt)` must make a plain-text (not JSON mode) request with the same system prompt.
    The result is still marked truncated if it never finishes.
    """
    res = first
    for _ in range(rounds):
        if not res.truncated:
            break
        more = await ask(
            f"{user}\n\nYour reply was cut off at the output limit. It currently ends like this:\n"
            f"<CUT_OFF_TAIL>\n{res.text[-_TAIL_CHARS:]}\n</CUT_OFF_TAIL>\n"
            "Continue from the exact next character. Output only the remaining text: "
            "no repetition, no explanation, no code fences."
        )
        res = LLMResult(text=_join(res.text, more.text), truncated=more.truncated)
    return res


def _relax(kwargs: dict, error: str, token_param: str) -> bool:
    """Change one rejected setting so the request can be sent again. False if nothing is left to try."""
    error = error.lower()
    if "reasoning" in error and kwargs.pop("extra_body", None) is not None:
        return True
    if "temperature" in error and kwargs.pop("temperature", None) is not None:
        return True
    if re.search(
        r"max_(?:completion_|output_)?tokens|context.length|maximum context|too large", error
    ):
        current = kwargs.get(token_param, 0)
        if current > 1024:
            kwargs[token_param] = max(1024, current // 2)
            return True
    # The JSON hint is already in the prompt, so response_format can always be dropped.
    return kwargs.pop("response_format", None) is not None


# ── Base class ───────────────────────────────────────────────────────────────
class LLMClient(ABC):
    model: str = "unknown"

    @abstractmethod
    async def generate(
        self,
        system: str,
        user: str,
        temperature: Optional[float] = 0.2,
        json_mode: bool = False,
        max_tokens: Optional[int] = None,
    ) -> LLMResult: ...

    async def complete(
        self,
        system: str,
        user: str,
        temperature: Optional[float] = 0.2,
        json_mode: bool = False,
        max_tokens: Optional[int] = None,
    ) -> str:
        """Backward-compatible: returns only the text. Prefer generate() so you can see truncation."""
        result = await self.generate(system, user, temperature, json_mode, max_tokens)
        return result.text


# ── OpenAI-compatible (OpenAI, Groq, Gemini, Ollama) ────────────────────────
class OpenAICompatibleClient(LLMClient):
    def __init__(self, base_url: str, api_key: str, model: str, token_param: str = "max_tokens"):
        from openai import AsyncOpenAI

        self._client = AsyncOpenAI(
            base_url=base_url,
            api_key=api_key,
            timeout=DEFAULT_TIMEOUT,
            max_retries=SDK_MAX_RETRIES,
        )
        self.model = model
        self._token_param = token_param  # newer OpenAI models want "max_completion_tokens"

    async def generate(
        self, system, user, temperature=0.2, json_mode=False, max_tokens=None
    ) -> LLMResult:
        sys_msg = system + (JSON_HINT if json_mode else "")
        kwargs: dict = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": sys_msg},
                {"role": "user", "content": user},
            ],
            self._token_param: max_tokens or DEFAULT_MAX_TOKENS,
        }
        if temperature is not None:
            kwargs["temperature"] = temperature
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        effort = os.getenv("LLM_REASONING_EFFORT", "").strip().lower()
        if effort:
            kwargs["extra_body"] = {"reasoning_effort": effort}

        # Providers differ in what they accept. On a 400 / 413, remove or shrink the offending setting.
        for _ in range(8):
            try:
                resp = await self._client.chat.completions.create(**kwargs)
                break
            except Exception as exc:
                if getattr(exc, "status_code", None) not in (400, 413) or not _relax(
                    kwargs, str(exc), self._token_param
                ):
                    raise _classify(exc) from exc
        else:
            raise LLMError("the provider kept rejecting the request settings")

        if not resp.choices:
            raise LLMError("provider returned no choices", retryable=True)
        choice = resp.choices[0]
        text = choice.message.content
        if not text or not text.strip():
            raise LLMError(f"empty response (finish_reason={choice.finish_reason})", retryable=True)

        usage = {}
        if getattr(resp, "usage", None):
            usage = {
                "input_tokens": resp.usage.prompt_tokens or 0,
                "output_tokens": resp.usage.completion_tokens or 0,
            }
        return LLMResult(text=text, truncated=(choice.finish_reason == "length"), usage=usage)


# ── Anthropic ────────────────────────────────────────────────────────────────
class AnthropicClient(LLMClient):
    def __init__(self, api_key: str, model: str, max_tokens: int = DEFAULT_MAX_TOKENS):
        from anthropic import AsyncAnthropic

        self._client = AsyncAnthropic(
            api_key=api_key, timeout=DEFAULT_TIMEOUT, max_retries=SDK_MAX_RETRIES
        )
        self.model = model
        self._max_tokens = max_tokens

    async def generate(
        self, system, user, temperature=0.2, json_mode=False, max_tokens=None
    ) -> LLMResult:
        kwargs: dict = {
            "model": self.model,
            "system": system + (JSON_HINT if json_mode else ""),
            "messages": [{"role": "user", "content": user}],
            "max_tokens": max_tokens or self._max_tokens,
        }
        if temperature is not None:
            kwargs["temperature"] = temperature

        for _ in range(3):
            try:
                # Streaming: the SDK refuses long non-streaming requests (large max_tokens).
                async with self._client.messages.stream(**kwargs) as stream:
                    resp = await stream.get_final_message()
                break
            except Exception as exc:
                status = getattr(exc, "status_code", None)
                if (
                    status == 400
                    and "temperature" in str(exc).lower()
                    and kwargs.pop("temperature", None) is not None
                ):
                    continue
                raise _classify(exc) from exc
        else:
            raise LLMError("the provider kept rejecting the request settings")

        text = "".join(b.text for b in resp.content if getattr(b, "type", None) == "text")
        if not text.strip():
            raise LLMError(f"empty response (stop_reason={resp.stop_reason})", retryable=True)

        usage = {}
        if getattr(resp, "usage", None):
            usage = {
                "input_tokens": resp.usage.input_tokens or 0,
                "output_tokens": resp.usage.output_tokens or 0,
            }
        return LLMResult(text=text, truncated=(resp.stop_reason == "max_tokens"), usage=usage)


# ── Echo (offline smoke tests) ───────────────────────────────────────────────
class EchoClient(LLMClient):
    """No network. Returns a tiny but valid plan / file so the whole pipeline can be exercised."""

    model = "echo"

    async def generate(
        self, system, user, temperature=0.2, json_mode=False, max_tokens=None
    ) -> LLMResult:
        if json_mode:
            text = (
                '{"files": ['
                '{"path": "README.md", "purpose": "Project readme", "exports": [], "depends_on": []},'
                '{"path": "src/util.py", "purpose": "Helpers", "exports": ["add"], "depends_on": []},'
                '{"path": "src/main.py", "purpose": "Entry point", "exports": ["main"], "depends_on": ["src/util.py"]},'
                '{"path": ".env.example", "purpose": "Env template", "exports": [], "depends_on": []}'
                "]}"
            )
            return LLMResult(text=text, usage={"input_tokens": len(user) // 4, "output_tokens": 80})

        match = re.search(r"Write the complete file:\s*(\S+)", user)
        path = match.group(1) if match else ""
        if path.endswith(".py"):
            body = (
                "def add(a, b):\n    return a + b\n"
                if path.endswith("util.py")
                else "from .util import add\n\n\ndef main():\n    return add(1, 2)\n"
            )
        elif path.endswith(".json"):
            body = "{}\n"
        elif path.endswith(".example"):
            body = "API_KEY=your-api-key-here\n"
        else:
            body = f"# Echo output for {path}\n"
        return LLMResult(
            text=body, usage={"input_tokens": len(user) // 4, "output_tokens": len(body) // 4}
        )


# ── Factory ──────────────────────────────────────────────────────────────────
def _groq(model):
    return OpenAICompatibleClient(
        "https://api.groq.com/openai/v1",
        _require_env("GROQ_API_KEY"),
        model or "openai/gpt-oss-120b",
    )


def _nvidia(model):
    return OpenAICompatibleClient(
        "https://integrate.api.nvidia.com/v1",
        _require_env("NVIDIA_API_KEY"),
        model or "qwen/qwen3-coder-480b-a35b-instruct",
    )


def _freellmapi(model):
    return OpenAICompatibleClient(
        os.getenv("FREELLMAPI_BASE_URL", "http://localhost:3001/v1").strip(),
        _require_env("FREELLMAPI_API_KEY"),
        model or "auto",
    )


def _openai(model):
    return OpenAICompatibleClient(
        "https://api.openai.com/v1",
        _require_env("OPENAI_API_KEY"),
        model or "gpt-4o-mini",
        token_param="max_completion_tokens",
    )


def _anthropic(model):
    return AnthropicClient(_require_env("ANTHROPIC_API_KEY"), model or "claude-sonnet-4-5")


def _gemini(model):
    return OpenAICompatibleClient(
        "https://generativelanguage.googleapis.com/v1beta/openai",
        _require_env("GEMINI_API_KEY"),
        model or "gemini-2.5-flash",
    )


def _ollama(model):
    return OpenAICompatibleClient(
        "http://localhost:11434/v1", "ollama", model or "qwen2.5-coder:7b"
    )


def _echo(model):
    return EchoClient()


_PROVIDERS: dict[str, Callable[[Optional[str]], LLMClient]] = {
    "groq": _groq,
    "openai": _openai,
    "anthropic": _anthropic,
    "gemini": _gemini,
    "ollama": _ollama,
    "echo": _echo,
    "nvidia": _nvidia,
    "freellmapi": _freellmapi,
}


def get_llm(role: str = "default") -> LLMClient:
    """
    Build a client for `role`. Not cached on purpose: clients are cheap, and a cached async
    client reused across event loops (asyncio.run twice, LangGraph + CLI) can raise
    'Event loop is closed'. Env changes are also picked up immediately.
    """
    role_key = role.upper()
    provider = (
        (os.getenv(f"{role_key}_PROVIDER") or os.getenv("LLM_PROVIDER") or "groq").strip().lower()
    )
    model = (os.getenv(f"{role_key}_MODEL") or os.getenv("LLM_MODEL") or "").strip() or None

    factory = _PROVIDERS.get(provider)
    if factory is None:
        raise ValueError(
            f"Unknown provider {provider!r}. Supported: {', '.join(sorted(_PROVIDERS))}."
        )
    return factory(model)


# Backward-compatible alias for the old (misspelled) class name.
OpenAICompatibilityClient = OpenAICompatibleClient
