// The model runs on the visitor's device. Chat text is never included in download requests.
let pipeline;
self.onmessage = async ({ data }) => {
  try {
    if (!pipeline) {
      const lib =
        await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
      lib.env.allowLocalModels = false;
      lib.env.backends.onnx.wasm.numThreads = 1;
      pipeline = await lib.pipeline('text-generation', 'HuggingFaceTB/SmolLM2-360M-Instruct', {
        revision: 'a10cc1512eabd3dde888204e902eca88bddb4951',
        device: 'wasm',
        dtype: 'q8',
        progress_callback: (e) => {
          if (e.status === 'progress' && e.total > 10000000) postMessage({ progress: Math.round(e.progress) });
        },
      });
    }
    if (!data.messages) return postMessage({ ready: true });
    let tokens = 0;
    const streamer = {
      put() {
        if (++tokens % 4 === 0) postMessage({ tokens });
      },
      end() {},
    };
    const out = await pipeline(data.messages, {
      streamer,
      max_new_tokens: 88,
      do_sample: false,
      repetition_penalty: 1.12,
      return_full_text: false,
    });
    const result = out[0].generated_text;
    const text = typeof result === 'string' ? result : result.at(-1).content;
    if (!text.trim()) throw Error('Empty reply');
    postMessage({ text: text.trim().replaceAll('**','').replace(/([.!?])[^.!?]*$/, '$1') });
  } catch (err) {
    postMessage({ error: String(err.message).slice(0, 230) });
  }
};
