# LeetCode Reading Coach · 力扣读题助手

**[简体中文](README.md)　·　English**

A floating study companion for leetcode.cn and leetcode.com. Start with a plain-language explanation, explore an approach, and open the answer when you are ready.

![Selecting Java code and asking for an explanation](docs/demo.gif)

The demo uses the extension with a local problem page and a simulated model response.

## Install

Download and unpack the [0.4.4 beta](https://github.com/Linluo082/leetcode-cn-reading-coach/releases/tag/v0.4.4), or clone this repository for the latest language switch. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the folder containing `manifest.json` (the `extension` folder in the repository). Refresh an open problem page.

## Use the coach

- Choose **English** or **中文** at the top of the current source version. leetcode.com defaults to English and leetcode.cn to Chinese. Each site remembers the interface and online explanation language. Choose Java, Python, JavaScript, TypeScript, C++, or Go separately for code examples.
- Auto-read fetches four cards together. Explore approaches from the simplest first, expand API examples, or open the corresponding answer.
- Select editor code to explain it, then ask a follow-up. Open Review to save solutions, notes, and problems. Recognized failed submissions enter the review queue.
- Drag the handle to dock the panel on either edge. Turn off auto-read for manual reading. If the panel stops responding for ten seconds, use Reopen.

## Models and privacy

Open model settings to configure your own key for OpenAI, Claude, Gemini, DeepSeek, OpenRouter, or a custom HTTPS OpenAI-compatible endpoint. Use a preset model or specify a model ID. Chrome requests access to the provider domain when needed.

Online explanations send the problem and language preferences to your provider and may incur API charges. Selection explanations send selected code. Follow-ups and note generation include relevant context. Keys, preferences and review data are stored in your browser. Chinese offline examples cover Two Sum, Group Anagrams and Longest Consecutive Sequence.

## Development

Manifest V3 and JavaScript, with no build step. Reload the unpacked extension and refresh the problem page after editing. For example, run `node --check extension/dock.js` to check syntax. The international site has primarily been tested with fixtures. Failed-submission detection depends on the site's result markers.

[Changelog](CHANGELOG.md) · [MIT License](LICENSE)
