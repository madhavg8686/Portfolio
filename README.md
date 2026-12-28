# Portfolio

My portfolio site: plain HTML, CSS and JavaScript, with no build step.

The release demo at the top simulates a canary release and a rollback. The commands it shows are the ones used in my [Lambda project](https://github.com/madhavg8686/Lambda-Safe-Deployment-using-Blue-Green-and-Canary).

## Run it locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Import the repository in Vercel, choose **Other** as the framework and leave the build settings empty. Every push to `main` then goes live. `vercel.json` sets the security headers and font caching.

Fonts are Bricolage Grotesque and Atkinson Hyperlegible. Their licences are in `fonts/`.
