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

# name, model on Hugging Face, GB it takes on the card, sampling settings when the model's files carry none
MODELS = [
    ("qwen3.5-2b", "Qwen/Qwen3.5-2B", 11, dict(temperature=1.0, top_p=1.0, top_k=20, presence_penalty=2.0)),  # from its model card
    ("qwen3-4b", "Qwen/Qwen3-4B-Instruct-2507", 15, None),
    ("gpt-oss-20b", "openai/gpt-oss-20b", 21, None),
    ("gemma-4-31b", "google/gemma-4-31B-it-qat-w4a16-ct", 31, None),  # Google's own 4-bit copy: the full one does not fit
]
MAX_TOKENS = 8192
KV_GB = 5  # room for the text being written, set by hand because other jobs share the card. The largest model needs twice that


def ask(name, problems_path, out_dir):
    from vllm import LLM, SamplingParams

    repo, card = next((m[1], m[3]) for m in MODELS if m[0] == name)
    rows = [json.loads(line) for line in open(problems_path)]
    llm = LLM(repo, gpu_memory_utilization=0.25, kv_cache_memory_bytes=KV_GB * (2 if "gemma" in name else 1) * 1024 ** 3, max_model_len=10240, enforce_eager=True, seed=1, limit_mm_per_prompt={"image": 0} if "gemma" in name or "3.5" in name else None)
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


def free_gb():
    out = subprocess.run(["nvidia-smi", "--query-gpu=memory.free", "--format=csv,noheader,nounits"], capture_output=True, text=True).stdout
    return int(out.split()[0]) / 1024


def main():
    problems, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    if "--only" in sys.argv:
        return ask(sys.argv[sys.argv.index("--only") + 1], problems, out_dir)
    left = [m for m in MODELS if not os.path.exists(os.path.join(out_dir, m[0] + ".steady.jsonl"))]
    for _ in range(12):  # another job may take the memory first: go round again
        for m in list(left):  # one process a model, so its memory is given back
            while free_gb() < m[2] + 3:
                time.sleep(15)
            if subprocess.run([sys.executable, __file__, problems, out_dir, "--only", m[0]]).returncode == 0:
                left.remove(m)
        if not left:
            break
    print("not run:", [m[0] for m in left] or "none")
    sys.exit(bool(left))


if __name__ == "__main__":
    main()
