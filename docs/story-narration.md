# Storybook narration

The web and mobile builds bundle the same English AAC recordings. Each book has a single track and page timestamps in `src/storyNarration.json`. The browser plays the recordings directly using its media player. The local server supports byte ranges so the player can seek to a page.

Narration uses the Emma voice from [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). The generation step reads only the two bundled story collections. The app does not load the model or send text to a speech service.

## Regenerate after changing a story

On macOS, from the project root, install the rendering tools in a separate directory and run the script with the relevant story IDs. Omit the IDs to rebuild the whole library.

```sh
narration_tools="$(mktemp -d)"
npm install --prefix "$narration_tools" kokoro-js@1.2.1 @huggingface/transformers@3.8.1
node scripts/render-story-narration.mjs "$narration_tools" frog-and-snail
```

The model downloads during setup. Synthesis runs locally and can take several minutes. Commit the updated recordings and timestamps together.
