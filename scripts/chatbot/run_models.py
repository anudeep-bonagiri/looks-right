"""Asks each open chat model every problem once, on a GPU, with vLLM.

One user message, no system prompt of ours, the model's own chat template as it ships.
Two settings, both chosen before any run:
  shipped   the maker's own sampling settings (this is the number we report)
  steady    no randomness at all, to see whether the result hangs on the settings

Run: python run_models.py problems.jsonl answers/            all models, both settings
     python run_models.py problems.jsonl answers/ --only qwen3.5-2b
"""
import json
import os
import subprocess
import sys
import time

# name, model on Hugging Face, sampling settings when the model's files carry none
MODELS = [
    ("qwen3.5-2b", "Qwen/Qwen3.5-2B", dict(temperature=1.0, top_p=1.0, top_k=20, presence_penalty=2.0)),  # from its model card
    ("qwen3-4b", "Qwen/Qwen3-4B-Instruct-2507", None),
    ("gpt-oss-20b", "openai/gpt-oss-20b", None),
    ("gemma-4-31b", "google/gemma-4-31B-it-qat-w4a16-ct", None),  # Google's own 4-bit copy: the full one does not fit
]
MAX_TOKENS = 8192
SHARE = 0.40  # of an 80 GB card: at most 32 GB, other jobs run beside this one


def ask(name, problems_path, out_dir):
    from vllm import LLM, SamplingParams

    repo, card = next((m[1], m[2]) for m in MODELS if m[0] == name)
    rows = [json.loads(line) for line in open(problems_path)]
    llm = LLM(repo, gpu_memory_utilization=SHARE, max_model_len=12288, seed=1, limit_mm_per_prompt={"image": 0} if "gemma" in name or "3.5" in name else None)
    shipped = SamplingParams(**card) if card else llm.get_default_sampling_params()
    steady = SamplingParams(temperature=0)
    chats = [[{"role": "user", "content": r["prompt"]}] for r in rows]
    for setting, params in (("shipped", shipped), ("steady", steady)):
        params.max_tokens = MAX_TOKENS
        params.seed = 1
        params.skip_special_tokens = False  # the marks that split hidden thinking from the answer are needed
        start = time.time()
        outs = llm.chat(chats, params)
        path = os.path.join(out_dir, "%s.%s.jsonl" % (name, setting))
        with open(path, "w") as f:
            for r, o in zip(rows, outs):
                c = o.outputs[0]
                f.write(json.dumps({"id": r["id"], "raw": c.text, "stop": c.finish_reason, "tokens": len(c.token_ids)}) + "\n")
        print("DONE %s %s: %d answers, %.0f s, %s" % (name, setting, len(outs), time.time() - start, params), flush=True)


def main():
    problems, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    if "--only" in sys.argv:
        return ask(sys.argv[sys.argv.index("--only") + 1], problems, out_dir)
    failed = []
    for name, _, _ in MODELS:  # one process a model, so its memory is given back
        if subprocess.run([sys.executable, __file__, problems, out_dir, "--only", name]).returncode:
            failed.append(name)
    print("failed:", failed or "none")
    sys.exit(bool(failed))


if __name__ == "__main__":
    main()
