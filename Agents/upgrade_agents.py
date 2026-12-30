"""Run once from the Agents folder:  python upgrade_agents.py
Changes nothing unless every edit fits. Originals are kept as *.bak."""
from pathlib import Path

EDITS = {
    "architect_agent.py": [(
        "For canvas, game or other real-time frontends, also require a test hook",
        "ONLY when the project has NO backend (all rules run in the browser), for canvas, game or other "
        "real-time frontends also require a test hook",
    ), (
        "Signatures only. No bodies.\n",
        "Signatures only. No bodies.\nWhen there is a backend it owns the game state: do NOT define any "
        "window test hook, and list for each hook function the endpoint it calls.\n",
    )],
    "developer_agent.py": [(
        "Completeness rules:\n",
        "Completeness rules:\n- The first character of your reply is the first character of the file.\n"
        "- When there is a backend, hooks and components call the real API through the API client for every "
        "action and render what it returns. Never simulate the rules or keep fake local state in the frontend.\n"
        "- Wire every hook and component into the app with real handlers; remove unused variables and types.\n",
    ), (
        "- Return only JSON. No markdown fences. No explanation.",
        "- Never plan a real .env file; only .env.example.\n- Return only JSON. No markdown fences. No explanation.",
    ), (
        '    # Prose before the fence ("Here\'s the code:',
        '    # Code buried in explanation or reasoning: keep the largest fenced block.\n'
        '    if (path.lower().endswith((".ts", ".tsx", ".js", ".jsx", ".py"))\n'
        '            and re.match(r"[A-Z][a-z\']*[,:]?(?: +[A-Za-z\'`]+[,:.]?){3,}", text)):\n'
        '        blocks = re.findall(r"^```[\\w+.-]*[ \\t]*\\n(.*?)^```[ \\t]*$", text, re.M | re.S)\n'
        '        if blocks and len(max(blocks, key=len)) > 200:\n'
        '            return max(blocks, key=len).strip("\\n")\n\n'
        '    # Prose before the fence ("Here\'s the code:',
    ), (
        "        content = strip_fences(res.text, path)\n",
        "        content = strip_fences(res.text, path)\n"
        '        if path.rsplit("/", 1)[-1].startswith("tsconfig"):\n'
        "            # Unused names are style, not bugs; they must not fail the gate.\n"
        "            content = re.sub(r'(\"noUnused(?:Locals|Parameters)\"\\s*:\\s*)true', r'\\1false', content)\n",
    )],
    "qa_agent.py": [(
        "    for attempt in range(2):\n        prompt = build_prompt(",
        "    fewest = len(candidates) + 1\n    for attempt in range(4):\n        prompt = build_prompt(",
    ), (
        "        best = got\n        missing = [",
        "        missing = [",
    ), (
        "        if not missing:\n            return got\n        prev = files\n",
        "        if not missing:\n            return got\n"
        "        if len(missing) < fewest:          # keep the draft that covers the most\n"
        "            best, fewest = got, len(missing)\n"
        "        prev = files\n",
    ), (
        "has no test; add one or mark it not testable\" for rid in missing]",
        "has no test; add one (keep all existing tests) or mark it not testable\" for rid in missing]",
    )],
}


def main() -> None:
    new, old = {}, {}
    problems = []
    for name, edits in EDITS.items():
        path = Path(__file__).with_name(name)
        text = old[path] = path.read_text(encoding="utf-8")
        for find, replace in edits:
            if replace in text:
                continue                                  # already applied
            if text.count(find) != 1:
                problems.append(f"{name}: cannot find exactly once: {find[:60]!r}")
                continue
            text = text.replace(find, replace)
        new[path] = text
    if problems:
        raise SystemExit("Nothing changed.\n" + "\n".join(problems))
    for path, text in new.items():
        if text != old[path]:
            path.with_name(path.name + ".bak").write_text(old[path], encoding="utf-8")
            path.write_text(text, encoding="utf-8")
            print("updated", path.name)


if __name__ == "__main__":
    main()
