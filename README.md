# AI Subtitles 0.1 — experimental source prototype
Target: Jellyfin 12.4 / .NET 10. Not compiled or integration tested. Native browser text tracks only; ASS custom renderers and HLS timeline offsets are not supported/verified. No automatic injection yet. Do not install on a production server without testing. Authenticated Jellyfin users can invoke the LLM endpoint, so use only on a trusted private instance; rate limiting is only a single concurrent request. Cache is unbounded. The generic plugin base may cause Jellyfin itself to create standard configuration metadata; custom settings and cache are local to the DLL directory. Upgrade preservation is not implemented.

## Build
From this directory on Linux with Docker:
```
docker run --rm -v "$PWD:/src" -w /src mcr.microsoft.com/dotnet/sdk:10.0 dotnet build -c Release
```
Copy only `bin/Release/net10.0/Jellyfin.Plugin.AISubtitles.dll` to the plugin's own folder under your mapped Jellyfin `/config/plugins/AI Subtitles/`. Copy `settings.example.json` there as `settings.json`, edit endpoint/model/key and ensure the Jellyfin user can read it and write the directory. Restrict settings permissions to that user. Restart Jellyfin. Endpoint must be reachable from the container. No dashboard repository or binary is included.

## Test
Start a video in Jellyfin Web and select a text subtitle track. Open browser developer console and inspect `[...document.querySelector('video').textTracks].map(t=>[t.label,t.mode,t.cues?.length])`. A showing track with loaded cues is required. Run this reviewed local script loader in the console:
```
(async()=>{const a=window.ApiClient;const r=await fetch(a.getUrl('AiSubtitles/player'),{headers:{'X-Emby-Token':a.accessToken()}});if(!r.ok)throw Error(r.status);const s=document.createElement('script');s.textContent=await r.text();document.head.append(s);s.remove();})();
```
If CSP blocks inline scripts, do not weaken CSP; inspect and run player.js directly in the console. Choose target language and bilingual mode. Original cues appear until translated. Stop with `window.aiSubtitlesStop?.()`. Re-run after changing videos or subtitle tracks. Seeking prioritizes new position after the current request finishes. Cache is per exact batch and context, not per cue. No automatic adaptive buffer yet.

## Validation
`node --check player.js` passed. .NET SDK unavailable in authoring environment; compilation and Jellyfin/Strata tests remain pending. If build fails, share compiler output with secrets removed. If playback fails, share console errors and track inspection output. Never share settings.json or API keys.
