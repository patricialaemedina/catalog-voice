# Catalog Voice

Ask a product question out loud and hear the answer. The recorder sends audio to n8n, where ElevenLabs handles speech and the agent searches a Google Sheets catalog. A session ID lets you ask a follow-up in the same browser tab.

## Run locally

Use Node.js 22 or newer and a running n8n instance with the Product Agent workflow published. The workflow must accept an audio file in the multipart field `audio`, read the `sessionId` query parameter for memory, and return the spoken reply as audio.

1. Create a file named `.env` next to `server.mjs`. Add the following line and replace the example address with the Production URL from your n8n Webhook node.

   ```dotenv
   N8N_WEBHOOK_URL=https://your-n8n-host.example/webhook/your-workflow
   ```

2. In that folder, start the app.

   ```sh
   node --env-file=.env server.mjs
   ```

3. Open [Catalog Voice on localhost](http://localhost:3000). Select **Record question**, allow microphone access, speak, select **Stop recording**, then **Send**. You can preview your recording before sending it.

## Use GitHub for an interview demo

Commit `voice.html`, `server.mjs`, `README.md`, and `.gitignore` at the repository root. Keep the real webhook URL in your local `.env` or the host’s secret settings. If an earlier commit contains the live URL, change the webhook path in n8n, republish the workflow, and update the private setting. Git history retains the old value.

1. Create a GitHub Codespaces secret named `N8N_WEBHOOK_URL`, grant this repository access, and start or restart the codespace.
2. Make sure n8n is reachable **from the codespace**. A webhook on your laptop’s localhost works only when the server runs on that laptop. A laptop-independent demo needs n8n running in the codespace or on a reachable host. On a fresh n8n instance, import both Product Agent and Search Products, reconnect their credentials, verify the tool points to the imported workflow, and publish the workflow.
3. In the codespace terminal, run `node server.mjs`. Open port **3000** from the **Ports** panel. Use the forwarded HTTPS page for microphone access. For a screen-shared interview, keep that port private and start the codespace before the call.

The Node server serves both the recorder and its audio endpoint. GitHub Pages alone serves static files and cannot run this server. For a lasting deployment, run the same command on a Node host with HTTPS and set the same secret there. The server accepts the host’s `PORT` setting and defaults to 3000. Anyone with access to the running recorder can submit audio that uses your provider credits.

[GitHub Codespaces secrets](https://docs.github.com/en/codespaces/managing-your-codespaces/managing-your-account-specific-secrets-for-github-codespaces)

## Try it

Ask “Which drinkware is under ₱600?” Then ask “What if I include ₱600?” The second search should use the same category and include products priced exactly at ₱600.

## How audio reaches n8n

The browser posts the recording to `/api/voice` on the same site. The server reads the webhook address from its environment, forwards the audio and session ID, and streams the audio reply back. Google Sheets, OpenAI, and ElevenLabs credentials belong in n8n.
